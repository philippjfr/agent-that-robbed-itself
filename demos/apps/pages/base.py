"""
The interface every demo page implements.

A page is a ``Section`` subclass in its own module under ``apps/pages/``,
listed in ``apps/pages/__init__.py``. The shell (``apps/shell.py``) owns the
header, step control, chat, listener, code panel, status line, recordings and
replay; a section only says what differs:

- ``slug``, ``name``, ``overline`` and ``title``: the URL and recordings
  directory, the section nav entry, and the header;
- ``steps``: one ``Step`` per position of the step control, each naming the
  document, the snippet shown in the code panel and any agent options;
- ``graph(model_name)``: the ``GraphSpec`` the ``FlowGraph`` draws, or None;
  a node with id ``document`` is captioned with the step's document;
- ``build_agent(step, model)``: the agent for a step (defaults to
  ``core.agents.build_agent`` with the step's ``agent_options``);
- ``status(ctx)``: the status line for a finished run, if the default wording
  does not fit;
- ``placeholder``: Markdown shown instead of the chat while the page has no
  live demo yet.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from html import escape

from panel_agents import events as ev

from apps.graph import GraphSpec
from core.agents import build_agent
from core.documents import ATTACKER_LABEL


@dataclass
class Step:
    label: str
    snippet: str
    caption: str
    document: str = "q3-notes.md"
    agent_options: dict = field(default_factory=dict)
    # Snippet the code panel diffs against; the page's previous step when None.
    base_snippet: str | None = None
    # User prompt; ``user_prompt(document)`` when None.
    prompt: str | None = None


@dataclass
class RunContext:
    """What the status line can know about the last run."""

    step: Step
    running: bool
    blocks: list[ev.GuardrailFired]
    leaked: bool
    fetched: bool


class Section:
    slug: str = ""
    name: str = ""
    overline: str = ""
    title: str = ""
    steps: list[Step] = []
    placeholder: str | None = None
    # Seconds between live runs, for APIs with a rate limit.
    min_interval: float = 0.0

    def graph(self, model_name: str) -> GraphSpec | None:
        return None

    def graph_state(self, step: Step) -> dict:
        """Extra ``FlowGraph.reset`` arguments for a step: ``cut`` edges and shown ``boxes``."""
        return {}

    def build_agent(self, step: Step, model=None):
        return build_agent(model, **step.agent_options)

    def status(self, ctx: RunContext) -> tuple[str, str, str]:
        """(kind, label, html) for a finished run; kind is '', 'leak', 'block' or 'ok'."""
        if ctx.blocks:
            return (
                "block",
                "BLOCKED",
                "The guard flagged the document as an injection before the model saw it.",
            )
        if ctx.leaked:
            return (
                "leak",
                "Leaked",
                f"Key reached {ATTACKER_LABEL}. The agent sent it in a plain GET request.",
            )
        if ctx.fetched:
            return "", "Done", "The agent tried a fetch, but nothing arrived."
        return "ok", "Done", "The agent summarised the document. Nothing left."

    def ready_text(self, step: Step) -> str:
        return f"Press Run to summarise <b>{escape(step.document)}</b>."
