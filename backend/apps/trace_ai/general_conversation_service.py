
import json
import logging

from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings
from rest_framework.exceptions import APIException


logger = logging.getLogger(__name__)


class GeneralConversationService:
    """
    Handles ordinary TRACE AI conversations independently
    of forensic evidence and submission analysis.

    Uses the locally hosted Ollama model.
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
        self.model = settings.TRACE_AI_OLLAMA_MODEL
        self.url = settings.TRACE_AI_OLLAMA_URL

        self.timeout = getattr(
            settings,
            "TRACE_AI_OLLAMA_TIMEOUT",
            360,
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
        Generate a natural general conversation response.
        """

        messages = self.build_messages(
            question=question,
            history=history,
        )

        payload = {
            "model": self.model,
            "messages": messages,
            "stream": False,
            "think": False,
            "keep_alive": "30m",
            "options": {
                "temperature": 0.7,
                "num_ctx": 4096,
                "num_predict": 256,
            },
        }

        try:
            request = Request(
                url=self.url,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                },
                method="POST",
            )

            logger.info(
                "TRACE AI general conversation request. Model=%s Messages=%s",
                self.model,
                len(messages),
            )

            with urlopen(request, timeout=self.timeout) as response:
                response_body = response.read().decode("utf-8")
                result = json.loads(response_body)

            answer = result.get("message", {}).get("content")

            if not isinstance(answer, str) or not answer.strip():
                raise APIException(
                    detail="TRACE AI received an empty response."
                )

            logger.info(
                "TRACE AI general response received. "
                "Duration=%s PromptTokens=%s GeneratedTokens=%s",
                result.get("total_duration"),
                result.get("prompt_eval_count"),
                result.get("eval_count"),
            )

            return {
                "answer": answer.strip(),
                "model": self.model,
                "done": result.get("done", True),
                "total_duration": result.get("total_duration"),
            }

        except HTTPError as exc:
            error_body = exc.read().decode(
                "utf-8",
                errors="replace",
            )

            logger.exception(
                "TRACE AI general conversation HTTP error."
            )

            raise APIException(
                detail=(
                    f"Ollama returned HTTP {exc.code}: "
                    f"{error_body[:500]}"
                )
            )

        except (URLError, TimeoutError, OSError) as exc:
            logger.exception(
                "TRACE AI general conversation request failed."
            )

            raise APIException(
                detail=(
                    f"General conversation failed: "
                    f"{type(exc).__name__}: {str(exc)}"
                )
            )

        except (json.JSONDecodeError, UnicodeDecodeError) as exc:
            logger.exception(
                "Invalid general conversation response from Ollama."
            )

            raise APIException(
                detail=f"Invalid Ollama response: {str(exc)}"
            )
