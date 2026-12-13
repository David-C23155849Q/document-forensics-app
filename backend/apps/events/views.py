
from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.utils import timezone
from django.utils.dateparse import parse_datetime

from rest_framework import generics, permissions, filters
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.events.models import ForensicEvent
from apps.events.serializers import ForensicEventSerializer
from apps.sessions.models import WritingSession
from apps.snapshots.models import DocumentSnapshot
from apps.snapshots.services import SnapshotManager
from apps.submissions.models import Submission


# ==========================================================
# ACCESS CONTROL
# ==========================================================

def check_submission_access(user, submission):
    if user.role == "STUDENT":
        if submission.student_id != user.id:
            raise PermissionDenied(
                "You cannot access this submission."
            )

    elif user.role == "LECTURER":
        if submission.assignment.lecturer_id != user.id:
            raise PermissionDenied(
                "You cannot access this submission."
            )

    elif not user.is_superuser:
        raise PermissionDenied(
            "You are not authorized to access these events."
        )


def parse_event_datetime(value, field_name):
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


# ==========================================================
# EVENT LIST
# ==========================================================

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

        event_type = params.get("event_type")
        if event_type:
            queryset = queryset.filter(event_type=event_type)

        session = params.get("session")
        if session:
            queryset = queryset.filter(session_id=session)

        source = params.get("source")
        if source:
            queryset = queryset.filter(source=source)

        confidence = params.get("classification_confidence")
        if confidence:
            queryset = queryset.filter(
                classification_confidence=confidence
            )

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


# ==========================================================
# SYNCHRONIZATION
# ==========================================================

class SyncView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):

        submission_id = request.data.get("submission_id")

        submission = Submission.objects.filter(
            id=submission_id
        ).first()

        if not submission:
            return Response(
                {"detail": "Submission not found."},
                status=404,
            )

        check_submission_access(
            request.user,
            submission,
        )

        max_batch = settings.FORENSIC_CONFIG["MAX_BATCH_SIZE"]

        incoming_events = request.data.get("events", [])
        incoming_snapshots = request.data.get("snapshots", [])

        if not isinstance(incoming_events, list):
            raise ValidationError({
                "events": "Expected a list."
            })

        if not isinstance(incoming_snapshots, list):
            raise ValidationError({
                "snapshots": "Expected a list."
            })

        incoming_events = incoming_events[:max_batch]
        incoming_snapshots = incoming_snapshots[:max_batch]

        accepted_events = []
        accepted_snapshots = []
        duplicate_events = []
        duplicate_snapshots = []
        errors = []

        # --------------------------------------------------
        # 1. PROCESS SNAPSHOTS
        # --------------------------------------------------

        for payload in incoming_snapshots:

            client_id = payload.get("client_snapshot_id")

            try:
                session = WritingSession.objects.get(
                    id=payload["session_id"],
                    submission=submission,
                )

                existing = None

                if client_id:
                    existing = DocumentSnapshot.objects.filter(
                        client_snapshot_id=client_id
                    ).first()

                if existing:

                    if existing.submission_id == submission.id:
                        duplicate_snapshots.append(client_id)
                    else:
                        errors.append({
                            "snapshot": client_id,
                            "error": "Snapshot ID belongs to another submission.",
                        })

                    continue

                manager = SnapshotManager(
                    submission,
                    session,
                )

                with transaction.atomic():
                    snapshot = manager.ingest(payload)

                accepted_snapshots.append(snapshot.id)

            except IntegrityError:

                existing = DocumentSnapshot.objects.filter(
                    client_snapshot_id=client_id
                ).first()

                if existing and existing.submission_id == submission.id:
                    duplicate_snapshots.append(client_id)
                else:
                    errors.append({
                        "snapshot": client_id,
                        "error": "Could not safely save snapshot.",
                    })

            except Exception as exc:
                errors.append({
                    "snapshot": client_id,
                    "error": str(exc),
                })

        # --------------------------------------------------
        # 2. PROCESS FORENSIC EVENTS
        # --------------------------------------------------

        for payload in incoming_events:

            client_id = payload.get("client_event_id")

            if client_id:

                existing = ForensicEvent.objects.filter(
                    client_event_id=client_id
                ).first()

                if existing:

                    if existing.submission_id == submission.id:
                        duplicate_events.append(client_id)
                    else:
                        errors.append({
                            "event": client_id,
                            "error": "Event ID belongs to another submission.",
                        })

                    continue

            try:

                timestamp = parse_event_datetime(
                    payload.get("timestamp", ""),
                    "timestamp",
                )

                session = None
                session_id = payload.get("session_id")

                if session_id is not None:
                    session = WritingSession.objects.get(
                        id=session_id,
                        submission=submission,
                    )

                source = payload.get("source", "WORD_ADDIN")

                if source == "word_document":
                    source = ForensicEvent.Source.WORD_ADDIN

                allowed_sources = {
                    choice[0]
                    for choice in ForensicEvent.Source.choices
                }

                if source not in allowed_sources:
                    raise ValidationError({
                        "source": "Invalid event source."
                    })

                event_type = payload.get("event_type")

                allowed_event_types = {
                    choice[0]
                    for choice in ForensicEvent.EventType.choices
                }

                if event_type not in allowed_event_types:
                    raise ValidationError({
                        "event_type": "Invalid event type."
                    })

                confidence = payload.get(
                    "classification_confidence",
                    ForensicEvent.Confidence.MEDIUM,
                )

                allowed_confidences = {
                    choice[0]
                    for choice in ForensicEvent.Confidence.choices
                }

                if confidence not in allowed_confidences:
                    raise ValidationError({
                        "classification_confidence": "Invalid confidence value."
                    })

                event_data = {
                    "client_event_id": client_id,
                    "submission": submission,
                    "session": session,
                    "event_type": event_type,
                    "timestamp": timestamp,

                    "sequence_number": payload.get("sequence_number"),
                    "document_revision": payload.get("document_revision"),

                    "source": source,

                    "document_position": payload.get("document_position"),
                    "paragraph_index": payload.get("paragraph_index"),
                    "character_offset": payload.get("character_offset"),

                    "characters_affected": payload.get(
                        "characters_affected", 0
                    ),
                    "words_affected": payload.get(
                        "words_affected", 0
                    ),

                    "inserted_text": payload.get("inserted_text", ""),
                    "deleted_text": payload.get("deleted_text", ""),

                    "previous_word_count": payload.get(
                        "previous_word_count", 0
                    ),
                    "new_word_count": payload.get(
                        "new_word_count", 0
                    ),

                    "detection_method": payload.get(
                        "detection_method",
                        "client_reported",
                    ),

                    "classification_confidence": confidence,

                    "metadata": payload.get("metadata"),
                }

                with transaction.atomic():
                    event = ForensicEvent.objects.create(
                        **event_data
                    )

                accepted_events.append(event.id)

            except IntegrityError:

                existing = ForensicEvent.objects.filter(
                    client_event_id=client_id
                ).first()

                if existing and existing.submission_id == submission.id:
                    duplicate_events.append(client_id)
                else:
                    errors.append({
                        "event": client_id,
                        "error": "Could not safely save event.",
                    })

            except Exception as exc:
                errors.append({
                    "event": client_id,
                    "error": str(exc),
                })

        # --------------------------------------------------
        # 3. UPDATE SUBMISSION SYNC TIME
        # --------------------------------------------------

        submission.last_synced_at = timezone.now()

        submission.save(
            update_fields=["last_synced_at"]
        )

        return Response({
            "accepted_events": accepted_events,
            "accepted_snapshots": accepted_snapshots,
            "duplicates": duplicate_events,
            "duplicate_snapshots": duplicate_snapshots,
            "errors": errors,
        })
