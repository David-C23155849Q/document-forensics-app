from rest_framework import generics, permissions, serializers
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from apps.submissions.models import Submission
from apps.trace_ai.analysis_service import TraceAnalysisService
from apps.trace_ai.assistant_service import TraceAssistantService


def get_authorized_submission(user, submission_id):
    """
    Retrieve a submission and verify lecturer ownership.

    Superusers are permitted to perform administrative investigations.
    """

    submission = generics.get_object_or_404(
        Submission.objects.select_related(
            "assignment",
            "student",
        ),
        id=submission_id,
    )

    if getattr(user, "is_superuser", False):
        return submission

    if getattr(user, "role", None) != "LECTURER":
        raise PermissionDenied(
            "TRACE AI is available to lecturers only."
        )

    if submission.assignment.lecturer_id != user.id:
        raise PermissionDenied(
            "You do not have permission to examine this submission."
        )

    return submission


class TraceAnalysisView(generics.GenericAPIView):
    """
    Generate a structured forensic investigation report.

    GET /api/v1/trace-ai/submissions/<submission_id>/analyze/
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, *args, **kwargs):
        submission_id = kwargs.get("submission_id")

        submission = get_authorized_submission(
            request.user,
            submission_id,
        )

        service = TraceAnalysisService(
            user=request.user,
            submission_id=submission.id,
        )

        report = service.analyze()

        return Response(report)


class TraceAssistantSerializer(serializers.Serializer):
    """
    Validate conversational assistant requests.
    """

    question = serializers.CharField(
        required=True,
        allow_blank=False,
        max_length=4000,
    )

    history = serializers.ListField(
        child=serializers.DictField(),
        required=False,
        default=list,
        max_length=10,
    )


class TraceAssistantView(generics.GenericAPIView):
    """
    Conversational TRACE AI assistant.

    POST /api/v1/trace-ai/submissions/<submission_id>/assistant/
    """

    permission_classes = [permissions.IsAuthenticated]

    serializer_class = TraceAssistantSerializer

    def post(self, request, *args, **kwargs):
        submission_id = kwargs.get("submission_id")

        # Verify submission ownership before processing the question.
        submission = get_authorized_submission(
            request.user,
            submission_id,
        )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        question = serializer.validated_data["question"]
        history = serializer.validated_data["history"]

        assistant = TraceAssistantService(
            user=request.user,
            submission_id=submission.id,
        )

        result = assistant.ask(
            question=question,
            history=history,
        )

        return Response(result)