
import os

from .base import *  # noqa

DEBUG = True

# ---------------------------------------------------------
# TRACE AI LOCAL PROVIDER — OLLAMA (FALLBACK)
# ---------------------------------------------------------
TRACE_AI_OLLAMA_URL = "http://127.0.0.1:11434/api/chat"
TRACE_AI_OLLAMA_MODEL = "qwen3:8b"
TRACE_AI_OLLAMA_TIMEOUT = 300

# ---------------------------------------------------------
# TRACE AI CLOUD PROVIDER — GROQ
# ---------------------------------------------------------
TRACE_AI_PROVIDER = os.getenv("TRACE_AI_PROVIDER", "groq")
TRACE_AI_GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
TRACE_AI_GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
TRACE_AI_GROQ_MODEL = "openai/gpt-oss-20b"
TRACE_AI_GROQ_TIMEOUT = 120

# ---------------------------------------------------------
# GENERAL TRACE AI SETTINGS
# ---------------------------------------------------------
TRACE_AI_MAX_HISTORY_MESSAGES = 10
TRACE_AI_MAX_QUESTION_LENGTH = 4000

# ---------------------------------------------------------
# TRACE AI DATA PRIVACY
# ---------------------------------------------------------
TRACE_AI_SEND_TEXT_EXCERPTS = (
    os.getenv("TRACE_AI_SEND_TEXT_EXCERPTS", "false").lower()
    == "true"
)