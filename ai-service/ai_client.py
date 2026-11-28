"""
APO AI — Ollama Local LLM Client
Uses Ollama (llama3.2) running locally via OpenAI-compatible API.
No API keys, no token limits, no cloud dependency.
"""

import os
import time
import logging
from dataclasses import dataclass
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

# ── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S"
)
logger = logging.getLogger("apo.ai")

# ── Ollama config ─────────────────────────────────────────────────────────────
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434/v1")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")

# ── Client initialization ─────────────────────────────────────────────────────
_client = OpenAI(base_url=OLLAMA_BASE_URL, api_key="ollama")
logger.info(f"[ai] Mode: LOCAL (Ollama) | model={OLLAMA_MODEL} | url={OLLAMA_BASE_URL}")


# ── Result dataclass ──────────────────────────────────────────────────────────

@dataclass
class AIResult:
    response: object
    model_used: str
    response_time: float
    fallback_used: bool = False
    confidence_penalty: int = 0


# ── Core completion function ──────────────────────────────────────────────────

def ai_complete(
    messages: list,
    max_tokens: int = 700,
    temperature: float = 0.3,
    stream: bool = False,
    timeout: float = 300.0,
) -> AIResult:
    """Call Ollama local model."""
    start = time.time()
    logger.info(f"[ai] LOCAL | model={OLLAMA_MODEL} stream={stream}")
    result = _client.chat.completions.create(
        model=OLLAMA_MODEL,
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
        stream=stream,
        timeout=timeout,
        frequency_penalty=1.2,  # Reduce repetition
    )
    elapsed = time.time() - start
    logger.info(f"[ai] ✓ LOCAL success | time={elapsed:.2f}s")
    return AIResult(
        response=result,
        model_used=OLLAMA_MODEL,
        response_time=elapsed,
    )


# ── Streaming ─────────────────────────────────────────────────────────────────

def ai_stream(
    messages: list,
    max_tokens: int = 700,
    temperature: float = 0.3,
):
    """Yields text phrases for smooth streaming rendering."""
    result = ai_complete(
        messages=messages,
        max_tokens=max_tokens,
        temperature=temperature,
        stream=True,
    )

    buffer = ""
    phrase_endings = (".", "!", "?", ":", "\n", ", ", "; ")

    for chunk in result.response:
        token = chunk.choices[0].delta.content
        if token is None:
            continue
        buffer += token
        if any(buffer.endswith(p) for p in phrase_endings) and len(buffer) > 15:
            yield buffer
            buffer = ""

    if buffer.strip():
        yield buffer


# ── Convenience wrappers ──────────────────────────────────────────────────────

def complete_for_analysis(messages: list, max_tokens: int = 800) -> AIResult:
    """For barrier risk analysis — longer output, lower temperature."""
    return ai_complete(messages=messages, max_tokens=max_tokens, temperature=0.2, timeout=300.0)


def complete_for_chat(messages: list, max_tokens: int = 700) -> AIResult:
    """For chatbot responses — low temperature for accuracy."""
    return ai_complete(messages=messages, max_tokens=max_tokens, temperature=0.2, timeout=300.0)


def complete_for_extraction(messages: list) -> AIResult:
    """For structured data extraction — short output, zero temperature."""
    return ai_complete(messages=messages, max_tokens=120, temperature=0.0, timeout=60.0)


# ── Status ────────────────────────────────────────────────────────────────────

def get_client_status() -> dict:
    return {
        "mode": "local",
        "model": OLLAMA_MODEL,
        "url": OLLAMA_BASE_URL,
        "status": "running",
    }
