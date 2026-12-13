
"""
DocumentReconstructionService: reconstructs document text at a requested
timestamp or forensic event using full snapshots and lossless intermediate
document states.
"""

from apps.events.models import ForensicEvent
from apps.snapshots.models import DocumentSnapshot

from .diff_engine import DiffEngine


class DocumentReconstructionService:
    def __init__(self, submission):
        self.submission = submission

    def _nearest_full_snapshot(self, timestamp):
        return (
            DocumentSnapshot.objects.filter(
                submission=self.submission,
                is_full_snapshot=True,
                timestamp__lte=timestamp,
            )
            .order_by("-timestamp", "-sequence_number", "-id")
            .first()
        )

    def _snapshot_has_document_text(self, snapshot):
        """Check whether a snapshot contains usable document text."""

        if snapshot.full_content is not None:
            return bool(snapshot.full_content.strip()) or snapshot.word_count == 0

        if isinstance(snapshot.diff, dict):
            if snapshot.diff.get("type") == "full_text":
                content = snapshot.diff.get("content", "")
                return bool(content.strip()) or snapshot.word_count == 0

        return False

    def get_document_at_timestamp(self, timestamp) -> dict:
        checkpoint = self._nearest_full_snapshot(timestamp)

        if checkpoint is None:
            return {
                "content": "",
                "word_count": 0,
                "character_count": 0,
                "snapshot_id": None,
                "timestamp": None,
            }

        text = checkpoint.full_content or ""
        last_snapshot = checkpoint

        intermediate = (
            DocumentSnapshot.objects.filter(
                submission=self.submission,
                timestamp__gte=checkpoint.timestamp,
                timestamp__lte=timestamp,
            )
            .order_by("timestamp", "sequence_number", "id")
        )

        for snap in intermediate:
            if snap.id == checkpoint.id:
                continue

            if snap.is_full_snapshot:
                if snap.full_content is not None:
                    text = snap.full_content

            elif snap.diff:
                diff_data = snap.diff

                if (
                    isinstance(diff_data, dict)
                    and diff_data.get("type") == "full_text"
                ):
                    text = diff_data.get("content", "")

                elif isinstance(diff_data, list):
                    text = DiffEngine.apply_diff(text, diff_data)

            elif snap.full_content is not None:
                text = snap.full_content

            last_snapshot = snap

        return {
            "content": text,
            "word_count": last_snapshot.word_count,
            "character_count": last_snapshot.character_count,
            "snapshot_id": last_snapshot.id,
            "timestamp": last_snapshot.timestamp,
        }

    def get_document_at_event(self, event_id) -> dict:
        """
        Reconstruct the document associated with a forensic event.

        Snapshots are matched by session and sequence number. If the
        matching snapshot contains no text, the next usable snapshot
        from the same session is used.
        """

        event = ForensicEvent.objects.get(
            id=event_id,
            submission=self.submission,
        )

        snapshots = DocumentSnapshot.objects.filter(
            submission=self.submission,
            session_id=event.session_id,
        )

        if event.sequence_number is not None:
            matching_snapshots = snapshots.filter(
                sequence_number__gte=event.sequence_number
            ).order_by("sequence_number", "timestamp", "id")

            snapshot = next(
                (
                    snap for snap in matching_snapshots
                    if self._snapshot_has_document_text(snap)
                ),
                None,
            )

            if snapshot is None:
                earlier_snapshots = snapshots.filter(
                    sequence_number__lte=event.sequence_number
                ).order_by("-sequence_number", "-timestamp", "-id")

                snapshot = next(
                    (
                        snap for snap in earlier_snapshots
                        if self._snapshot_has_document_text(snap)
                    ),
                    None,
                )
        else:
            snapshot = (
                snapshots.filter(timestamp__gte=event.timestamp)
                .order_by("timestamp", "id")
                .first()
            )

            if snapshot is None:
                snapshot = (
                    snapshots.filter(timestamp__lte=event.timestamp)
                    .order_by("-timestamp", "-id")
                    .first()
                )

        if snapshot is None:
            return {
                "content": "",
                "word_count": 0,
                "character_count": 0,
                "snapshot_id": None,
                "timestamp": None,
                "event_id": event.id,
                "event_sequence": event.sequence_number,
                "message": "No usable document snapshot was found for this event.",
            }

        state = self.get_document_at_timestamp(snapshot.timestamp)

        state["event_id"] = event.id
        state["event_sequence"] = event.sequence_number
        state["event_timestamp"] = event.timestamp
        state["matched_snapshot_sequence"] = snapshot.sequence_number

        return state

    def get_document_at_snapshot(self, snapshot_id) -> dict:
        snapshot = DocumentSnapshot.objects.get(
            id=snapshot_id,
            submission=self.submission,
        )

        return self.get_document_at_timestamp(snapshot.timestamp)

    def compare_snapshots(self, snapshot_id_a, snapshot_id_b) -> dict:
        state_a = self.get_document_at_snapshot(snapshot_id_a)
        state_b = self.get_document_at_snapshot(snapshot_id_b)

        diff_ops = DiffEngine.diff_words(
            state_a["content"],
            state_b["content"],
        )

        return {
            "before": state_a,
            "after": state_b,
            "diff": DiffEngine.serialize(diff_ops),
        }

    def generate_replay_sequence(
        self,
        start_timestamp,
        end_timestamp,
        step_seconds=30,
    ):
        from datetime import timedelta

        if step_seconds <= 0:
            raise ValueError("step_seconds must be greater than zero.")

        sequence = []
        cursor = start_timestamp

        while cursor <= end_timestamp:
            state = self.get_document_at_timestamp(cursor)

            sequence.append({
                "timestamp": cursor.isoformat(),
                "snapshot_id": state["snapshot_id"],
                "word_count": state["word_count"],
            })

            cursor += timedelta(seconds=step_seconds)

        return sequence
