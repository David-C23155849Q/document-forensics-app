from django.conf import settings
from django.utils.dateparse import parse_datetime
from apps.snapshots.models import DocumentSnapshot
from rest_framework import permissions
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.events.models import ForensicEvent
from apps.sessions.models import WritingSession
from apps.snapshots.services import SnapshotManager
from apps.submissions.models import Submission

from .services.analytics_service import AnalyticsService
from .services.document_reconstruction import DocumentReconstructionService
from .services.timeline_service import TimelineService


def _check_access(user, submission):
    if user.role == "STUDENT" and submission.student_id != user.id:
        raise PermissionDenied("Not your submission.")
    if user.role == "LECTURER" and submission.assignment.lecturer_id != user.id:
        raise PermissionDenied("Not your assignment.")



class SyncView(APIView):
    """
    POST /api/v1/sync/

    Stores events captured by the Word add-in and ingests snapshots.
    The backend does not independently generate editing events from
    snapshots, preventing duplicate event records.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        submission_id = request.data.get("submission_id")

        submission = Submission.objects.filter(
            id=submission_id
        ).first()

        if not submission:
            return Response(
                {"detail": "Submission not found."},
                status=404
            )

        _check_access(request.user, submission)

        max_batch = settings.FORENSIC_CONFIG["MAX_BATCH_SIZE"]

        incoming_events = request.data.get("events", [])
        incoming_snapshots = request.data.get("snapshots", [])

        if not isinstance(incoming_events, list):
            return Response(
                {"detail": "Events must be a list."},
                status=400
            )

        if not isinstance(incoming_snapshots, list):
            return Response(
                {"detail": "Snapshots must be a list."},
                status=400
            )

        incoming_events = incoming_events[:max_batch]
        incoming_snapshots = incoming_snapshots[:max_batch]

        accepted_events = []
        duplicate_events = []
        accepted_snapshots = []
        duplicate_snapshots = []
        errors = []

        # --------------------------------------------------
        # 1. INGEST DOCUMENT SNAPSHOTS
        # --------------------------------------------------

        for snap_payload in incoming_snapshots:
            client_id = snap_payload.get("client_snapshot_id")

            try:
                session_id = snap_payload.get("session_id")

                session = WritingSession.objects.filter(
                    id=session_id,
                    submission=submission
                ).first()

                if not session:
                    raise ValueError(
                        "Invalid writing session for this submission."
                    )

                # Avoid processing an already synchronized snapshot.
                from apps.snapshots.models import DocumentSnapshot

                existing_snapshot = None

                if client_id:
                    existing_snapshot = (
                        DocumentSnapshot.objects.filter(
                            client_snapshot_id=client_id
                        ).first()
                    )

                if existing_snapshot:
                    duplicate_snapshots.append(client_id)
                    continue

                manager = SnapshotManager(submission, session)

                snapshot = manager.ingest(snap_payload)

                accepted_snapshots.append(snapshot.id)

            except Exception as exc:
                errors.append({
                    "snapshot": client_id,
                    "error": str(exc),
                })

        # IMPORTANT:
        # Do not run ForensicEventDetector here.
        # The Word add-in already sends the editing events.
        # Running another detector against these snapshots can
        # create duplicate records for the same document changes.

        # --------------------------------------------------
        # 2. INGEST WORD ADD-IN EVENTS
        # --------------------------------------------------

        for event_payload in incoming_events:
            client_id = event_payload.get("client_event_id") or None

            try:
                if client_id and ForensicEvent.objects.filter(
                    client_event_id=client_id
                ).exists():
                    duplicate_events.append(client_id)
                    continue

                session_id = event_payload.get("session_id")

                session = None

                if session_id:
                    session = WritingSession.objects.filter(
                        id=session_id,
                        submission=submission
                    ).first()

                    if not session:
                        raise ValueError(
                            "Invalid writing session for this submission."
                        )

                timestamp_value = event_payload.get("timestamp")
                timestamp = parse_datetime(timestamp_value)

                if timestamp is None:
                    raise ValueError("Invalid event timestamp.")

                from django.utils import timezone

                if timezone.is_naive(timestamp):
                    timestamp = timezone.make_aware(timestamp)

                event_type = event_payload.get("event_type")

                if event_type not in ForensicEvent.EventType.values:
                    raise ValueError(
                        f"Invalid event type: {event_type}"
                    )

                source = event_payload.get(
                    "source",
                    ForensicEvent.Source.WORD_ADDIN
                )

                if source not in ForensicEvent.Source.values:
                    raise ValueError(
                        f"Invalid event source: {source}"
                    )

                confidence = event_payload.get(
                    "classification_confidence",
                    ForensicEvent.Confidence.MEDIUM
                )

                if confidence not in ForensicEvent.Confidence.values:
                    confidence = ForensicEvent.Confidence.MEDIUM

                event = ForensicEvent.objects.create(
                    client_event_id=client_id,
                    submission=submission,
                    session=session,

                    event_type=event_type,
                    timestamp=timestamp,

                    # Sequence and revision information
                    sequence_number=event_payload.get(
                        "sequence_number"
                    ),
                    document_revision=event_payload.get(
                        "document_revision"
                    ),

                    # Event source and document position
                    source=source,
                    document_position=event_payload.get(
                        "document_position"
                    ),
                    paragraph_index=event_payload.get(
                        "paragraph_index"
                    ),
                    character_offset=event_payload.get(
                        "character_offset"
                    ),

                    # Change details
                    characters_affected=event_payload.get(
                        "characters_affected", 0
                    ),
                    words_affected=event_payload.get(
                        "words_affected", 0
                    ),
                    inserted_text=event_payload.get(
                        "inserted_text"
                    ),
                    deleted_text=event_payload.get(
                        "deleted_text"
                    ),

                    # Document word counts
                    previous_word_count=event_payload.get(
                        "previous_word_count", 0
                    ),
                    new_word_count=event_payload.get(
                        "new_word_count", 0
                    ),

                    detection_method=event_payload.get(
                        "detection_method",
                        "client_reported"
                    ),

                    classification_confidence=confidence,

                    metadata=event_payload.get("metadata"),
                )

                accepted_events.append(event.id)

            except Exception as exc:
                errors.append({
                    "event": client_id,
                    "error": str(exc),
                })

        # --------------------------------------------------
        # 3. UPDATE SUBMISSION SYNC TIME
        # --------------------------------------------------

        from django.utils import timezone

        submission.last_synced_at = timezone.now()

        submission.save(
            update_fields=["last_synced_at"]
        )

        # --------------------------------------------------
        # 4. RETURN SYNC RESULTS
        # --------------------------------------------------

        return Response({
            "accepted_events": accepted_events,
            "accepted_snapshots": accepted_snapshots,
            "duplicates": duplicate_events,
            "duplicate_snapshots": duplicate_snapshots,
            "errors": errors,
        })



class TimelineView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, submission_id):
        submission = Submission.objects.filter(id=submission_id).first()
        if not submission:
            return Response({"detail": "Not found."}, status=404)
        _check_access(request.user, submission)
        return Response(TimelineService(submission).build())



class DocumentStateView(APIView):
    """GET /submissions/{id}/document/state/?timestamp=...&event_id=..."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, submission_id):
        submission = Submission.objects.filter(id=submission_id).first()

        if not submission:
            return Response({"detail": "Not found."}, status=404)

        _check_access(request.user, submission)

        service = DocumentReconstructionService(submission)

        event_id = request.query_params.get("event_id")

        if event_id:
            try:
                event_id = int(event_id)
            except (TypeError, ValueError):
                return Response(
                    {"detail": "Invalid event_id."},
                    status=400,
                )

            try:
                state = service.get_document_at_event(event_id)
            except ForensicEvent.DoesNotExist:
                return Response(
                    {"detail": "Event not found."},
                    status=404,
                )
        else:
            timestamp = request.query_params.get("timestamp")

            if timestamp:
                parsed_timestamp = parse_datetime(timestamp)

                if parsed_timestamp is None:
                    return Response(
                        {"detail": "Invalid timestamp."},
                        status=400,
                    )

                state = service.get_document_at_timestamp(parsed_timestamp)
            else:
                from django.utils import timezone
                state = service.get_document_at_timestamp(timezone.now())

        return Response(state)



class CompareView(APIView):
    """
    GET /submissions/{id}/compare/

    Event comparison:
        ?event_id=1061

    Snapshot comparison:
        ?before=12&after=15
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, submission_id):
        submission = Submission.objects.filter(
            id=submission_id
        ).first()

        if not submission:
            return Response(
                {"detail": "Not found."},
                status=404,
            )

        _check_access(request.user, submission)

        service = DocumentReconstructionService(submission)

        # Event-based before-and-after comparison
        event_id = request.query_params.get("event_id")

        if event_id:
            try:
                event_id = int(event_id)
                if event_id <= 0:
                    raise ValueError
            except (TypeError, ValueError):
                return Response(
                    {"detail": "Invalid event_id."},
                    status=400,
                )

            try:
                result = service.compare_event(event_id)
            except ForensicEvent.DoesNotExist:
                return Response(
                    {"detail": "Event not found."},
                    status=404,
                )

            return Response(result)

        # Existing snapshot-based comparison
        before_id = request.query_params.get("before")
        after_id = request.query_params.get("after")

        if not before_id or not after_id:
            return Response(
                {
                    "detail": (
                        "Provide event_id or both before and "
                        "after snapshot IDs."
                    )
                },
                status=400,
            )

        try:
            before_id = int(before_id)
            after_id = int(after_id)

            if before_id <= 0 or after_id <= 0:
                raise ValueError

        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid snapshot IDs."},
                status=400,
            )

        try:
            result = service.compare_snapshots(
                before_id,
                after_id,
            )
        except DocumentSnapshot.DoesNotExist:
            return Response(
                {"detail": "Snapshot not found."},
                status=404,
            )

        return Response(result)


class ReplayView(APIView):
    """GET /submissions/{id}/replay/?start=...&end=...&step=30"""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, submission_id):
        submission = Submission.objects.filter(id=submission_id).first()
        if not submission:
            return Response({"detail": "Not found."}, status=404)
        _check_access(request.user, submission)
        start = parse_datetime(request.query_params.get("start")) if request.query_params.get("start") else submission.started_at
        end = parse_datetime(request.query_params.get("end")) if request.query_params.get("end") else submission.submitted_at
        step = int(request.query_params.get("step", 30))
        if not start or not end:
            return Response({"detail": "No writing activity recorded yet."}, status=400)
        service = DocumentReconstructionService(submission)
        return Response(service.generate_replay_sequence(start, end, step))


class AnalyticsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, submission_id):
        submission = Submission.objects.filter(id=submission_id).first()
        if not submission:
            return Response({"detail": "Not found."}, status=404)
        _check_access(request.user, submission)
        return Response(AnalyticsService(submission).full_analytics())
