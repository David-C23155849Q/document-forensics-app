
"""
DocumentReconstructionService: reconstructs document text at a requested
timestamp, forensic event, or snapshot, and compares historical states.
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

    def _state_from_snapshot(self, snapshot):
        """
        Return the exact document state stored in a lossless snapshot.

        New intermediate snapshots store their complete document text
        in diff['content'], while full snapshots use full_content.
        """

        if snapshot.full_content is not None:
            content = snapshot.full_content

        elif (
            isinstance(snapshot.diff, dict)
            and snapshot.diff.get("type") == "full_text"
        ):
            content = snapshot.diff.get("content", "")

        else:
            raise ValueError(
                f"Snapshot {snapshot.id} does not contain a complete document state."
            )

        return {
            "content": content,
            "word_count": snapshot.word_count,
            "character_count": snapshot.character_count,
            "snapshot_id": snapshot.id,
            "snapshot_sequence": snapshot.sequence_number,
            "timestamp": snapshot.timestamp,
        }

    def _empty_state(self):
        return {
            "content": "",
            "word_count": 0,
            "character_count": 0,
            "snapshot_id": None,
            "snapshot_sequence": None,
            "timestamp": None,
        }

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

    
    
    def compare_event(self, event_id) -> dict:
        """
        Compare document states around a forensic event.

        If the previous snapshot lacks document text, a verified insertion
        can be reversed from the after-state to derive the before-state.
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
            before_snapshot = (
                snapshots.filter(
                    sequence_number__lt=event.sequence_number
                )
                .order_by("-sequence_number", "-timestamp", "-id")
                .first()
            )

            after_snapshot = (
                snapshots.filter(
                    sequence_number__gte=event.sequence_number
                )
                .order_by("sequence_number", "timestamp", "id")
                .first()
            )
        else:
            before_snapshot = (
                snapshots.filter(timestamp__lt=event.timestamp)
                .order_by("-timestamp", "-id")
                .first()
            )

            after_snapshot = (
                snapshots.filter(timestamp__gte=event.timestamp)
                .order_by("timestamp", "id")
                .first()
            )

        before_state = (
            self.get_document_at_timestamp(before_snapshot.timestamp)
            if before_snapshot
            else self._empty_state()
        )

        after_state = (
            self.get_document_at_timestamp(after_snapshot.timestamp)
            if after_snapshot
            else self._empty_state()
        )

        if before_snapshot:
            before_state["snapshot_id"] = before_snapshot.id
            before_state["snapshot_sequence"] = before_snapshot.sequence_number

        if after_snapshot:
            after_state["snapshot_id"] = after_snapshot.id
            after_state["snapshot_sequence"] = after_snapshot.sequence_number

        before_state["reconstruction_method"] = "snapshot"
        after_state["reconstruction_method"] = "snapshot"

        # Recover a missing before-state by reversing a verified insertion.
        actual_before_count = len(before_state["content"].split())
        actual_after_count = len(after_state["content"].split())

        inserted_text = event.inserted_text or ""
        inserted_word_count = len(inserted_text.split())

        can_reverse_insertion = (
            event.event_type == "large_insertion"
            and bool(inserted_text)
            and bool(after_state["content"])
            and inserted_text in after_state["content"]
            and event.previous_word_count is not None
            and event.new_word_count is not None
            and event.words_affected == inserted_word_count
            and actual_after_count == event.new_word_count
            and actual_before_count != event.previous_word_count
        )

        if can_reverse_insertion:
            derived_before = after_state["content"].replace(
                inserted_text,
                "",
                1,
            )

            derived_word_count = len(derived_before.split())

            if derived_word_count == event.previous_word_count:
                before_state = {
                    "content": derived_before,
                    "word_count": derived_word_count,
                    "character_count": len(derived_before),
                    "snapshot_id": None,
                    "snapshot_sequence": (
                        before_snapshot.sequence_number
                        if before_snapshot
                        else None
                    ),
                    "timestamp": event.timestamp,
                    "reconstruction_method": "verified_event_reversal",
                }

        diff_ops = DiffEngine.diff_words(
            before_state["content"],
            after_state["content"],
        )

        serialized_diff = DiffEngine.serialize(diff_ops)

        inserted_words = sum(
            len(operation.new_words)
            for operation in diff_ops
            if operation.op == "insert"
        )

        deleted_words = sum(
            len(operation.old_words)
            for operation in diff_ops
            if operation.op == "delete"
        )

        replaced_words = sum(
            len(operation.new_words)
            for operation in diff_ops
            if operation.op == "replace"
        )

        replacement_operations = sum(
            1 for operation in diff_ops
            if operation.op == "replace"
        )

        return {
            "event": {
                "id": event.id,
                "event_type": event.event_type,
                "timestamp": event.timestamp,
                "sequence_number": event.sequence_number,
                "words_affected": event.words_affected,
                "characters_affected": event.characters_affected,
                "previous_word_count": event.previous_word_count,
                "new_word_count": event.new_word_count,
                "inserted_text": event.inserted_text,
                "deleted_text": event.deleted_text,
                "detection_method": event.detection_method,
                "classification_confidence": event.classification_confidence,
            },
            "before": before_state,
            "after": after_state,
            "diff": serialized_diff,
            "summary": {
                "inserted_words": inserted_words,
                "deleted_words": deleted_words,
                "replaced_words": replaced_words,
                "replacement_operations": replacement_operations,
                "total_change_operations": len(diff_ops),
                "before_word_count": before_state["word_count"],
                "after_word_count": after_state["word_count"],
                "net_word_change": (
                    after_state["word_count"] - before_state["word_count"]
                ),
            },
            "comparison_available": bool(
                before_state["content"] and after_state["content"]
            ),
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

        if start_timestamp > end_timestamp:
            raise ValueError("End timestamp must be after start timestamp.")

        sequence = []
        cursor = start_timestamp

        while cursor <= end_timestamp:
            state = self.get_document_at_timestamp(cursor)

            sequence.append({
                "timestamp": cursor.isoformat(),
                "snapshot_id": state.get("snapshot_id"),
                "snapshot_sequence": state.get("snapshot_sequence"),
                "word_count": state.get("word_count", 0),
                "character_count": state.get("character_count", 0),
                "content": state.get("content", ""),
            })

            cursor += timedelta(seconds=step_seconds)

        # Always include the final document state.
        if not sequence or sequence[-1]["timestamp"] != end_timestamp.isoformat():
            state = self.get_document_at_timestamp(end_timestamp)

            sequence.append({
                "timestamp": end_timestamp.isoformat(),
                "snapshot_id": state.get("snapshot_id"),
                "snapshot_sequence": state.get("snapshot_sequence"),
                "word_count": state.get("word_count", 0),
                "character_count": state.get("character_count", 0),
                "content": state.get("content", ""),
            })

        return sequence

