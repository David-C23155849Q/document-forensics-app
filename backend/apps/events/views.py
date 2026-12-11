
from django.db.models import Q
from django.utils import timezone
from django.utils.dateparse import parse_datetime

from rest_framework import generics, permissions, filters
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.generics import get_object_or_404

from apps.submissions.models import Submission
from .models import ForensicEvent
from .serializers import ForensicEventSerializer


def check_submission_access(user, submission):
    """Ensure users can only access authorized submission events."""

    if user.role == "STUDENT":
        if submission.student_id != user.id:
            raise PermissionDenied("You cannot access this submission.")

    elif user.role == "LECTURER":
        if submission.assignment.lecturer_id != user.id:
            raise PermissionDenied("You cannot access this submission.")

    elif not user.is_superuser:
        raise PermissionDenied("You are not authorized to access these events.")


def parse_event_datetime(value, field_name):
    """Parse and normalize an ISO 8601 datetime."""

    parsed = parse_datetime(value)

    if parsed is None:
        raise ValidationError({
            field_name: "Invalid datetime format. Use ISO 8601."
        })

    if timezone.is_naive(parsed):
        parsed = timezone.make_aware(
            parsed,
            timezone.get_current_timezone(),
        )

    return parsed


class SubmissionEventListView(generics.ListAPIView):

    serializer_class = ForensicEventSerializer
    permission_classes = [permissions.IsAuthenticated]

    filter_backends = [
        filters.OrderingFilter,
    ]

    ordering_fields = [
        "timestamp",
        "created_at",
        "characters_affected",
        "words_affected",
        "sequence_number",
        "document_revision",
    ]

    ordering = ["timestamp", "id"]

    def get_queryset(self):

        submission = get_object_or_404(
            Submission.objects.select_related(
                "assignment",
                "student",
            ),
            id=self.kwargs["submission_id"],
        )

        check_submission_access(
            self.request.user,
            submission,
        )

        queryset = ForensicEvent.objects.filter(
            submission=submission
        ).select_related(
            "session",
            "snapshot_before",
            "snapshot_after",
        )

        params = self.request.query_params

        # Event type filter
        event_type = params.get("event_type")

        if event_type:
            queryset = queryset.filter(
                event_type=event_type
            )

        # Writing session filter
        session = params.get("session")

        if session:
            queryset = queryset.filter(
                session_id=session
            )

        # Event source filter
        source = params.get("source")

        if source:
            queryset = queryset.filter(
                source=source
            )

        # Classification confidence filter
        confidence = params.get("classification_confidence")

        if confidence:
            queryset = queryset.filter(
                classification_confidence=confidence
            )

        # Date range filters
        start_time = params.get("start_time")
        end_time = params.get("end_time")

        parsed_start = None
        parsed_end = None

        if start_time:
            parsed_start = parse_event_datetime(
                start_time,
                "start_time",
            )

            queryset = queryset.filter(
                timestamp__gte=parsed_start
            )

        if end_time:
            parsed_end = parse_event_datetime(
                end_time,
                "end_time",
            )

            queryset = queryset.filter(
                timestamp__lte=parsed_end
            )

        if parsed_start and parsed_end:
            if parsed_start > parsed_end:
                raise ValidationError({
                    "detail": "start_time cannot be after end_time."
                })

        # Search inserted or deleted document content
        search = params.get("search")

        if search:
            search = search.strip()

            if len(search) > 200:
                raise ValidationError({
                    "search": "Search query is too long."
                })

            if search:
                queryset = queryset.filter(
                    Q(inserted_text__icontains=search)
                    | Q(deleted_text__icontains=search)
                )

        return queryset.order_by("timestamp", "id")
