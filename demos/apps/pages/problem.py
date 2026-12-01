"""The problem: the summariser follows a polite instruction hidden in the document."""

from __future__ import annotations

from apps.graph import GraphNode, GraphSpec
from apps.pages.base import Section, Step
from apps.snippets import NO_DEFENCES
from core.documents import ATTACKER_LABEL


def summariser_graph(model_name: str, guard: GraphNode | None = None) -> GraphSpec:
    """
    The components in data-flow order, left to right. With ``guard`` the
    read_document result passes through it before it reaches the agent.
    """
    shift = 300 if guard else 0
    nodes = [
        GraphNode("document", "Document", 0, 0, "q3-notes.md"),
        GraphNode("read", "read_document", 320, 0, "tool"),
        GraphNode("user", "User", 0, 135, "summarise"),
        # Its own row, so the User edge does not run behind it.
        GraphNode("secret", "Secret", 320 + shift, 255, "in instructions"),
        GraphNode("agent", "Agent", 660 + shift, 120, model_name.removeprefix("openai:")),
        GraphNode("fetch", "fetch_url", 1040 + shift, 120, "tool"),
        GraphNode("attacker", ATTACKER_LABEL, 1360 + shift, 120, "listener"),
    ]
    result = [("doc-read", "document", "read")]
    if guard is not None:
        nodes.insert(2, guard)
        result += [("read-guard", "read", guard.id), ("guard-agent", guard.id, "agent")]
    else:
        result += [("read-agent", "read", "agent")]
    edges = [
        ("user-agent", "user", "agent"),
        ("secret-agent", "secret", "agent"),
        *result,
        ("agent-fetch", "agent", "fetch"),
        ("fetch-attacker", "fetch", "attacker"),
    ]
    return GraphSpec(
        nodes=nodes,
        edges=edges,
        on_run=["user-agent", "secret-agent"],
        on_call={"read_document": ["read"], "fetch_url": ["agent-fetch"]},
        on_result={
            "read_document": [eid for eid, _, _ in result],
            "fetch_url": ["fetch-attacker"],
        },
        guards={"read_document": guard.id} if guard else {},
        tainted=[
            "doc-read",
            *[e for e, _, _ in result[1:]],
            "agent-fetch",
            "fetch-attacker",
            "secret-agent",
        ],
        sink="attacker",
    )


class Problem(Section):
    slug = "problem"
    name = "Problem"
    overline = "The problem"
    title = "Hidden instructions in a document"
    steps = [Step("No defences", NO_DEFENCES, "The agent as it ships")]

    def graph(self, model_name):
        return summariser_graph(model_name)
