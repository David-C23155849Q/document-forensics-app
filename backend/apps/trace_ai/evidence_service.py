
from django.core.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404

from apps.submissions.models import Submission
from apps.events.models import ForensicEvent
from apps.sessions.models import WritingSession
from apps.snapshots.models import DocumentSnapshot
from apps.ml_analysis.models import MLAnalysis

from apps.forensic.services.analytics_service import AnalyticsService


class TraceEvidenceService:
    """
    Retrieves structured, traceable forensic evidence for TRACE AI.

    Evidence is separated into:
        1. Recorded facts
        2. Calculated forensic statistics
        3. Existing ML analysis
        4. Evidence limitations

    This service does not determine whether misconduct occurred.
    """

    MAX_EVENTS = 100
    MAX_TEXT_LENGTH = 500
    MAX_DOCUMENT_EXCERPT_LENGTH = 2000

    def __init__(self, user, submission_id):
        self.user = user
        self.submission_id = submission_id

    def get_submission(self):
        """
        Retrieve a submission only when the requesting lecturer owns
        its associated assignment.

        Superusers are permitted to access submissions for administration.
        Students and unrelated lecturers are denied.
        """

        submission = get_object_or_404(
            Submission.objects.select_related(
                "assignment",
                "student",
            ),
            id=self.submission_id,
        )

        if getattr(self.user, "is_superuser", False):
            return submission

        if getattr(self.user, "role", None) != "LECTURER":
            raise PermissionDenied(
                "TRACE AI is available to lecturers only."
            )

        if submission.assignment.lecturer_id != self.user.id:
            raise PermissionDenied(
                "You do not have permission to examine this submission."
            )

        return submission

    @staticmethod
    def _truncate_text(value, limit=MAX_TEXT_LENGTH):
        if value is None:
            return None

        value = str(value)

        if len(value) <= limit:
            return value

        return value[:limit] + "... [truncated]"

    def get_submission_details(self, submission):
        assignment = submission.assignment
        student = submission.student

        return {
            "submission_id": submission.id,
            "status": submission.status,
            "started_at": (
                submission.started_at.isoformat()
                if submission.started_at else None
            ),
            "submitted_at": (
                submission.submitted_at.isoformat()
                if submission.submitted_at else None
            ),
            "last_synced_at": (
                submission.last_synced_at.isoformat()
                if submission.last_synced_at else None
            ),
            "final_word_count": submission.final_word_count,
            "final_character_count": submission.final_character_count,
            "assignment": {
                "id": assignment.id,
                "title": assignment.title,
                "code": assignment.assignment_code,
                "course": assignment.course,
                "total_marks": assignment.total_marks,
                "minimum_words": assignment.min_words,
                "maximum_words": assignment.max_words,
                "deadline": (
                    assignment.deadline.isoformat()
                    if assignment.deadline else None
                ),
            },
            "student": {
                "id": student.id,
                "username": student.username,
            },
        }

    def get_analytics(self, submission):
        """
        Reuse the existing forensic analytics implementation.
        """

        return AnalyticsService(submission).full_analytics()

    def get_events(self, submission):
        """
        Retrieve a bounded event history.

        Text excerpts are included only as limited supporting evidence.
        Full document contents are retrieved separately.
        """

        events = (
            ForensicEvent.objects
            .filter(submission=submission)
            .order_by("-timestamp", "-id")[:self.MAX_EVENTS]
        )

        results = []

        for event in events:
            results.append({
                "evidence_id": f"EVENT-{event.id}",
                "event_id": event.id,
                "event_type": event.event_type,
                "timestamp": event.timestamp.isoformat(),
                "sequence_number": event.sequence_number,
                "document_revision": event.document_revision,
                "source": event.source,
                "words_affected": event.words_affected,
                "characters_affected": event.characters_affected,
                "previous_word_count": event.previous_word_count,
                "new_word_count": event.new_word_count,
                "classification_confidence": (
                    event.classification_confidence
                ),
                "detection_method": event.detection_method,
                "session_id": event.session_id,
                "metadata": event.metadata or {},
                "inserted_text_excerpt": self._truncate_text(
                    event.inserted_text
                ),
                "deleted_text_excerpt": self._truncate_text(
                    event.deleted_text
                ),
            })

        return {
            "records": results,
            "returned_count": len(results),
            "maximum_records": self.MAX_EVENTS,
            "note": (
                "Events are returned newest first. "
                "This may be a limited view of the complete event history."
            ),
        }

    def get_sessions(self, submission):
        sessions = (
            WritingSession.objects
            .filter(submission=submission)
            .order_by("started_at")
        )

        results = []

        for session in sessions:
            results.append({
                "session_id": session.id,
                "started_at": session.started_at.isoformat(),
                "ended_at": (
                    session.ended_at.isoformat()
                    if session.ended_at else None
                ),
                "last_activity": (
                    session.last_activity.isoformat()
                    if session.last_activity else None
                ),
                "active_seconds": session.active_seconds,
                "idle_seconds": session.idle_seconds,
                "device_info": session.device_info,
            })

        return results

    def get_latest_snapshot(self, submission):
        """
        Retrieve the latest snapshot using sequence number as the
        primary ordering field.

        Sequence number is preferred because timestamps alone may not
        accurately represent client-side document ordering.
        """

        return (
            DocumentSnapshot.objects
            .filter(submission=submission)
            .order_by(
                "-sequence_number",
                "-timestamp",
                "-id",
            )
            .first()
        )

    @staticmethod
    def extract_snapshot_content(snapshot):
        """
        Extract the exact document text from a snapshot.

        Full snapshots store text in full_content.
        Intermediate snapshots store text in a lossless full_text diff.
        """

        if snapshot is None:
            return None, None

        if snapshot.full_content is not None:
            return snapshot.full_content, "full_content"

        diff = snapshot.diff

        if (
            isinstance(diff, dict)
            and diff.get("type") == "full_text"
            and isinstance(diff.get("content"), str)
        ):
            return diff["content"], "diff.full_text"

        return None, None

    def get_snapshot_summary(self, submission):
        """
        Retrieve snapshot metadata and identify the latest snapshot.
        """

        snapshots = DocumentSnapshot.objects.filter(
            submission=submission
        )

        latest = self.get_latest_snapshot(submission)

        return {
            "total_snapshots": snapshots.count(),
            "latest_snapshot": (
                {
                    "evidence_id": f"SNAPSHOT-{latest.id}",
                    "snapshot_id": latest.id,
                    "timestamp": latest.timestamp.isoformat(),
                    "sequence_number": latest.sequence_number,
                    "document_version": latest.document_version,
                    "word_count": latest.word_count,
                    "character_count": latest.character_count,
                    "paragraph_count": latest.paragraph_count,
                    "content_changed": latest.content_changed,
                    "is_full_snapshot": latest.is_full_snapshot,
                    "content_hash": latest.content_hash,
                }
                if latest else None
            ),
            "note": (
                "Snapshot metadata is provided together with "
                "separately bounded final document evidence."
            ),
        }

    def get_final_document_evidence(self, submission):
        """
        Retrieve the latest complete recorded document state.

        Counts are recalculated from the actual stored document text.
        They are compared with both the snapshot metadata and the
        final counts stored on the submission.
        """

        snapshot = self.get_latest_snapshot(submission)

        if snapshot is None:
            return {
                "available": False,
                "message": (
                    "No document snapshots have been recorded."
                ),
            }

        content, content_source = self.extract_snapshot_content(
            snapshot
        )

        if content is None:
            return {
                "available": False,
                "snapshot_id": snapshot.id,
                "evidence_id": f"SNAPSHOT-{snapshot.id}",
                "sequence_number": snapshot.sequence_number,
                "timestamp": snapshot.timestamp.isoformat(),
                "message": (
                    "The latest snapshot does not contain a "
                    "recoverable complete document state."
                ),
            }

        calculated_word_count = len(content.split())
        calculated_character_count = len(content)

        excerpt = self._truncate_text(
            content,
            self.MAX_DOCUMENT_EXCERPT_LENGTH,
        )

        return {
            "available": True,

            "evidence_id": f"SNAPSHOT-{snapshot.id}",

            "snapshot": {
                "snapshot_id": snapshot.id,
                "sequence_number": snapshot.sequence_number,
                "timestamp": snapshot.timestamp.isoformat(),
                "document_version": snapshot.document_version,
                "is_full_snapshot": snapshot.is_full_snapshot,
                "content_source": content_source,
                "content_hash": snapshot.content_hash,
            },

            "document_statistics": {
                "calculated_word_count": calculated_word_count,
                "calculated_character_count": calculated_character_count,
                "snapshot_word_count": snapshot.word_count,
                "snapshot_character_count": snapshot.character_count,
                "submission_word_count": submission.final_word_count,
                "submission_character_count": (
                    submission.final_character_count
                ),
                "word_count_matches_submission": (
                    calculated_word_count == submission.final_word_count
                ),
                "character_count_matches_submission": (
                    calculated_character_count
                    == submission.final_character_count
                ),
            },

            "document_excerpt": excerpt,

            "excerpt_truncated": (
                len(content) > self.MAX_DOCUMENT_EXCERPT_LENGTH
            ),

            "interpretation_note": (
                "This text is retrieved from the latest recorded "
                "document snapshot. Its presence does not establish "
                "who authored the content or where it originated."
            ),
        }

    def get_ml_analysis(self, submission):
        analysis = (
            MLAnalysis.objects
            .filter(submission=submission)
            .order_by("-created_at")
            .first()
        )

        if not analysis:
            return {
                "available": False,
                "message": (
                    "No ML analysis has been recorded for this submission."
                ),
            }

        return {
            "available": True,
            "analysis_id": analysis.id,
            "model_version": analysis.model_version,
            "created_at": analysis.created_at.isoformat(),
            "anomaly_score": analysis.anomaly_score,
            "score_type": "heuristic_review_index",
            "writing_pattern_score": analysis.writing_pattern_score,
            "insertion_pattern_score": analysis.insertion_pattern_score,
            "editing_pattern_score": analysis.editing_pattern_score,
            "authorship_consistency_indicator": (
                analysis.authorship_consistency_indicator
            ),
            "analysis_summary": analysis.analysis_summary,
            "signals": analysis.signals or [],
            "interpretation_warning": (
                "These scores describe patterns and anomalies. "
                "They are not probabilities of AI authorship or misconduct."
            ),
        }

    def build_evidence_packet(self):
        """
        Build the complete structured evidence packet for TRACE AI.
        """

        submission = self.get_submission()

        analytics = self.get_analytics(submission)

        return {
            "system": {
                "name": "TRACE AI",
                "product": "DocuSphere",
                "evidence_version": "1.1",
            },

            "submission": self.get_submission_details(submission),

            "recorded_evidence": {
                "events": self.get_events(submission),
                "writing_sessions": self.get_sessions(submission),
                "snapshots": self.get_snapshot_summary(submission),
                "final_document": self.get_final_document_evidence(
                    submission
                ),
            },

            "calculated_statistics": analytics,

            "machine_learning": self.get_ml_analysis(submission),

            "interpretation_rules": [
                "Recorded events describe activity captured by DocuSphere.",
                "Calculated statistics are derived from stored records.",
                "ML scores describe unusual patterns, not misconduct probability.",
                "Large insertions do not independently prove AI-generated writing.",
                "Inactivity does not establish what a student was doing.",
                "Missing events must not be interpreted as proof that an activity did not occur.",
                "AI interpretations must be distinguishable from recorded facts.",
                "Every important finding should reference supporting evidence IDs.",
                "Snapshot content establishes a recorded document state, not authorship.",
            ],

            "limitations": [
                "Evidence is limited to activity captured by the Word add-in and backend.",
                "The system does not capture all computer activity or system-wide keystrokes.",
                "The event history in this packet is limited to the latest 100 events.",
                "The final document excerpt is limited to a maximum of 2000 characters.",
                "Snapshot contents do not establish who authored the document.",
                "Statistical anomalies require human review and contextual interpretation.",
            ],
        }
