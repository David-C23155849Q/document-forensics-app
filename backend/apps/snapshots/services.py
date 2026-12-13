
"""
SnapshotManager: stores document checkpoints and intermediate document states.

Full snapshots are used as reconstruction checkpoints.
Intermediate snapshots preserve the exact document text in their diff payload,
so reconstruction does not lose paragraphs, whitespace, or punctuation.
"""

import hashlib

from django.conf import settings
from django.utils.dateparse import parse_datetime

from .models import DocumentSnapshot


def hash_content(content: str) -> str:
    return hashlib.sha256((content or "").encode("utf-8")).hexdigest()


class SnapshotManager:
    def __init__(self, submission, session):
        self.submission = submission
        self.session = session

    def _last_full_snapshot(self):
        return (
            DocumentSnapshot.objects.filter(
                submission=self.submission,
                is_full_snapshot=True,
            )
            .order_by("-timestamp", "-sequence_number", "-id")
            .first()
        )

    def _last_snapshot(self):
        return (
            DocumentSnapshot.objects.filter(
                submission=self.submission,
            )
            .order_by("-timestamp", "-sequence_number", "-id")
            .first()
        )

    def should_take_full_snapshot(self, timestamp, force=False) -> bool:
        if force:
            return True

        last_full = self._last_full_snapshot()

        if last_full is None:
            return True

        interval = settings.FORENSIC_CONFIG[
            "FULL_SNAPSHOT_INTERVAL_SECONDS"
        ]

        elapsed = (timestamp - last_full.timestamp).total_seconds()

        return elapsed >= interval

    def ingest(self, payload: dict) -> DocumentSnapshot:
        """
        Ingest one document snapshot.

        Intermediate snapshots preserve the exact document state using:
        {
            "type": "full_text",
            "content": "complete document text"
        }

        This is intentionally lossless. It avoids the whitespace and
        paragraph-break problems caused by word-based diffs.
        """

        client_id = payload.get("client_snapshot_id")

        # Idempotency: do not store an already received snapshot.
        if client_id:
            existing = DocumentSnapshot.objects.filter(
                client_snapshot_id=client_id
            ).first()

            if existing:
                return existing

        timestamp = payload["timestamp"]

        if isinstance(timestamp, str):
            timestamp = parse_datetime(timestamp)

        if timestamp is None:
            raise ValueError("Invalid snapshot timestamp.")

        content = payload.get("content")

        if content is None:
            raise ValueError("Snapshot content is missing.")

        if not isinstance(content, str):
            raise ValueError("Snapshot content must be text.")

        content_hash = hash_content(content)

        last_snapshot = self._last_snapshot()

        is_full = self.should_take_full_snapshot(
            timestamp,
            force=payload.get("force_full", False),
        )

        # Preserve exact document state in intermediate snapshots.
        # Do not use word-based diffs because they can destroy whitespace.
        if is_full:
            diff_data = payload.get("diff")
            full_content = content
        else:
            diff_data = {
                "type": "full_text",
                "content": content,
            }
            full_content = None

        snapshot = DocumentSnapshot.objects.create(
            client_snapshot_id=client_id,
            submission=self.submission,
            session=self.session,
            timestamp=timestamp,
            sequence_number=payload["sequence_number"],
            document_version=payload.get("document_version", 1),
            word_count=payload.get("word_count", 0),
            character_count=payload.get("character_count", len(content)),
            paragraph_count=payload.get("paragraph_count", 0),
            cursor_position=payload.get("cursor_position"),
            content_hash=content_hash,
            content_changed=payload.get("content_changed", False),
            change_type=payload.get("change_type", ""),
            diff=diff_data,
            full_content=full_content,
            is_full_snapshot=is_full,
            previous_snapshot=last_snapshot,
        )

        return snapshot
