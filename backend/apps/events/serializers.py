
from rest_framework import serializers

from .models import ForensicEvent


class ForensicEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = ForensicEvent

        fields = [
            "id",
            "client_event_id",
            "submission",
            "session",
            "event_type",
            "timestamp",

            # Event ordering and document revision
            "sequence_number",
            "document_revision",
            "source",

            # Document position
            "document_position",
            "paragraph_index",
            "character_offset",

            # Change information
            "characters_affected",
            "words_affected",
            "inserted_text",
            "deleted_text",
            "previous_word_count",
            "new_word_count",

            # Document snapshots
            "snapshot_before",
            "snapshot_after",

            # Classification
            "detection_method",
            "classification_confidence",

            # Additional information
            "metadata",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]

        extra_kwargs = {
            "client_event_id": {
                "required": False,
                "allow_null": True,
                "allow_blank": True,
            },
            "session": {
                "required": False,
                "allow_null": True,
            },
            "sequence_number": {
                "required": False,
                "allow_null": True,
            },
            "document_revision": {
                "required": False,
                "allow_null": True,
            },
            "source": {
                "required": False,
            },
            "metadata": {
                "required": False,
                "allow_null": True,
            },
        }
