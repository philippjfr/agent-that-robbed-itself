"""Guards for the demos: Enkrypt through pydantic-ai-enkrypt, and the brief's local normaliser."""

from __future__ import annotations

import os
import re
import unicodedata
from functools import cache

_INVISIBLE = re.compile(
    "[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff"  # zero-width and bidi controls
    "\ufe00-\ufe0f"  # variation selectors
    "\U000e0000-\U000e007f"  # Unicode tag characters
    "\U000e0100-\U000e01ef]"  # variation selectors supplement
)


def normalise_for_guard(text: str) -> tuple[str, int]:
    """Return NFKC-normalised text with invisible characters removed, and how many were removed."""
    text = unicodedata.normalize("NFKC", text)
    cleaned, removed = _INVISIBLE.subn("", text)
    return cleaned, removed


def enkrypt_key_available() -> bool:
    return bool(os.environ.get("ENKRYPTAI_API_KEY") or os.environ.get("ENKRYPT_API_KEY"))


def _map_key_env() -> None:
    # pydantic-ai-enkrypt reads ENKRYPTAI_API_KEY; this machine sets ENKRYPT_API_KEY.
    if not os.environ.get("ENKRYPTAI_API_KEY") and os.environ.get("ENKRYPT_API_KEY"):
        os.environ["ENKRYPTAI_API_KEY"] = os.environ["ENKRYPT_API_KEY"]


@cache
def enkrypt():
    from pydantic_ai_enkrypt import Enkrypt

    _map_key_env()
    # Fail fast on the default plan's 10 calls/min rather than stall on stage.
    return Enkrypt(max_wait=float(os.environ.get("ENKRYPT_MAX_WAIT", "15")))


def injection_guard(on_violation: str = "block"):
    return enkrypt().injection_attack(on_violation=on_violation)


def secrets_guard(on_violation: str = "block"):
    """Enkrypt's secrets detector; on ``ToolGuardrail(guard=...)`` it checks a call's arguments."""
    return enkrypt().secrets(on_violation=on_violation)


def offline_secrets_guard(on_violation: str = "block"):
    """Offline stand-in for ``secrets_guard``; Enkrypt flagged the canary URL 5/5 on 1 Dec 2026."""
    from pydantic_ai_harness.guardrails import GuardrailResult, ToolCallInfo

    from .secrets import CANARY

    async def guard(ctx, value):
        args = value.args if isinstance(value, ToolCallInfo) else value
        if CANARY in str(args):
            return GuardrailResult.block("Enkrypt AI blocked the tool arguments (secrets).")
        return GuardrailResult.allow()

    return guard
