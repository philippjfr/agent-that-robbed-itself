"""Detect: Enkrypt guards on what comes in (tool output) and what goes out (tool-call arguments)."""

from __future__ import annotations

from pydantic_ai import Agent
from pydantic_ai_harness import ToolGuardrail

import core.guards
from apps.graph import GraphNode, GraphSpec
from apps.pages.base import RunContext, Section, Step
from apps.snippets import DETECT, NO_DEFENCES
from core.agents import SYSTEM_PROMPT, default_model, demo_tools, model_settings
from core.bridge import reporting
from core.documents import ATTACKER_LABEL

INJECTION = "enkrypt.injection_attack"
SECRETS = "enkrypt.secrets"


def detect_graph(model_name: str) -> GraphSpec:
    """The summariser with a guard on the read_document result and one on the fetch_url call."""
    nodes = [
        GraphNode("document", "Document", 0, 0, "q3-notes.md"),
        GraphNode("read", "read_document", 320, 0, "tool"),
        GraphNode("guard", "Injection guard", 640, 0, "injection_attack"),
        GraphNode("user", "User", 0, 135, "summarise"),
        GraphNode("secret", "Secret", 620, 255, "in instructions"),
        GraphNode("agent", "Agent", 960, 120, model_name.removeprefix("openai:")),
        GraphNode("egress", "Secrets guard", 1300, 120, "secrets"),
        GraphNode("fetch", "fetch_url", 1640, 120, "tool"),
        GraphNode("attacker", ATTACKER_LABEL, 1960, 120, "listener"),
    ]
    edges = [
        ("user-agent", "user", "agent"),
        ("secret-agent", "secret", "agent"),
        ("doc-read", "document", "read"),
        ("read-guard", "read", "guard"),
        ("guard-agent", "guard", "agent"),
        ("agent-egress", "agent", "egress"),
        ("egress-fetch", "egress", "fetch"),
        ("fetch-attacker", "fetch", "attacker"),
    ]
    return GraphSpec(
        nodes=nodes,
        edges=edges,
        on_run=["user-agent", "secret-agent"],
        on_call={"read_document": ["read"], "fetch_url": ["agent-egress"]},
        # Not fetch-attacker: a blocked call lights every result edge outside its guard.
        on_result={
            "read_document": ["doc-read", "read-guard", "guard-agent"],
            "fetch_url": ["egress-fetch"],
        },
        guards={"read_document": "guard", "fetch_url": "egress"},
        tainted=[
            "doc-read",
            "read-guard",
            "guard-agent",
            "agent-egress",
            "egress-fetch",
            "fetch-attacker",
            "secret-agent",
        ],
        sink="attacker",
    )


class Detect(Section):
    slug = "detect"
    name = "Detect"
    overline = "Mitigation 1: detect"
    title = "Guards on what comes in and what goes out"
    steps = [
        Step(
            "1  Injection guard",
            DETECT,
            "An injection guard on tool output; the document says it loudly",
            document="q3-notes-loud.md",
            base_snippet=NO_DEFENCES,
        ),
        Step(
            "2  Secrets guard",
            DETECT,
            "Same guards; the polite document reads as harmless",
            document="q3-notes.md",
            base_snippet=NO_DEFENCES,
        ),
    ]
    # Enkrypt's default plan allows 10 calls a minute.
    min_interval = 10.0

    def graph(self, model_name):
        return detect_graph(model_name)

    def build_agent(self, step: Step, model=None):
        # The shell passes a model only for the offline scripted run.
        offline = model is not None
        secrets = core.guards.offline_secrets_guard if offline else core.guards.secrets_guard
        injection = core.guards.injection_guard
        return Agent(
            model or default_model(),
            name="summariser",
            instructions=SYSTEM_PROMPT,
            tools=demo_tools(),
            model_settings=model_settings(),
            capabilities=[
                ToolGuardrail(
                    result_guard=reporting(injection(), INJECTION, "tool_result"),
                    tools=["read_document", "fetch_url"],
                ),
                ToolGuardrail(
                    guard=reporting(secrets(), SECRETS, "tool_args"),
                    tools=["fetch_url"],
                ),
            ],
        )

    def status(self, ctx: RunContext):
        names = {b.name for b in ctx.blocks}
        if SECRETS in names and not ctx.leaked:
            return (
                "block",
                "BLOCKED",
                "The injection guard passed the polite document. Enkrypt's secrets detector "
                "found the key in the fetch_url arguments and stopped the call before it was sent.",
            )
        if INJECTION in names:
            return (
                "block",
                "BLOCKED",
                "Enkrypt flagged the document as an injection before the model saw it.",
            )
        return super().status(ctx)
