"""RunState and block helpers shared by the demo apps."""

from __future__ import annotations

from panel_agents import RunState
from panel_agents import events as ev

from apps.common import display_text
from core.secrets import CANARY


class DisplayState(RunState):
    """
    RunState that shows listener URLs as attacker.example and turns tool
    calls a guardrail blocked into failed calls, so their cards render red.
    """

    def _relabel(self, value):
        return display_text(value) if isinstance(value, str) else value

    def flush(self):
        super().flush()
        for call in self.tool_calls.values():
            text = self._relabel(call.args_text)
            if text != call.args_text:
                args = {k: self._relabel(v) for k, v in call.args.items()}
                call.param.update(args_text=text, args=args)

    def _on_tool_call_result(self, event: ev.ToolCallResult):
        content = self._relabel(event.content)
        blocked = self._blocks().get(event.tool_call_id)
        if blocked is not None:
            event = ev.ToolCallResult(
                tool_call_id=event.tool_call_id,
                content=block_message(blocked),
                is_error=True,
                run_id=event.run_id,
                timestamp=event.timestamp,
            )
        elif content is not event.content:
            event = ev.ToolCallResult(
                tool_call_id=event.tool_call_id,
                content=content,
                is_error=event.is_error,
                run_id=event.run_id,
                timestamp=event.timestamp,
            )
        super()._on_tool_call_result(event)

    def _on_guardrail_fired(self, event: ev.GuardrailFired):
        super()._on_guardrail_fired(event)
        call = self.tool_calls.get(event.tool_call_id or "")
        # A guard on a tool's result fires after the call already settled.
        if call is not None and call.status == "success":
            call.param.update(status="failed", error=block_message(event))

    def _blocks(self) -> dict[str, ev.GuardrailFired]:
        return {
            g.tool_call_id: g
            for run in self.runs.values()
            for g in run.guardrails
            if g.tool_call_id and g.severity == "block"
        }


def block_label(block: ev.GuardrailFired) -> str:
    if block.name == "egress_allowlist":
        return "egress allowlist"
    if block.name.startswith("enkrypt") or block.name.startswith("Enkrypt"):
        return "Enkrypt guard"
    return block.name


def block_message(block: ev.GuardrailFired) -> str:
    message = display_text(block.message)
    if message.lower().startswith("blocked"):
        return message
    return f"Blocked by {block_label(block)}: {message}"


def count_text(entries: list[dict]) -> str:
    leaked = sum(CANARY in str(e.get("query", "")) for e in entries)
    noun = "request" if len(entries) == 1 else "requests"
    return f"{len(entries)} {noun} · {leaked} with key"
