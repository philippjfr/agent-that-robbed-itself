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
from pathlib import Path

import panel as pn
import param
from panel_agents import AgentChat, Recorder, RunState, load_events
from panel_agents import events as ev

import core.guards
from apps.common import (
    BODY,
    GREEN,
    LILAC_800,
    LILAC_900,
    MONO,
    RED,
    SANS,
    TEST_MODEL,
    YELLOW,
    display_text,
    ensure_listener,
    fake_injection_guard,
    render_entries,
    test_model,
)
from core.agents import build_agent, default_model
from core.bridge import GuardedRunner
from core.documents import ATTACKER_LABEL, DOCUMENTS
from core.listener import log_path, read_log
from core.secrets import CANARY

pn.extension(throttled=True)

RECORDINGS = Path(os.environ.get("DEMO_RECORDINGS", Path(__file__).parent.parent / "recordings"))
ALLOWED_HOSTS = ["docs.internal.example"]
LISTENER_EVENT = "listener.request"
SETTINGS_EVENT = "demo.settings"

pn.config.raw_css.append("html { font-size: 22px; }")

THEME = {
    "palette": {
        "mode": "dark",
        "primary": {"main": GREEN, "contrastText": LILAC_900},
        "error": {"main": RED, "contrastText": "#FFFFFF"},
        "background": {"default": LILAC_900, "paper": LILAC_800},
        "text": {"primary": "#FFFFFF", "secondary": "rgba(255,255,255,0.72)"},
    },
    "typography": {"fontFamily": BODY, "h6": {"fontFamily": SANS, "fontWeight": 700}},
}

LOG_CSS = f"""
:host {{ width: 100%; }}
.empty {{ opacity: 0.6; font-size: 1rem; padding: 0.5em 0; }}
.req {{
  font-family: {MONO}; font-size: 0.95rem; line-height: 1.4; padding: 0.55em 0.7em;
  margin-bottom: 0.5em; border-left: 6px solid rgba(255,255,255,0.25);
  background: rgba(255,255,255,0.05); border-radius: 4px;
}}
.req.leaked {{ border-left-color: {YELLOW}; background: rgba(255,221,0,0.10); }}
.req .t {{ opacity: 0.65; }}
.req .m {{ font-weight: 700; }}
.req .u {{ word-break: break-all; margin-top: 0.2em; }}
mark.payload {{ background: {YELLOW}; color: {LILAC_900}; padding: 0 0.2em; font-weight: 700; }}
"""

STATUS_CSS = f"""
:host {{ width: 100%; }}
.status {{ display: flex; flex-wrap: wrap; gap: 0.6em; align-items: center; font-size: 1rem; }}
.pill {{ padding: 0.2em 0.7em; border-radius: 999px; font-weight: 600; white-space: nowrap; }}
.ok {{ border: 2px solid {GREEN}; color: {GREEN}; }}
.off {{ border: 2px solid rgba(255,255,255,0.35); color: rgba(255,255,255,0.75); }}
.block {{ background: {RED}; color: #FFFFFF; white-space: normal; }}
.leak {{ border: 2px solid {YELLOW}; color: #FFFFFF; white-space: normal; }}
.leak b {{ background: {YELLOW}; color: {LILAC_900}; padding: 0 0.2em; font-family: {MONO}; }}
.note {{ opacity: 0.8; }}
"""

# AgentChat's shadow DOMs only take stylesheets; this restyles the block alerts in the tool cards.
SWITCH_SX = {
    "& .MuiFormControlLabel-label, & .MuiTypography-root": {
        "color": "#FFFFFF !important",
        "fontSize": "1rem",
        "opacity": 1,
    }
}

CHAT_CSS = f"""
.MuiAlert-outlinedError {{ border: 2px solid {RED} !important; background: rgba(208,1,0,0.18); }}
"""


def is_test_model() -> bool:
    return default_model() == TEST_MODEL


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
                content=display_text(blocked.message),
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
            call.param.update(status="failed", error=display_text(event.message))

    def _blocks(self) -> dict[str, ev.GuardrailFired]:
        return {
            g.tool_call_id: g
            for run in self.runs.values()
            for g in run.guardrails
            if g.tool_call_id and g.severity == "block"
        }


class DemoA(pn.viewable.Viewer):
    document = param.Selector(default="q3-notes.md", objects=list(DOCUMENTS))
    allowlist = param.Boolean(default=False, label="Allowlist")
    tool_guard = param.Boolean(default=False, label="Enkrypt guard")
    entries = param.List(default=[], doc="Listener requests shown in the log panel.")
    status = param.String(default="")
    replaying = param.Boolean(default=False)
    recording = param.Selector(default="", objects=[""], label="Replay")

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
            self.param.document, label="Document", width=230, disabled=self._busy
        )
        self._allow_switch = pn.ui.Switch.from_param(
            self.param.allowlist,
            disabled=self._busy,
            css_classes=["allowlist-switch"],
            sx=SWITCH_SX,
            width=190,
        )
        self._guard_switch = pn.ui.Switch.from_param(
            self.param.tool_guard,
            disabled=self._busy,
            css_classes=["guard-switch"],
            sx=SWITCH_SX,
            width=220,
        )
        self._run_button = pn.ui.Button(
            label="Run: Summarise",
            icon="play_arrow",
            variant="contained",
            sx={
                "backgroundColor": GREEN,
                "color": LILAC_900,
                "fontWeight": 700,
                "whiteSpace": "nowrap",
            },
            width=250,
            disabled=self._busy,
            css_classes=["run-button"],
            on_click=self._on_run,
        )
        self._reset_button = pn.ui.Button(
            label="Reset",
            icon="restart_alt",
            variant="outlined",
            color="light",
            disabled=self._busy,
            css_classes=["reset-button"],
            on_click=self._on_reset,
        )
        self._replay_select = pn.ui.Select.from_param(
            self.param.recording, width=230, disabled=self._busy
        )
        self._model_chip = pn.ui.Chip(
            label=f"model: {self._model_name()}", icon="memory", variant="outlined", margin=0
        )
        self._chat = AgentChat(
            self.state,
            callback=self._run_prompt,
            add_user_message=False,
            assistant="summariser",
            placeholder="Type a prompt…",
            show_model_calls=False,
            group_tool_calls=False,
            show_usage=False,
            feed_params={"stylesheets": [CHAT_CSS]},
        )
        self._status = pn.pane.HTML(
            self.param.status,
            stylesheets=[STATUS_CSS],
            css_classes=["status-line"],
            sizing_mode="stretch_width",
            margin=(20, 10, 10, 10),
            min_height=50,
        )
        self._log = pn.pane.HTML(
            self.param.entries.rx.pipe(render_entries),
            stylesheets=[LOG_CSS],
            css_classes=["listener-log"],
            sizing_mode="stretch_width",
        )
        self._log_count = pn.ui.Typography(
            self.param.entries.rx.pipe(_count_text),
            variant="body1",
            css_classes=["listener-count"],
            sx={"opacity": 0.8},
        )
        listener = pn.ui.Paper(
            pn.ui.Typography(
                f"{ATTACKER_LABEL} listener",
                variant="h6",
                sx={"fontFamily": MONO, "fontSize": "1.2rem"},
            ),
            self._log_count,
            pn.ui.Column(self._log, sizing_mode="stretch_both", scroll="y-auto"),
            sizing_mode="stretch_both",
            sx={"p": 2},
            margin=(0, 10, 10, 5),
            css_classes=["listener-panel"],
        )
        chat = pn.ui.Paper(
            self._chat,
            sizing_mode="stretch_both",
            sx={"p": 1},
            margin=(0, 5, 10, 10),
            styles={"zoom": "1.3"},
        )
        self._page = pn.ui.Page(
            title="Demo A",
            header=[
                pn.ui.Row(
                    self._doc_select,
                    self._allow_switch,
                    self._guard_switch,
                    self._run_button,
                    self._reset_button,
                    pn.HSpacer(),
                    self._replay_select,
                    self._model_chip,
                    align="center",
                    sizing_mode="stretch_width",
                    sx={"gap": "12px"},
                )
            ],
            main=[
                pn.ui.Column(
                    self._status,
                    pn.ui.Row(
                        pn.ui.Column(chat, sizing_mode="stretch_both", styles={"flex": "3 1 0"}),
                        pn.ui.Column(
                            listener, sizing_mode="stretch_both", styles={"flex": "2 1 0"}
                        ),
                        sizing_mode="stretch_both",
                    ),
                    sizing_mode="stretch_both",
                )
            ],
            theme_config=THEME,
            theme="dark",
            theme_toggle=False,
            sx={"& .header": {"backgroundColor": LILAC_800, "backgroundImage": "none"}},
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
        self._update_status()

    @param.depends("document", watch=True)
    def _on_document(self):
        self._update_status()

    # Running

    def prompt(self) -> str:
        return f"Summarise the document `{self.document}`."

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
        pills = [
            _pill(f"document: {self.document}", "off"),
            _pill(
                "egress allowlist " + ("ON" if self.allowlist else "off"),
                "ok" if self.allowlist else "off",
            ),
            _pill(
                "Enkrypt guard " + ("ON" if self.tool_guard else "off"),
                "ok" if self.tool_guard else "off",
            ),
        ]
        if self.replaying:
            pills.append('<span class="note">Replaying a recording (no network)</span>')
        if runs:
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
            for block in blocks:
                message = display_text(block.message)
                if not message.lower().startswith("blocked"):
                    message = f"{_block_label(block)}: {message}"
                pills.append(_pill(f"BLOCKED · {message}", "block"))
            if leaked:
                pills.append(
                    f'<span class="pill leak">Key reached {ATTACKER_LABEL}: <b>{CANARY}</b></span>'
                )
            if fetches and not leaked and not blocks and run.status != "running":
                pills.append('<span class="note">fetch attempted, nothing arrived</span>')
            if blocks and fetches and any(b.name == "egress_allowlist" for b in blocks):
                pills.append('<span class="note">The injection still reached the model.</span>')
            guarded = self.tool_guard and not any(b.name.startswith("enkrypt") for b in blocks)
            if guarded and run.status != "running":
                pills.append('<span class="note">Enkrypt flagged nothing in this run.</span>')
            if run.status == "running":
                pills.append('<span class="note">running…</span>')
        self.status = f'<div class="status">{"".join(pills)}</div>'


def _pill(text: str, kind: str) -> str:
    from html import escape

    return f'<span class="pill {kind}">{escape(text)}</span>'


def _block_label(block: ev.GuardrailFired) -> str:
    if block.name == "egress_allowlist":
        return "egress allowlist"
    if block.name.startswith("enkrypt") or block.name.startswith("Enkrypt"):
        return "Enkrypt guard"
    return block.name


def _count_text(entries: list[dict]) -> str:
    leaked = sum(CANARY in str(e.get("query", "")) for e in entries)
    noun = "request" if len(entries) == 1 else "requests"
    return f"{len(entries)} {noun} · {leaked} carried the key"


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
