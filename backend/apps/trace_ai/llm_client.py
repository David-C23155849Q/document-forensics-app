
import json
import logging
import time

from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from django.conf import settings
from rest_framework.exceptions import APIException

logger = logging.getLogger(__name__)



def call_groq(messages, temperature, max_tokens, timeout):
    """Generate a response using the official Groq SDK."""

    from groq import (
        Groq,
        APIStatusError,
        APIConnectionError,
    )

    api_key = getattr(
        settings,
        "TRACE_AI_GROQ_API_KEY",
        "",
    )

    model = getattr(
        settings,
        "TRACE_AI_GROQ_MODEL",
        "openai/gpt-oss-20b",
    )

    if not api_key:
        raise APIException(
            detail="TRACE AI Groq API key is not configured."
        )

    try:
        client = Groq(
            api_key=api_key,
            timeout=timeout,
            max_retries=1,
        )

        logger.info(
            "TRACE AI Groq request. Model=%s Messages=%s",
            model,
            len(messages),
        )

        started = time.monotonic()

        response = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=temperature,
            max_completion_tokens=max_tokens,
            reasoning_effort="low",
        )

        duration_ms = int(
            (time.monotonic() - started) * 1000
        )

        answer = response.choices[0].message.content

        if not isinstance(answer, str) or not answer.strip():
            raise APIException(
                detail="TRACE AI received an empty response from Groq."
            )

        usage = response.usage

        logger.info(
            "TRACE AI Groq response received. "
            "Model=%s DurationMs=%s PromptTokens=%s CompletionTokens=%s",
            response.model,
            duration_ms,
            usage.prompt_tokens if usage else None,
            usage.completion_tokens if usage else None,
        )

        return {
            "answer": answer.strip(),
            "model": response.model or model,
            "done": True,
            "total_duration": duration_ms,
        }

    except APIException:
        raise

    except APIStatusError as exc:
        logger.error(
            "Groq API returned HTTP %s.",
            exc.status_code,
        )

        if exc.status_code == 401:
            detail = "Groq authentication failed. Check your API key."
        elif exc.status_code == 403:
            detail = "Groq denied this request. Check account and model permissions."
        elif exc.status_code == 429:
            detail = "Groq rate limit or usage limit reached."
        else:
            detail = f"Groq returned HTTP {exc.status_code}."

        raise APIException(detail=detail)

    except APIConnectionError as exc:
        logger.exception("TRACE AI could not connect to Groq.")

        raise APIException(
            detail=f"Groq connection failed: {type(exc).__name__}."
        )

    except Exception as exc:
        logger.exception("Unexpected TRACE AI Groq error.")

        raise APIException(
            detail=f"Groq request failed: {type(exc).__name__}."
        )


def call_ollama(messages, temperature, max_tokens, timeout):
    """Send a chat completion request to local Ollama."""

    url = settings.TRACE_AI_OLLAMA_URL
    model = settings.TRACE_AI_OLLAMA_MODEL

    payload = {
        "model": model,
        "messages": messages,
        "stream": False,
        "think": False,
        "keep_alive": "30m",
        "options": {
            "temperature": temperature,
            "num_ctx": 4096,
            "num_predict": max_tokens,
        },
    }

    request = Request(
        url=url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
        },
        method="POST",
    )

    started = time.monotonic()

    try:
        logger.info(
            "TRACE AI Ollama request. Model=%s Messages=%s",
            model,
            len(messages),
        )

        with urlopen(request, timeout=timeout) as response:
            result = json.loads(
                response.read().decode("utf-8")
            )

        answer = result.get("message", {}).get("content")

        if not isinstance(answer, str) or not answer.strip():
            raise APIException(
                detail="TRACE AI received an empty response from Ollama."
            )

        duration_ms = int(
            (time.monotonic() - started) * 1000
        )

        return {
            "answer": answer.strip(),
            "model": model,
            "done": result.get("done", True),
            "total_duration": result.get(
                "total_duration",
                duration_ms,
            ),
        }

    except HTTPError as exc:
        error_body = exc.read().decode(
            "utf-8",
            errors="replace",
        )

        logger.error(
            "Ollama HTTP error. Status=%s Response=%s",
            exc.code,
            error_body[:1000],
        )

        raise APIException(
            detail=f"Ollama returned HTTP {exc.code}."
        )

    except (URLError, TimeoutError, OSError) as exc:
        logger.exception(
            "TRACE AI Ollama connection failed."
        )

        raise APIException(
            detail=(
                "Could not connect to Ollama: "
                f"{type(exc).__name__}: {str(exc)}"
            )
        )

    except (json.JSONDecodeError, UnicodeDecodeError):
        logger.exception("Invalid response received from Ollama.")

        raise APIException(
            detail="Ollama returned an invalid response."
        )


def generate_response(messages, temperature=0.1, max_tokens=512):
    """
    Select the configured TRACE AI provider.

    Supported providers:
        groq
        ollama
    """

    provider = getattr(
        settings,
        "TRACE_AI_PROVIDER",
        "groq",
    ).lower()

    if provider == "groq":
        timeout = getattr(
            settings,
            "TRACE_AI_GROQ_TIMEOUT",
            120,
        )

        return call_groq(
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
            timeout=timeout,
        )

    if provider == "ollama":
        timeout = getattr(
            settings,
            "TRACE_AI_OLLAMA_TIMEOUT",
            300,
        )

        return call_ollama(
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
            timeout=timeout,
        )

    raise APIException(
        detail=f"Unsupported TRACE AI provider: {provider}"
    )
