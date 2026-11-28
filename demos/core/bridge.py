"""
Route guardrail and egress blocks into panel-agents as ``GuardrailFired`` events.

The pydantic-ai adapter in panel-agents does not translate harness guardrail
verdicts, and guard callables run inside harness capabilities, which may not
emit application ``CustomEvent``s. So blocks are reported out of band: guards
and tools call ``report_block``, which hands a ``Block`` to the sink installed
for the current run in a context variable. ``GuardedRunner`` installs a sink
that applies each block to its ``RunState`` as it happens, and converts a run
that died on a raised guardrail exception into one more event.
"""

from __future__ import annotations

import contextvars
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from typing import Any, Literal

from panel_agents import events as ev
from panel_agents.adapters.pydantic_ai import AgentRunner
from pydantic_ai_harness.guardrails import (
    GuardrailResult,
    InputBlocked,
    OutputBlocked,
    ToolBlocked,
    ToolCallInfo,
)

Kind = Literal["egress", "input", "output", "tool_args", "tool_result"]


@dataclass(frozen=True)
class Block:
    kind: Kind
    name: str
    message: str
    tool_call_id: str | None = None


_sink: contextvars.ContextVar[Callable[[Block], Any] | None] = contextvars.ContextVar(
    "demo_block_sink", default=None
)


def report_block(block: Block) -> None:
    sink = _sink.get()
    if sink is not None:
        sink(block)


@contextmanager
def collect_blocks(sink: Callable[[Block], Any]) -> Iterator[None]:
    token = _sink.set(sink)
    try:
        yield
    finally:
        _sink.reset(token)


def to_event(block: Block, run_id: str | None = None) -> ev.GuardrailFired:
    return ev.GuardrailFired(
        name=block.name,
        message=block.message,
        severity="block",
        tool_call_id=block.tool_call_id,
        run_id=run_id,
    )


def block_from_exception(error: BaseException) -> Block | None:
    """A ``Block`` for a run that ended on a raised guardrail exception, else None."""
    name = type(error).__name__
    if isinstance(error, ToolBlocked):
        return Block("tool_args", name, error.reason or str(error))
    if isinstance(error, InputBlocked):
        return Block("input", name, str(error))
    if isinstance(error, OutputBlocked):
        return Block("output", name, str(error))
    return None


def reporting(guard: Callable, name: str, kind: Kind | None = None) -> Callable:
    """Wrap a harness guard so a ``block`` verdict is reported; raises surface via the runner."""

    async def wrapped(ctx, value):
        result = await guard(ctx, value)
        if isinstance(result, GuardrailResult) and result.action == "block":
            edge = kind or _edge(value)
            call_id = value.tool_call_id if isinstance(value, ToolCallInfo) else None
            report_block(Block(edge, name, result.message or "", call_id))
        return result

    return wrapped


def _edge(value: object) -> Kind:
    from pydantic_ai_harness.guardrails import ToolResultInfo

    if isinstance(value, ToolResultInfo):
        return "tool_result"
    if isinstance(value, ToolCallInfo):
        return "tool_args"
    return "input"


class GuardedRunner(AgentRunner):
    """``AgentRunner`` that shows guardrail and egress blocks in the run timeline."""

    async def run(self, prompt: str | None = None, **kwargs) -> Any:
        def sink(block: Block):
            self.state.apply(to_event(block, self.run_id))

        with collect_blocks(sink):
            output = await super().run(prompt, **kwargs)
        block = block_from_exception(self.error) if self.error is not None else None
        if block is not None:
            sink(block)
        return output
