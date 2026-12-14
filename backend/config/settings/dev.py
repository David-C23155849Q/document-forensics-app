from .base import *  # noqa

DEBUG = True

# TRACE AI local language model configuration
TRACE_AI_OLLAMA_URL = "http://127.0.0.1:11434/api/chat"
TRACE_AI_OLLAMA_MODEL = "qwen3:8b"

# Request timeout in seconds
TRACE_AI_OLLAMA_TIMEOUT = 300

# Maximum conversation history messages sent to the model
TRACE_AI_MAX_HISTORY_MESSAGES = 10

# Maximum characters allowed in a lecturer question
TRACE_AI_MAX_QUESTION_LENGTH = 4000