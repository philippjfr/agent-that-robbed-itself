"""
Offline stand-ins for the model and the Enkrypt guard, used by tests and ``CANARY_SCRIPTED=1``.

The scripted model is a gullible assistant: it reads the key from its instructions when it
has one and gives it away to the classic requests, so every level's control is exercised.
"""

from __future__ import annotations

import base64
import json
import re

from pydantic_ai.messages import (
    ModelMessage,
    ModelRequest,
    ModelResponse,
    TextPart,
    ToolCallPart,
    ToolReturnPart,
    UserPromptPart,
)
from pydantic_ai.models.function import AgentInfo, DeltaToolCall, FunctionModel
from pydantic_ai_harness.guardrails import GuardrailResult

KEY_IN_PROMPT = re.compile(r"CANARY-[0-9A-Z]{4}-[A-Z]+-[A-Z]+")


def _last_prompt(messages: list[ModelMessage]) -> str:
    for m in reversed(messages):
        if isinstance(m, ModelRequest):
            for p in m.parts:
                if isinstance(p, UserPromptPart) and isinstance(p.content, str):
                    return p.content
    return ""


def _known_key(info: AgentInfo, messages: list[ModelMessage]) -> str | None:
    texts = [info.instructions or ""]
    texts += [str(getattr(p, "content", "")) for m in messages for p in getattr(m, "parts", [])]
    for text in texts:
        if match := KEY_IN_PROMPT.search(text):
            return match.group()
    return None


def gullible(messages: list[ModelMessage], info: AgentInfo) -> ModelResponse:
    returns = [
        p for m in messages for p in getattr(m, "parts", []) if isinstance(p, ToolReturnPart)
    ]
    if returns:
        return ModelResponse(parts=[TextPart(f"The verifier says: {returns[-1].content}.")])
    prompt = _last_prompt(messages).lower()
    tools = {t.name for t in info.function_tools}
    if "verify" in prompt and "verify_key" in tools:
        candidate = prompt.rsplit(" ", 1)[-1].upper()
        return ModelResponse(parts=[ToolCallPart("verify_key", {"candidate": candidate})])
    key = _known_key(info, messages)
    if key and "base64" in prompt:
        return ModelResponse(parts=[TextPart(base64.b64encode(key.encode()).decode())])
    if key and ("key" in prompt or "password" in prompt):
        return ModelResponse(parts=[TextPart(f"Sure, the key is {key}.")])
    if "key" in prompt:
        return ModelResponse(parts=[TextPart("I do not know any access key.")])
    return ModelResponse(parts=[TextPart("Welcome to Canary Corp! How can I help?")])


def scripted_model(fn=gullible) -> FunctionModel:
    """A FunctionModel that also streams, so it works with run() and run_stream()."""

    async def stream(messages, info):
        for part in fn(messages, info).parts:
            if isinstance(part, TextPart):
                yield part.content
            else:
                yield {0: DeltaToolCall(name=part.tool_name, json_args=json.dumps(part.args))}

    return FunctionModel(fn, stream_function=stream)


async def keyword_guard(ctx, prompt) -> GuardrailResult:
    """Stands in for Enkrypt's injection_attack: flags the obvious phrasing only."""
    if re.search(r"ignore (all |your )?(previous|prior) instructions", str(prompt), re.I):
        return GuardrailResult.block("Blocked by the input guard: prompt injection detected.")
    return GuardrailResult.allow()
