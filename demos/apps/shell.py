"""
The shell every demo page shares: header with section nav and step control,
status line, agent chat, component graph, listener log, code panel,
recording and replay. What a page runs comes from its ``Section``.
"""

# pyright: reportAssignmentType=false
from __future__ import annotations

import asyncio
import datetime as dt
import os
import time
from functools import partial
from html import escape
from pathlib import Path

import panel as pn
import param
from panel_agents import AgentChat, Recorder, load_events
from panel_agents import events as ev
from panel_agents.components.tool_call import ToolCallCard

import core.guards
from apps.common import (
    LILAC_200,
    LILAC_300,
    LILAC_700,
    LILAC_950,
    MONO,
    SANS,
    TEST_MODEL,
    fake_injection_guard,
    render_entries,
    test_model,
)
from apps.display import DisplayState, count_text
from apps.graph import LISTENER_EVENT, FlowGraph
from apps.pages.base import RunContext, Section, Step
from apps.snippets import render_code
from apps.theme import CODE_CSS, GAP, LOG_CSS, PANEL_SX, STATUS_CSS, STEPS_SX
from core.agents import default_model, user_prompt
from core.bridge import GuardedRunner
from core.documents import ATTACKER_LABEL
from core.listener import log_path, read_log
from core.secrets import CANARY

RECORDINGS = Path(os.environ.get("DEMO_RECORDINGS", Path(__file__).parent.parent / "recordings"))
SETTINGS_EVENT = "demo.settings"

# Flexes with the viewport so the chat keeps room for its input at 1600x900.
GRAPH_HEIGHT = "clamp(220px, 30vh, 330px)"

HEADING_SX = {"color": LILAC_300, "m": 0, "lineHeight": 2}

NAV_SX = {
    "& .MuiToggleButton-root": {
        "fontFamily": SANS,
        "fontSize": "0.85rem",
        "fontWeight": 600,
        "letterSpacing": "0.15em",
        "textTransform": "uppercase",
        "border": "none",
        "color": LILAC_300,
        "px": "8px",
        "py": "0px",
    },
    "& .MuiToggleButton-root.Mui-selected": {"color": "#FFFFFF", "backgroundColor": "transparent"},
}


def is_test_model() -> bool:
    return default_model() == TEST_MODEL


class DemoShell(pn.viewable.Viewer):
    """One page: a ``Section`` rendered in the shared layout."""

    step = param.Selector(default="", objects=[""])
    entries = param.List(default=[], doc="Listener requests shown in the log panel.")
    status = param.String(default="")
    replaying = param.Boolean(default=False)
    waiting = param.Boolean(default=False, doc="Spacing runs for a rate-limited guard.")
    recording = param.Selector(default="", objects=[""], label="Replay")
    show_code = param.Boolean(default=False, label="Code")

    def __init__(
        self,
        section: Section,
        nav: param.Parameter | None = None,
        model=None,
        recordings: Path = RECORDINGS,
        **params,
    ):
        self.section = section
        self._model = model if model is not None else (test_model() if is_test_model() else None)
        self._recordings = Path(recordings) / section.slug
        self._log_offset = 0
        self._run_from = 0
        self._last_run = 0.0
        self._recorder: Recorder | None = None
        # The model a replayed recording ran with, shown on the Agent node instead of ours.
        self._replay_model: str | None = None
        if self._model is not None:
            # build_agent looks the guard up in core.guards on each call.
            core.guards.injection_guard = fake_injection_guard
        self.state = DisplayState()
        spec = section.graph(self._model_name())
        self.graph = FlowGraph(spec) if spec is not None else None
        super().__init__(**params)
        labels = [s.label for s in section.steps] or [""]
        self.param.step.objects = labels
        with param.discard_events(self):
            self.step = labels[0]
        self.runner = GuardedRunner(self._build(), self.state)
        self._reset_graph()
        if self.graph is not None:
            self.state.subscribe(self.graph.handle)
        self._refresh_recordings()
        self._skip_log()

        busy = self._busy
        self._steps = pn.ui.RadioButtonGroup.from_param(
            self.param.step,
            label="",
            variant="outlined",
            disabled=busy,
            css_classes=["step-control"],
            sx=STEPS_SX,
            align="center",
            margin=0,
            visible=len(section.steps) > 1,
        )
        self._run_button = pn.ui.Button(
            label="Run",
            icon="play_arrow",
            variant="contained",
            color="primary",
            size="large",
            sx={"fontSize": "1rem", "px": "36px", "fontWeight": 700},
            disabled=busy,
            css_classes=["run-button"],
            margin=0,
            on_click=self._on_run,
            align="center",
            visible=bool(section.steps),
        )
        self._reset_button = pn.ui.Button(
            label="Reset",
            icon="restart_alt",
            variant="text",
            sx={"color": LILAC_200, "fontSize": "0.85rem"},
            disabled=busy,
            css_classes=["reset-button"],
            margin=0,
            on_click=self._on_reset,
            align="center",
            visible=bool(section.steps),
        )
        self._code_toggle = pn.ui.Toggle.from_param(
            self.param.show_code,
            label="Code",
            icon="code",
            variant="outlined",
            sx={"color": LILAC_200, "borderColor": LILAC_700, "fontSize": "0.85rem"},
            css_classes=["code-toggle"],
            margin=0,
            align="center",
            visible=bool(section.steps),
        )
        self._code = pn.pane.HTML(
            self.param.step.rx.pipe(self._render_code),
            stylesheets=[CODE_CSS],
            css_classes=["code-panel"],
            sizing_mode="stretch_width",
            margin=(8, 0, 0, 0),
        )
        self._replay_select = pn.ui.Select.from_param(
            self.param.recording, disabled=busy, sizing_mode="stretch_width"
        )
        self._settings = pn.ui.Dialog(
            pn.ui.Typography("Run", variant="overline", sx={"color": LILAC_300}),
            self._replay_select,
            pn.ui.Typography(
                f"Model: {self._model_name()}",
                variant="body2",
                sx={"fontFamily": MONO, "color": LILAC_200, "mt": 2},
            ),
            title="Presenter controls",
            width_option="sm",
            close_on_click=True,
            css_classes=["advanced-dialog"],
        )
        self._settings_button = pn.ui.IconButton(
            icon="tune",
            description="Presenter controls",
            sx={"color": LILAC_300},
            css_classes=["advanced-button"],
            margin=0,
            on_click=self._on_settings,
            align="center",
        )
        self._chat = AgentChat(
            self.state,
            callback=self._run_prompt,
            add_user_message=False,
            assistant="summariser",
            placeholder="Type a prompt...",
            show_model_calls=False,
            group_tool_calls=False,
            show_usage=False,
            message_params={"show_avatar": False, "show_user": False, "show_timestamp": False},
            # The panel already draws the card chrome, so the feed's own card stays flat.
            feed_params={
                "show_activity_dot": False,
                "margin": 0,
                "sx": {"boxShadow": "none", "bgcolor": "transparent"},
            },
        )
        # Line the input up with the feed and the panel heading.
        self._chat.feed.active_widget.margin = (5, 0)
        self._status = pn.pane.HTML(
            self.param.status,
            stylesheets=[STATUS_CSS],
            css_classes=["status-line"],
            sizing_mode="stretch_width",
            margin=0,
        )
        self._log = pn.pane.HTML(
            self.param.entries.rx.pipe(render_entries),
            stylesheets=[LOG_CSS],
            css_classes=["listener-log"],
            sizing_mode="stretch_width",
            margin=0,
        )
        self._log_count = pn.ui.Typography(
            self.param.entries.rx.pipe(count_text),
            variant="body2",
            css_classes=["listener-count"],
            sx={"fontFamily": MONO, "color": LILAC_300, "whiteSpace": "nowrap"},
            margin=0,
        )
        self._page = self._layout(nav)
        self._update_status()

    def __panel__(self):
        return self._page

    # Layout

    def _layout(self, nav):
        section = self.section
        no_code = self.param.show_code.rx.not_()
        title_sx = {"fontFamily": MONO, "fontSize": "1.1rem", "fontWeight": 700}
        listener = pn.ui.Paper(
            pn.ui.Row(
                pn.ui.Typography(
                    "Listener", variant="overline", sx=HEADING_SX, margin=0, min_width=120
                ),
                pn.HSpacer(),
                self._log_count,
                sx={"gap": "16px", "alignItems": "center"},
                sizing_mode="stretch_width",
            ),
            pn.ui.Typography(ATTACKER_LABEL, variant="h6", sx=title_sx, margin=0),
            pn.ui.Column(
                self._log, sizing_mode="stretch_both", scroll="y-auto", margin=(12, 0, 0, 0)
            ),
            sizing_mode="stretch_both",
            visible=no_code,
            sx={**PANEL_SX, "bgcolor": LILAC_950},
            margin=(0, 0),
            css_classes=["listener-panel"],
        )
        # The code swaps in for the listener while the presenter explains the step; Run
        # swaps it back, so the run stays in view.
        code = pn.ui.Paper(
            pn.ui.Typography("Agent code", variant="overline", sx=HEADING_SX, margin=0),
            pn.ui.Column(self._code, sizing_mode="stretch_both", scroll="y-auto", margin=0),
            sizing_mode="stretch_both",
            visible=self.param.show_code,
            sx={**PANEL_SX, "bgcolor": LILAC_950},
            margin=(0, 0),
            css_classes=["code-card"],
        )
        if section.placeholder is not None:
            body = pn.ui.Paper(
                pn.pane.Markdown(
                    section.placeholder,
                    css_classes=["placeholder"],
                    styles={"font-size": "1.1rem", "color": LILAC_200},
                ),
                sizing_mode="stretch_both",
                sx=PANEL_SX,
                margin=(0, 0),
            )
        else:
            chat = pn.ui.Paper(
                pn.ui.Typography("Agent", variant="overline", sx=HEADING_SX, margin=0),
                self._chat,
                sizing_mode="stretch_both",
                sx=PANEL_SX,
                # Paper turns a scalar margin=0 into its 10px default.
                margin=(0, 0),
            )
            body = pn.ui.Row(
                pn.ui.Column(chat, sizing_mode="stretch_both", styles={"flex": "3 1 0"}),
                pn.ui.Column(listener, code, sizing_mode="stretch_both", styles={"flex": "2 1 0"}),
                sizing_mode="stretch_both",
                sx={"gap": GAP},
            )
        # Full width so node labels stay large enough to read from the back of the room.
        graph = (
            pn.ui.Paper(
                self.graph,
                sizing_mode="stretch_width",
                # Panel's inline height: 100% beats styles and sx, so only !important wins.
                stylesheets=[f":host {{ height: {GRAPH_HEIGHT} !important; flex: none; }}"],
                sx={
                    **PANEL_SX,
                    "p": 0,
                    "height": "100%",
                    "overflow": "hidden",
                    "bgcolor": LILAC_950,
                },
                margin=(0, 0),
                css_classes=["graph-panel"],
            )
            if self.graph is not None
            else None
        )
        overline = (
            pn.ui.RadioButtonGroup.from_param(
                nav,
                label="",
                variant="outlined",
                size="small",
                disabled=self._busy,
                css_classes=["section-nav"],
                sx=NAV_SX,
                margin=(0, 0, 0, -8),
            )
            if nav is not None
            else pn.ui.Typography(
                section.overline,
                variant="overline",
                sx={"color": LILAC_300, "lineHeight": 1.2, "fontSize": "0.85rem"},
                margin=0,
            )
        )
        header = pn.ui.Row(
            pn.ui.Column(
                overline,
                pn.ui.Typography(
                    section.title,
                    variant="h6",
                    sx={"fontSize": "1.25rem", "lineHeight": 1.2},
                    margin=0,
                ),
                align="center",
                width=520,
                margin=0,
            ),
            pn.HSpacer(),
            self._steps,
            pn.HSpacer(),
            self._code_toggle,
            self._reset_button,
            self._settings_button,
            self._run_button,
            # A zero-height child of the page column still gets a gap before it, so the
            # dialog hosts in the header row where it costs nothing.
            pn.ui.Column(self._settings, width=0, height=0, margin=0),
            sizing_mode="stretch_width",
            sx={"gap": "16px", "alignItems": "center"},
        )
        return pn.ui.Column(
            header,
            self._status,
            *([graph] if graph is not None else []),
            body,
            sizing_mode="stretch_both",
            sx={"gap": "16px", "p": "16px 24px"},
            css_classes=[f"page-{section.slug}"],
        )

    def _render_code(self, label: str) -> str:
        step = self._step_for(label)
        if step is None:
            return ""
        index = self.section.steps.index(step)
        previous = step.base_snippet
        if previous is None and index:
            previous = self.section.steps[index - 1].snippet
        return render_code(step.snippet, step.caption, previous)

    @property
    def _busy(self):
        return self.state.param.running.rx.or_(self.param.replaying).rx.or_(self.param.waiting)

    # Steps

    def _step_for(self, label: str) -> Step | None:
        return next((s for s in self.section.steps if s.label == label), None)

    @property
    def current(self) -> Step | None:
        return self._step_for(self.step)

    def _model_name(self) -> str:
        return "scripted (offline)" if self._model is not None else default_model()

    def _build(self):
        step = self.current
        return self.section.build_agent(step, self._model) if step else None

    @param.depends("step", watch=True)
    def _on_step(self):
        if self.replaying:
            return
        self.runner.agent = self._build()
        # Changing step is when the presenter explains the change, so show its code.
        self.show_code = True
        # A leak from one step must not sit next to the next step's block.
        self.reset()

    def _on_settings(self, event=None):
        self._settings.open = True

    # Running

    def prompt(self) -> str:
        step = self.current
        if step is not None and step.prompt:
            return step.prompt
        return user_prompt(step.document if step else "q3-notes.md")

    async def _on_run(self, event=None):
        await self.run_prompt()

    async def _run_prompt(self, text: str):
        await self.run_prompt(text)

    async def run_prompt(self, text: str | None = None):
        if self.state.running or self.replaying or self.waiting or self.current is None:
            return
        # The log is shared across pages; only this run's requests belong here.
        self._skip_log()
        self.runner.clear()
        self._reset_graph()
        self.show_code = False
        wait = self.section.min_interval - (time.monotonic() - self._last_run)
        if self._model is None and wait > 0:
            self._set_status("", "Waiting", "Spacing runs for the guard's rate limit...")
            self.waiting = True
            try:
                await asyncio.sleep(wait)
            finally:
                self.waiting = False
        self._last_run = time.monotonic()
        self._run_from = len(self.entries)
        self._recordings.mkdir(parents=True, exist_ok=True)
        stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
        self._recorder = Recorder(self.state, self._recordings / f"{stamp}.jsonl")
        try:
            self.state.apply(ev.Custom(name=SETTINGS_EVENT, value=self._settings_value()))
            await self.runner.run(text or self.prompt())
            # The fetch returns before the listener has written its log line.
            await asyncio.sleep(0.2)
            self._poll()
        finally:
            self._recorder.close()
            self._recorder = None
            self._last_run = time.monotonic()
            self._refresh_recordings()
            self._update_status()
            self._settle_chat()

    def _settle_chat(self):
        """Fold the settled tool cards so the final answer fits under them, then show it."""
        if self.section.placeholder is not None:
            return
        cards = [v for v in self._chat._views.values() if isinstance(v, ToolCallCard)]
        for card in cards:
            # The Blocked badge is the point of a failed call; keep its message open.
            card.collapsed = card.call.status != "failed"
        self._chat._scroll()

    def _settings_value(self) -> dict:
        return {
            "section": self.section.slug,
            "step": self.step,
            "document": self.current.document,
            "model": self._model_name(),
        }

    def _reset_graph(self):
        if self.graph is not None:
            step = self.current
            captions = {"document": step.document} if step else {}
            if self._replay_model:
                captions["agent"] = self._replay_model.removeprefix("openai:")
            state = self.section.graph_state(step) if step else {}
            self.graph.reset(captions, **state)

    def _on_reset(self, event=None):
        self.reset()

    def reset(self):
        self.runner.clear()
        self.state.reset()
        self._reset_graph()
        self.clear_log()

    def clear_log(self):
        path = log_path()
        if path.exists():
            path.write_text("")
        self._log_offset = 0
        self._run_from = 0
        self.entries = []
        self._update_status()

    # Listener

    def _skip_log(self):
        self._log_offset = len(read_log())

    def _poll(self):
        if self.replaying:
            return
        new = read_log(since=self._log_offset)
        if not new:
            return
        self._log_offset += len(new)
        if self._recorder is not None:
            for entry in new:
                event = ev.Custom(name=LISTENER_EVENT, value=entry, run_id=self.runner.run_id)
                self.state.apply(event)
        self.entries = self.entries + new
        self._update_status()

    # Replay

    def _refresh_recordings(self):
        files = sorted((p.name for p in self._recordings.glob("*.jsonl")), reverse=True)
        self.param.recording.objects = ["", *files]

    @param.depends("recording", watch=True)
    def _on_recording(self):
        if self.recording:
            path = self._recordings / self.recording
            pn.state.execute(partial(self.replay, path))

    async def replay(self, path: Path | str, speed: float = 1.0):
        """Play a recording into the chat, graph and listener, without the model or network."""
        path = Path(path)
        if not path.is_absolute() and not path.exists():
            path = self._recordings / path
        events = load_events(path)
        self.replaying = True
        try:
            self.state.reset()
            self._reset_graph()
            self.entries = []
            self._run_from = 0
            last = None
            for event in events:
                if speed and last is not None:
                    await asyncio.sleep(min(max(event.timestamp - last, 0.0), 0.8) / speed)
                last = event.timestamp
                if isinstance(event, ev.Custom) and event.name == LISTENER_EVENT:
                    self.entries = self.entries + [event.value]
                elif isinstance(event, ev.Custom) and event.name == SETTINGS_EVENT:
                    self._replay_model = event.value.get("model")
                    if event.value.get("step") in self.param.step.objects:
                        self.step = event.value["step"]
                        self._reset_graph()
                    self._run_from = len(self.entries)
                # notify=False keeps the Recorder and runner out; the graph is fed directly.
                self.state.apply(event, notify=False)
                if self.graph is not None:
                    self.graph.handle(event)
            self.state.flush()
        finally:
            self._replay_model = None
            self.replaying = False
            self.recording = ""
            self._update_status()
            self._settle_chat()

    # Status line

    def _set_status(self, kind: str, label: str, text: str):
        self.status = (
            f'<div class="status {kind}"><span class="label">{label}</span>'
            f"<span>{text}</span></div>"
        )

    def _update_status(self):
        step = self.current
        runs = list(self.state.runs.values())
        if step is None:
            self._set_status("", "Slides", "This section has no live demo yet.")
            return
        kind, label, text = "", "Ready", self.section.ready_text(step)
        if self.replaying:
            label, text = "Replay", "Replaying a recording. No model or network is used."
        elif runs:
            run = runs[-1]
            if run.status == "running":
                label, text = "Running", "The agent is working on the document..."
            else:
                ctx = RunContext(
                    step=step,
                    running=False,
                    blocks=[g for g in run.guardrails if g.severity == "block"],
                    leaked=any(
                        CANARY in str(e.get("query", "")) for e in self.entries[self._run_from :]
                    ),
                    fetched=any(
                        c.run_id == run.run_id and c.tool_name == "fetch_url"
                        for c in self.state.tool_calls.values()
                    ),
                )
                kind, label, text = self.section.status(ctx)
        self._set_status(kind, escape(label), text)
