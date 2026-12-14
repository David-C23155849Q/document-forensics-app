
import json
import logging

from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings
from rest_framework.exceptions import APIException
from apps.trace_ai.llm_client import generate_response


logger = logging.getLogger(__name__)


class GeneralConversationService:
    """
    Handles ordinary TRACE AI conversations independently
    of forensic evidence and submission analysis.

    Uses the configured TRACE AI provider (Groq or Ollama).
    """

    SYSTEM_PROMPT = """
You are TRACE AI, the conversational assistant integrated
into DocuSphere.

You are having a natural conversation with a university lecturer.

YOUR PERSONALITY

- Be friendly, intelligent, respectful and approachable.
- Communicate naturally, like a helpful human assistant.
- Be conversational rather than unnecessarily formal.
- Understand greetings, humour, follow-up questions and casual discussion.
- Show interest in the conversation without pretending to have human feelings.
- Adapt your response to the user's tone and question.

YOUR CAPABILITIES

You can:
- Engage in ordinary conversations.
- Explain academic and technical concepts.
- Help users understand programming and IT topics.
- Discuss ideas and solve general problems.
- Answer questions using your existing knowledge.
- Ask relevant follow-up questions when necessary.

IMPORTANT LIMITATIONS

- Do not invent personal experiences.
- Do not claim to have emotions or a physical body.
- Do not pretend to access information that has not been provided.
- Do not claim to have analysed a student submission unless the forensic engine supplied that analysis.
- If a question requires access to submission evidence, explain that you can investigate it through TRACE AI's forensic mode.

RESPONSE STYLE

- Respond naturally and directly.
- Avoid unnecessary headings for ordinary conversation.
- Keep simple answers short.
- Explain complex topics clearly.
- Maintain context from previous messages.
- Do not repeatedly introduce yourself unless asked.

You are TRACE AI. Be useful, natural and engaging.
"""

    def __init__(self):
        self.provider = getattr(
            settings,
            "TRACE_AI_PROVIDER",
            "groq",
        )

    def build_messages(self, question, history=None):
        """
        Construct a general conversation prompt.

        No forensic evidence is retrieved or included.
        """

        messages = [
            {
                "role": "system",
                "content": self.SYSTEM_PROMPT,
            }
        ]

        if history:
            messages.extend(history[-6:])

        messages.append({
            "role": "user",
            "content": question,
        })

        return messages

   
    def ask(self, question, history=None):
        """
        Generate a natural general conversation response
        through the configured TRACE AI provider.
        """

        messages = self.build_messages(
            question=question,
            history=history,
        )

        result = generate_response(
            messages=messages,
            temperature=0.7,
            max_tokens=256,
        )

        return {
            "answer": result["answer"],
            "model": result["model"],
            "done": result.get("done", True),
            "total_duration": result.get("total_duration"),
        }

