
from django.utils import timezone
from django.db import transaction

from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from apps.assignments.models import Assignment
from apps.audit.services import log_action
from apps.snapshots.models import DocumentSnapshot

from .models import Submission
from .serializers import SubmissionSerializer


class SubmissionViewSet(viewsets.ModelViewSet):
    serializer_class = SubmissionSerializer
    filterset_fields = ["status", "assignment"]
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        user = self.request.user

        qs = Submission.objects.select_related(
            "assignment",
            "student"
        )

        if user.role == "STUDENT":
            return qs.filter(student=user)

        if user.role == "LECTURER":
            return qs.filter(assignment__lecturer=user)

        return qs

    def create(self, request, *args, **kwargs):
        """Create or retrieve a student's assignment submission."""

        if request.user.role != "STUDENT":
            raise PermissionDenied(
                "Only students can start assignments."
            )

        assignment_id = request.data.get("assignment")

        if not assignment_id:
            raise ValidationError({
                "assignment": "Assignment ID is required."
            })

        assignment = Assignment.objects.filter(
            id=assignment_id
        ).first()

        if not assignment:
            return Response(
                {"detail": "Assignment not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        now = timezone.now()

        if assignment.status != Assignment.Status.ACTIVE:
            raise ValidationError(
                "This assignment is not currently active."
            )

        if assignment.start_time > now:
            raise ValidationError(
                "This assignment has not started yet."
            )

        if assignment.deadline < now:
            raise ValidationError(
                "The deadline for this assignment has passed."
            )

        submission, created = Submission.objects.get_or_create(
            assignment=assignment,
            student=request.user,
            defaults={
                "status": Submission.Status.IN_PROGRESS,
                "started_at": now,
            },
        )

        if created:
            log_action(
                request.user,
                "submission.started",
                submission,
                request
            )
        elif submission.status in [
            Submission.Status.SUBMITTED,
            Submission.Status.LATE,
            Submission.Status.LOCKED,
        ]:
            raise ValidationError(
                "This submission is already finalized or locked."
            )

        return Response(
            SubmissionSerializer(submission).data,
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            )
        )

    @staticmethod
    def get_final_document_counts(submission):
        """
        Retrieve the latest complete document state and calculate
        authoritative final word and character counts.

        Supports both full snapshots and lossless full_text diffs.
        """

        snapshots = (
            DocumentSnapshot.objects
            .filter(submission=submission)
            .order_by("-sequence_number", "-timestamp", "-id")
        )

        for snapshot in snapshots.iterator():
            content = None

            if snapshot.full_content is not None:
                content = snapshot.full_content

            elif (
                isinstance(snapshot.diff, dict)
                and snapshot.diff.get("type") == "full_text"
                and isinstance(snapshot.diff.get("content"), str)
            ):
                content = snapshot.diff["content"]

            if content is not None:
                words = len(content.split())
                characters = len(content)

                return words, characters

        raise ValidationError({
            "detail": (
                "Submission cannot be finalized because no complete "
                "document snapshot is available. Please synchronize "
                "the document and try again."
            )
        })

    @action(detail=True, methods=["post"])
    def submit(self, request, pk=None):
        """Finalize a student's assignment submission."""

        submission = self.get_object()

        if submission.student_id != request.user.id:
            raise PermissionDenied(
                "You may only submit your own assignment."
            )

        if submission.status != Submission.Status.IN_PROGRESS:
            raise ValidationError(
                "This submission cannot be submitted in its current state."
            )

        now = timezone.now()

        final_word_count, final_character_count = (
            self.get_final_document_counts(submission)
        )

        if now > submission.assignment.deadline:
            submission.status = Submission.Status.LATE
        else:
            submission.status = Submission.Status.SUBMITTED

        submission.submitted_at = now
        submission.final_word_count = final_word_count
        submission.final_character_count = final_character_count

        with transaction.atomic():
            submission.save(
                update_fields=[
                    "status",
                    "submitted_at",
                    "final_word_count",
                    "final_character_count",
                    "updated_at",
                ]
            )

            log_action(
                request.user,
                "submission.submitted",
                submission,
                request
            )

        return Response(
            SubmissionSerializer(submission).data,
            status=status.HTTP_200_OK
        )
