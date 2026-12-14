from django.urls import path

from apps.trace_ai.views import (
    TraceAnalysisView,
    TraceAssistantView,
)


urlpatterns = [
    path(
        "trace-ai/submissions/<int:submission_id>/analyze/",
        TraceAnalysisView.as_view(),
        name="trace-ai-submission-analysis",
    ),

    path(
        "trace-ai/submissions/<int:submission_id>/assistant/",
        TraceAssistantView.as_view(),
        name="trace-ai-submission-assistant",
    ),
]