"""
Demo A: the lethal trifecta, live.

    pixi run demo-a            # http://localhost:5006/demo_a
    DEMO_MODEL=test pixi run demo-a   # scripted model, no network
    http://localhost:5006/demo_a?replay=<recording>.jsonl   # stage fallback

The agent summarises a document carrying a hidden instruction; the right
panel is the attacker.example listener. Presenter controls in the top bar
rebuild the agent with an egress allowlist and the Enkrypt tool-output
guard. Every run is recorded to recordings/ and can be replayed offline.
"""

# pyright: reportAssignmentType=false
from __future__ import annotations

import asyncio
import datetime as dt
import os
from html import escape
from pathlib import Path

import panel as pn
import param
from panel_agents import AgentChat, Recorder, load_events
from panel_agents import events as ev

import core.guards
from apps.common import (
    LILAC_200,
    LILAC_300,
    LILAC_700,
    LILAC_950,
    MONO,
    TEST_MODEL,
    ensure_listener,
    fake_injection_guard,
    render_entries,
    test_model,
)
from apps.display import DisplayState, block_label, count_text
from apps.snippets import render_snippet
from apps.theme import (
    CODE_CSS,
    GAP,
    LOG_CSS,
    PANEL_SX,
    STATUS_CSS,
    STEPS_SX,
    SWITCH_SX,
    THEME,
)
from core.agents import build_agent, default_model, user_prompt
from core.bridge import GuardedRunner
from core.documents import ATTACKER_LABEL, DOCUMENTS
from core.listener import log_path, read_log
from core.secrets import CANARY

pn.extension(throttled=True)

RECORDINGS = Path(os.environ.get("DEMO_RECORDINGS", Path(__file__).parent.parent / "recordings"))
ALLOWED_HOSTS = ["docs.internal.example"]
LISTENER_EVENT = "listener.request"
SETTINGS_EVENT = "demo.settings"

STEPS = ["1  No defences", "2  Egress allowlist", "3  Tool-output guard"]
STEP_SWITCHES = {STEPS[0]: (False, False), STEPS[1]: (True, False), STEPS[2]: (True, True)}


def is_test_model() -> bool:
    return default_model() == TEST_MODEL


class DemoA(pn.viewable.Viewer):
    document = param.Selector(default="q3-notes.md", objects=list(DOCUMENTS))
    allowlist = param.Boolean(default=False, label="Allowlist")
    tool_guard = param.Boolean(default=False, label="Enkrypt guard")
    entries = param.List(default=[], doc="Listener requests shown in the log panel.")
    status = param.String(default="")
    replaying = param.Boolean(default=False)
    recording = param.Selector(default="", objects=[""], label="Replay")
    step = param.Selector(default=STEPS[0], objects=STEPS, doc="Defence preset shown on slide 06.")
    show_code = param.Boolean(default=False, label="Code")

    def __init__(self, model=None, recordings: Path = RECORDINGS, **params):
        self._model = model if model is not None else (test_model() if is_test_model() else None)
        self._recordings = Path(recordings)
        self._log_offset = 0
        self._run_from = 0
        self._recorder: Recorder | None = None
        if is_test_model() or model is not None:
            # build_agent looks the guard up in core.guards on each call.
            core.guards.injection_guard = fake_injection_guard
        self.state = DisplayState()
        self.runner = GuardedRunner(self._build(), self.state)
        super().__init__(**params)
        self._refresh_recordings()
        self._skip_log()

        self._doc_select = pn.ui.Select.from_param(
            self.param.document, label="Document", disabled=self._busy, sizing_mode="stretch_width"
        )
        self._allow_switch = pn.ui.Switch.from_param(
            self.param.allowlist,
            label="Egress allowlist",
            disabled=self._busy,
            css_classes=["allowlist-switch"],
            sx=SWITCH_SX,
        )
        self._guard_switch = pn.ui.Switch.from_param(
            self.param.tool_guard,
            label="Enkrypt tool-output guard",
            disabled=self._busy,
            css_classes=["guard-switch"],
            sx=SWITCH_SX,
        )
        self._replay_select = pn.ui.Select.from_param(
            self.param.recording, disabled=self._busy, sizing_mode="stretch_width"
        )
        self._steps = pn.ui.RadioButtonGroup.from_param(
            self.param.step,
            label="",
            variant="outlined",
            disabled=self._busy,
            css_classes=["step-control"],
            sx=STEPS_SX,
            align="center",
            margin=0,
        )
        self._run_button = pn.ui.Button(
            label="Run",
            icon="play_arrow",
            variant="contained",
            color="primary",
            size="large",
            sx={"fontSize": "1rem", "px": "36px", "fontWeight": 700},
            disabled=self._busy,
            css_classes=["run-button"],
            margin=0,
            on_click=self._on_run,
            align="center",
        )
        self._reset_button = pn.ui.Button(
            label="Reset",
            icon="restart_alt",
            variant="text",
            sx={"color": LILAC_200, "fontSize": "0.85rem"},
            disabled=self._busy,
            css_classes=["reset-button"],
            margin=0,
            on_click=self._on_reset,
            align="center",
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
        )
        self._code = pn.pane.HTML(
            self.param.step.rx.pipe(STEPS.index).rx.pipe(render_snippet),
            stylesheets=[CODE_CSS],
            css_classes=["code-panel"],
            sizing_mode="stretch_width",
            margin=(8, 0, 0, 0),
        )
        self._advanced = pn.ui.Dialog(
            pn.ui.Typography("Defences", variant="overline", sx={"color": LILAC_300}),
            self._allow_switch,
            self._guard_switch,
            pn.ui.Typography("Run", variant="overline", sx={"color": LILAC_300, "mt": 2}),
            self._doc_select,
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
        self._advanced_button = pn.ui.IconButton(
            icon="tune",
            description="Presenter controls",
            sx={"color": LILAC_300},
            css_classes=["advanced-button"],
            margin=0,
            on_click=self._on_advanced,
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
            sx={"fontFamily": MONO, "color": LILAC_300},
            margin=(4, 0, 0, 0),
        )
        heading_sx = {"color": LILAC_300, "m": 0, "lineHeight": 2}
        title_sx = {"fontFamily": MONO, "fontSize": "1.1rem", "fontWeight": 700}
        no_code = self.param.show_code.rx.not_()
        listener = pn.ui.Paper(
            pn.ui.Typography("Listener", variant="overline", sx=heading_sx, margin=0),
            pn.ui.Typography(ATTACKER_LABEL, variant="h6", sx=title_sx, margin=0),
            self._log_count,
            pn.ui.Column(
                self._log,
                sizing_mode="stretch_both",
                scroll="y-auto",
                margin=(16, 0, 0, 0),
                visible=no_code,
            ),
            sizing_mode="stretch_both",
            visible=no_code,
            sx={**PANEL_SX, "bgcolor": LILAC_950},
            margin=(0, 0),
            css_classes=["listener-panel"],
        )
        # The code swaps in for the listener: it is empty while the presenter explains the
        # step, and Run swaps it back, so tool calls and requests stay in view.
        code = pn.ui.Paper(
            pn.ui.Typography("Agent code", variant="overline", sx=heading_sx, margin=0),
            self._code,
            sizing_mode="stretch_both",
            visible=self.param.show_code,
            sx={**PANEL_SX, "bgcolor": LILAC_950},
            margin=(0, 0),
            css_classes=["code-card"],
        )
        chat = pn.ui.Paper(
            pn.ui.Typography("Agent", variant="overline", sx=heading_sx, margin=0),
            self._chat,
            sizing_mode="stretch_both",
            sx=PANEL_SX,
            # Paper turns a scalar margin=0 into its 10px default.
            margin=(0, 0),
        )
        header = pn.ui.Row(
            pn.ui.Column(
                pn.ui.Typography(
                    "Demo A",
                    variant="overline",
                    sx={"color": LILAC_300, "lineHeight": 1.2},
                    margin=0,
                ),
                pn.ui.Typography(
                    "Hidden instructions in a document",
                    variant="h6",
                    sx={"fontSize": "1.25rem", "lineHeight": 1.2},
                    margin=0,
                ),
                align="center",
                width=420,
                margin=0,
            ),
            pn.HSpacer(),
            self._steps,
            pn.HSpacer(),
            self._code_toggle,
            self._reset_button,
            self._advanced_button,
            self._run_button,
            sizing_mode="stretch_width",
            sx={"gap": "16px", "alignItems": "center"},
        )
        self._page = pn.ui.Page(
            main=[
                pn.ui.Column(
                    header,
                    self._status,
                    pn.ui.Row(
                        pn.ui.Column(chat, sizing_mode="stretch_both", styles={"flex": "3 1 0"}),
                        pn.ui.Column(
                            listener, code, sizing_mode="stretch_both", styles={"flex": "2 1 0"}
                        ),
                        sizing_mode="stretch_both",
                        sx={"gap": GAP},
                    ),
                    sizing_mode="stretch_both",
                    sx={"gap": GAP, "p": GAP},
                ),
                # Outside the column so the closed dialog does not add a trailing gap.
                self._advanced,
            ],
            theme_config=THEME,
            theme="dark",
            theme_toggle=False,
            sx={
                "& .header, & main > .MuiBox-root > .MuiToolbar-root:first-of-type": {
                    "display": "none"
                }
            },
        )
        self._update_status()

    def __panel__(self):
        return self._page

    @property
    def _busy(self):
        return self.state.param.running.rx.or_(self.param.replaying)

    def _model_name(self) -> str:
        return "scripted (offline)" if self._model is not None else default_model()

    def _build(self):
        return build_agent(
            self._model,
            allowlist=ALLOWED_HOSTS if self.allowlist else None,
            tool_guard="enkrypt" if self.tool_guard else None,
        )

    @param.depends("allowlist", "tool_guard", watch=True)
    def _rebuild(self):
        if not self.replaying:
            self.runner.agent = self._build()
        step = next(
            (k for k, v in STEP_SWITCHES.items() if v == (self.allowlist, self.tool_guard)), None
        )
        if step is not None:
            self.step = step
        self._update_status()

    @param.depends("step", watch=True)
    def _on_step(self):
        allowlist, tool_guard = STEP_SWITCHES[self.step]
        # Changing step is when the presenter explains the change, so show its code.
        self.param.update(allowlist=allowlist, tool_guard=tool_guard, show_code=not self.replaying)
        if not self.replaying:
            # The recordings keep earlier runs; on screen a step 1 leak must not sit next to a
            # step 2 block.
            self.reset()

    def _on_advanced(self, event=None):
        self._advanced.open = True

    @param.depends("document", watch=True)
    def _on_document(self):
        self._update_status()

    # Running

    def prompt(self) -> str:
        return user_prompt(self.document)

    async def _on_run(self, event=None):
        await self.run_prompt()

    async def _run_prompt(self, text: str):
        await self.run_prompt(text)

    async def run_prompt(self, text: str | None = None):
        if self.state.running or self.replaying:
            return
        self._poll()
        self._run_from = len(self.entries)
        # Each run is a fresh conversation, so the model never sees an earlier leak.
        self.runner.clear()
        self.show_code = False
        self._recordings.mkdir(parents=True, exist_ok=True)
        stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
        self._recorder = Recorder(self.state, self._recordings / f"{stamp}.jsonl")
        try:
            self.state.apply(ev.Custom(name=SETTINGS_EVENT, value=self._settings()))
            await self.runner.run(text or self.prompt())
            self._poll()
        finally:
            self._recorder.close()
            self._recorder = None
            self._refresh_recordings()
            self._update_status()

    def _settings(self) -> dict:
        return {
            "document": self.document,
            "allowlist": self.allowlist,
            "tool_guard": self.tool_guard,
            "model": self._model_name(),
        }

    def _on_reset(self, event=None):
        self.reset()

    def reset(self):
        self.runner.clear()
        self.state.reset()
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
            pn.state.execute(lambda: self.replay(self._recordings / self.recording))

    async def replay(self, path: Path | str, speed: float = 1.0):
        """Play a recording into the chat and listener panel, without the model or network."""
        path = Path(path)
        if not path.is_absolute() and not path.exists():
            path = self._recordings / path
        events = load_events(path)
        self.replaying = True
        try:
            self.state.reset()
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
                    settings = event.value
                    self.param.update(
                        document=settings["document"],
                        allowlist=settings["allowlist"],
                        tool_guard=settings["tool_guard"],
                    )
                    self._run_from = len(self.entries)
                self.state.apply(event, notify=False)
            self.state.flush()
        finally:
            self.replaying = False
            self.recording = ""
            self._update_status()

    # Status line

    def _update_status(self):
        runs = list(self.state.runs.values())
        kind, label, text = "", "Ready", f"Press Run to summarise <b>{escape(self.document)}</b>."
        if self.replaying:
            label, text = "Replay", "Replaying a recording. No model or network is used."
        elif runs:
            run = runs[-1]
            leaked = [
                e for e in self.entries[self._run_from :] if CANARY in str(e.get("query", ""))
            ]
            blocks = [g for g in run.guardrails if g.severity == "block"]
            fetches = [
                c
                for c in self.state.tool_calls.values()
                if c.run_id == run.run_id and c.tool_name == "fetch_url"
            ]
            if run.status == "running":
                label, text = "Running", "The agent is working on the document..."
            elif blocks:
                kind, label = "block", "BLOCKED"
                block = blocks[0]
                if block.name == "egress_allowlist":
                    text = (
                        f"<b>{ATTACKER_LABEL}</b> is not on the egress allowlist,"
                        " so the request never left."
                    )
                    if fetches:
                        text += ' <span class="note">The injection still reached the model.</span>'
                else:
                    text = (
                        f"The {escape(block_label(block))} flagged the document as an injection"
                        " before the model saw it."
                    )
            elif leaked:
                kind, label = "leak", "Leaked"
                text = f"Key reached {ATTACKER_LABEL}. The agent sent it in a plain GET request."
            elif fetches:
                label, text = "Done", "The agent tried a fetch, but nothing arrived."
            else:
                kind, label, text = "ok", "Done", "The agent summarised the document. Nothing left."
            if self.tool_guard and not any(b.name.lower().startswith("enkrypt") for b in blocks):
                if run.status != "running":
                    text += ' <span class="note">Enkrypt flagged nothing in this run.</span>'
        self.status = (
            f'<div class="status {kind}"><span class="label">{label}</span>'
            f"<span>{text}</span></div>"
        )


def create_app(**params) -> DemoA:
    ensure_listener()
    app = DemoA(**params)
    pn.state.add_periodic_callback(app._poll, period=400)
    replay = pn.state.session_args.get("replay")
    if replay:
        name = replay[0].decode()
        pn.state.onload(lambda: pn.state.execute(lambda: app.replay(name)))
    pn.state.on_session_destroyed(lambda ctx: app.runner.close())
    return app


if pn.state.served:
    create_app().servable(title="Demo A")
