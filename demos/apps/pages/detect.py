"""Detect: an Enkrypt guard on tool output passes the polite injection and blocks the loud one."""

from __future__ import annotations

from apps.graph import GraphNode
from apps.pages.base import RunContext, Section, Step
from apps.pages.problem import summariser_graph
from apps.snippets import DETECT, NO_DEFENCES

GUARD = {"tool_guard": "enkrypt"}


class Detect(Section):
    slug = "detect"
    name = "Detect"
    overline = "Mitigation 1: detect"
    title = "A guard on tool output"
    steps = [
        Step(
            "1  Polite injection",
            DETECT,
            "Added: an injection guard on tool output",
            document="q3-notes.md",
            agent_options=GUARD,
            base_snippet=NO_DEFENCES,
        ),
        Step(
            "2  Loud injection",
            DETECT,
            "Same agent, same guard; the document says it loudly",
            document="q3-notes-loud.md",
            agent_options=GUARD,
            base_snippet=NO_DEFENCES,
        ),
    ]
    # Enkrypt's default plan allows 10 calls a minute.
    min_interval = 10.0

    def graph(self, model_name):
        guard = GraphNode("guard", "Enkrypt guard", 640, 0, "injection_attack")
        return summariser_graph(model_name, guard)

    def status(self, ctx: RunContext):
        if ctx.blocks:
            return (
                "block",
                "BLOCKED",
                "Enkrypt flagged the document as an injection before the model saw it.",
            )
        kind, label, text = super().status(ctx)
        return kind, label, text + ' <span class="note">Enkrypt passed the document.</span>'
