
import re


class ConversationRouter:
    """
    Determines whether a TRACE AI message belongs to:

    1. General conversation
    2. Forensic investigation

    Uses the current question and recent conversation history.
    Does not retrieve evidence or call an AI model.
    """

    GENERAL = "general"
    FORENSIC = "forensic"

    FORENSIC_KEYWORDS = {
        "submission",
        "submissions",
        "forensic",
        "forensics",
        "evidence",
        "evidences",
        "insertion",
        "insertions",
        "deletion",
        "deletions",
        "replacement",
        "replacements",
        "revision",
        "revisions",
        "snapshot",
        "snapshots",
        "timeline",
        "timestamps",
        "writing session",
        "writing sessions",
        "document history",
        "document activity",
        "editing history",
        "editing activity",
        "word count",
        "inserted text",
        "deleted text",
        "student's document",
        "student document",
        "ai detection",
        "anomaly score",
        "risk score",
        "authorship",
        "document comparison",
        "document playback",
        "writing behaviour",
        "writing behavior",
        "event history",
        "recorded activity",
    }

    FORENSIC_FOLLOW_UPS = {
        "explain that",
        "explain that further",
        "explain it",
        "explain it further",
        "tell me more",
        "elaborate",
        "go deeper",
        "what does that mean",
        "what does it mean",
        "why is that",
        "how did that happen",
        "what did you find",
        "what have you found",
        "what else did you find",
        "can you explain further",
        "explain further",
        "continue",
        "continue explaining",
        "give me more details",
        "show me more details",
        "can you elaborate",
        "why did that happen",
        "what happened next",
        "can you clarify",
        "clarify that",
        "expand on that",
    }

    @staticmethod
    def normalize(text):
        if not isinstance(text, str):
            return ""

        text = text.lower().strip()
        text = re.sub(r"[^\w\s']", " ", text)
        text = re.sub(r"\s+", " ", text)

        return text.strip()

    @classmethod
    def contains_forensic_intent(cls, text):
        normalized = cls.normalize(text)

        if not normalized:
            return False

        return any(
            keyword in normalized
            for keyword in cls.FORENSIC_KEYWORDS
        )

    @staticmethod
    def contains_evidence_reference(text):
        """
        Detect explicit references to recorded evidence IDs.

        Examples:
            EVENT-1144
            event_1144
            event 1144
            SNAPSHOT-3168
            SESSION-123
        """

        if not isinstance(text, str):
            return False

        pattern = r"\b(?:event|snapshot|session)[\s_-]*\d+\b"

        return bool(
            re.search(pattern, text, re.IGNORECASE)
        )

    @classmethod
    def has_forensic_context(cls, history):
        """
        Determine whether recent conversation established
        a forensic investigation context.
        """

        if not isinstance(history, list):
            return False

        recent_history = history[-6:]

        for message in reversed(recent_history):
            if not isinstance(message, dict):
                continue

            content = message.get("content", "")

            if (
                cls.contains_forensic_intent(content)
                or cls.contains_evidence_reference(content)
            ):
                return True

        return False

    @classmethod
    def is_forensic_follow_up(cls, question):
        normalized = cls.normalize(question)

        return normalized in cls.FORENSIC_FOLLOW_UPS

    @classmethod
    def classify(cls, question, history=None):
        """
        Return GENERAL or FORENSIC.

        Explicit evidence references and forensic intent
        take priority.

        Context-dependent follow-ups retain forensic mode.
        Everything else is treated as general conversation.
        """

        if cls.contains_evidence_reference(question):
            return cls.FORENSIC

        if cls.contains_forensic_intent(question):
            return cls.FORENSIC

        if (
            cls.is_forensic_follow_up(question)
            and cls.has_forensic_context(history)
        ):
            return cls.FORENSIC

        return cls.GENERAL
