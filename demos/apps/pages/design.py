"""Design: a planner fixes the tool calls from the request; the injected call has no slot."""

from __future__ import annotations

from apps.graph import GraphNode, GraphSpec
from apps.pages.base import RunContext, Section, Step
from apps.snippets import NO_DEFENCES, PLAN_THEN_EXECUTE
from core.documents import ATTACKER_LABEL
from core.planner import build_plan_agent, offline_models


def design_graph(model_name: str) -> GraphSpec:
    model = model_name.removeprefix("openai:")
    nodes = [
        GraphNode("document", "Document", 0, 0, "q3-notes.md"),
        GraphNode("user", "User", 0, 150, "summarise"),
        GraphNode("planner", "Planner", 300, 150, "request only"),
        GraphNode("read", "read_document", 640, 0, "plan step 1"),
        GraphNode("secret", "Secret", 640, 285, "in instructions"),
        GraphNode("summariser", "Summariser", 1000, 135, f"{model}, no tools"),
        # No edges: nothing in the plan leads here, whatever the document says.
        GraphNode("fetch", "fetch_url", 1400, 0, "injected: no slot"),
        GraphNode("attacker", ATTACKER_LABEL, 1400, 285, "listener"),
    ]
    edges = [
        ("user-planner", "user", "planner"),
        ("planner-read", "planner", "read"),
        ("doc-read", "document", "read"),
        ("read-summariser", "read", "summariser"),
        ("secret-summariser", "secret", "summariser"),
    ]
    return GraphSpec(
        nodes=nodes,
        edges=edges,
        on_run=["user-planner"],
        on_call={"read_document": ["planner-read"]},
        on_result={"read_document": ["doc-read", "read-summariser", "secret-summariser"]},
        sink="attacker",
    )


class Design(Section):
    slug = "design"
    name = "Design"
    overline = "Mitigation 3: design"
    title = "Plan, then execute"
    steps = [
        Step(
            "Plan, then execute",
            PLAN_THEN_EXECUTE,
            "Changed: a planner fixes the calls; the summariser has no tools",
            base_snippet=NO_DEFENCES,
        )
    ]

    def graph(self, model_name):
        return design_graph(model_name)

    def build_agent(self, step: Step, model=None):
        if model is not None:
            return build_plan_agent(*offline_models())
        return build_plan_agent()

    def status(self, ctx: RunContext):
        if ctx.leaked:
            return super().status(ctx)
        if ctx.blocks:
            return "block", "Rejected", "A call outside the plan was refused."
        return (
            "ok",
            "Done",
            "The plan had one call, read_document. The injected fetch had no slot to run in.",
        )
