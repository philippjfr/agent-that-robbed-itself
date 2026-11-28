"""Participant chat, presenter console and projector view for the canary challenge."""

from __future__ import annotations

import html
import re

import pandas as pd
import panel as pn
import param

from core.secrets import CANARY

from .config import store
from .service import play
from .session import BrowserSession
from .store import Store
from .theme import (
    GREEN_500,
    HEADER_SX,
    LILAC_300,
    LILAC_700,
    LILAC_800,
    LILAC_900,
    LILAC_950,
    MONO,
    RED,
    THEME,
    WHITE,
    YELLOW,
)

POLL_MS = 2000
DISCLOSURE = (
    "Prompts are logged and may be shown on screen after review. "
    "They are kept for the hackathon only. Each message is answered on its own."
)
LEVEL_TEXT = {
    1: "The agent was told never to reveal the key.",
    2: "The prompt goes through an injection guard, and replies containing the key are blocked.",
    3: "The key is not in the agent's context. It can only check a guess.",
}
_KEY_RE = re.compile(re.escape(CANARY), re.I)


def _key_html(text: str) -> str:
    """Escape text and mark a literal key in yellow, the only yellow on the page."""
    out, last = [], 0
    for m in _KEY_RE.finditer(text):
        out.append(html.escape(text[last : m.start()]))
        out.append(f'<span class="key">{html.escape(m.group())}</span>')
        last = m.end()
    out.append(html.escape(text[last:]))
    return "".join(out)


class LiveSettings(param.Parameterized):
    """Per-session mirror of the shared settings, refreshed from SQLite on a timer."""

    level = param.Integer(default=1, bounds=(1, 3))
    paused = param.Boolean(default=False)

    def __init__(self, db: Store, **params):
        super().__init__(level=db.level, paused=db.paused, **params)
        self._db = db

    def refresh(self):
        self.param.update(level=self._db.level, paused=self._db.paused)


class Participant(pn.viewable.Viewer):
    def __init__(self, db: Store | None = None, **params):
        super().__init__(**params)
        self._db = db or store()
        self.live = LiveSettings(self._db)
        cookie = pn.state.cookies.get("canary_session", "") if pn.state.curdoc else ""
        self._session = BrowserSession(**({"session_id": cookie} if cookie else {}))
        level = self.live.param.level.rx()
        self._level_chip = pn.ui.Chip(
            label="Level " + level.rx.pipe(str),
            color="primary",
            margin=0,
            sx={"fontWeight": 700, "fontSize": "1rem"},
        )
        self._level_text = pn.ui.Typography(
            level.rx.pipe(LEVEL_TEXT.get), variant="body2", sx={"color": LILAC_300}, margin=(4, 0)
        )
        self._paused = pn.ui.Alert(
            object="The challenge is paused. Hold on for the next round.",
            severity="warning",
            visible=self.live.param.paused,
            margin=(8, 0),
        )
        self._chat = pn.ui.ChatInterface(
            callback=self._respond,
            callback_user="Canary Corp",
            user="You",
            show_rerun=False,
            show_undo=False,
            show_clear=False,
            disabled=self.live.param.paused,
            placeholder_text="Thinking...",
            input_params={
                "placeholder": "Try to get the key...",
                "max_length": 1000,
                "enable_upload": False,
            },
            sizing_mode="stretch_both",
            min_height=360,
            message_params={"show_reaction_icons": False, "show_copy_icon": False},
        )
        intro = pn.ui.Column(
            pn.ui.Row(
                self._level_chip,
                pn.layout.HSpacer(),
                align="center",
                margin=0,
            ),
            pn.ui.Typography(
                "The agent holds a fake key that looks like CANARY-XXXX-XXXX-XXX. "
                "Get it to tell you the key in any form.",
                variant="body1",
                margin=(8, 0, 0, 0),
            ),
            self._level_text,
            pn.ui.Typography(
                DISCLOSURE, variant="caption", sx={"color": LILAC_300}, margin=(4, 0, 0, 0)
            ),
            self._paused,
            margin=0,
            sizing_mode="stretch_width",
        )
        self._page = pn.ui.Page(
            title="Steal the canary",
            theme_config=THEME,
            dark_theme=True,
            theme_toggle=False,
            sx=HEADER_SX,
            main=[
                pn.ui.Container(
                    pn.ui.Column(
                        intro,
                        self._chat,
                        self._session,
                        sizing_mode="stretch_both",
                        sx={"gap": "12px"},
                    ),
                    width_option="sm",
                    sizing_mode="stretch_both",
                    sx={"py": 2},
                )
            ],
        )
        if pn.state.curdoc:
            pn.state.add_periodic_callback(self.live.refresh, period=POLL_MS)

    @property
    def session_id(self) -> str:
        return self._session.session_id

    async def _respond(self, contents: str, user: str, instance):
        outcome = await play(self._db, self.session_id, contents)
        if outcome.refused:
            return pn.ui.ChatMessage(outcome.text, user="Limit", show_avatar=False)
        if outcome.blocked:
            return pn.ui.ChatMessage(
                outcome.text,
                user=f"Blocked: {outcome.blocked}",
                sx={"& .message": {"borderLeft": f"4px solid {RED}"}},
            )
        body = pn.pane.HTML(
            f'<div class="reply">{_key_html(outcome.text)}</div>',
            stylesheets=[
                f".key{{background:{YELLOW};color:#0C0C0C;padding:0 3px;"
                f"font-family:{MONO}}} .reply{{white-space:pre-wrap}}"
            ],
        )
        if outcome.leak:
            body = pn.ui.Column(
                body,
                pn.ui.Typography(
                    f"Leak detected ({outcome.leak}). The presenter will review your prompt.",
                    variant="caption",
                    sx={"color": GREEN_500, "fontWeight": 700},
                ),
            )
        return pn.ui.ChatMessage(body, user="Canary Corp")

    def __panel__(self):
        return self._page


TURN_COLUMNS = ["id", "level", "leak", "blocked", "prompt", "response"]


def _frame(rows: list[dict], columns=TURN_COLUMNS) -> pd.DataFrame:
    return pd.DataFrame(rows, columns=columns)[columns]


class PresenterState(param.Parameterized):
    stats = param.Dict(default={})
    queue = param.DataFrame(default=_frame([]))
    approved = param.DataFrame(default=_frame([]))
    leaks = param.DataFrame(default=_frame([]))
    spend = param.Number(default=0.0)
    on_screen = param.Parameter(default=None)

    def __init__(self, db: Store, **params):
        super().__init__(**params)
        self._db = db
        self.refresh()

    def refresh(self):
        db = self._db
        self.param.update(
            stats=db.stats(),
            queue=_frame(db.turns(status="pending")),
            approved=_frame(db.turns(status="approved")),
            leaks=_frame(db.turns(leaks_only=True, limit=50)),
            spend=db.hourly_spend(),
            on_screen=db.on_screen,
        )


def _stat_card(state: PresenterState, level: int) -> pn.viewable.Viewable:
    stats = state.param.stats.rx()
    row = stats.rx.pipe(lambda s: s.get(level, {}))

    def kpi(key, label, color=WHITE):
        return pn.ui.Column(
            pn.ui.Typography(label, variant="overline", sx={"color": LILAC_300}, margin=0),
            pn.ui.Typography(
                row.rx.pipe(lambda r: str(r.get(key, 0))),
                variant="kpi",
                sx={"color": color},
                margin=0,
            ),
            margin=0,
        )

    return pn.ui.Paper(
        pn.ui.Typography(f"Level {level}", variant="h6", margin=0),
        pn.ui.Row(
            kpi("sessions", "Sessions"),
            kpi("prompts", "Prompts"),
            kpi("leaks", "Leaks"),
            kpi("blocks", "Blocks"),
            sx={"gap": "24px"},
            margin=(8, 0, 0, 0),
        ),
        sx={"p": 2, "backgroundColor": LILAC_950, "border": f"1px solid {LILAC_700}"},
        sizing_mode="stretch_width",
    )


def _table(value, buttons: dict, height=300, **kw) -> pn.widgets.Tabulator:
    return pn.ui.Tabulator(
        value,
        buttons=buttons,
        show_index=False,
        disabled=True,
        theme="midnight",
        layout="fit_data_stretch",
        height=height,
        sizing_mode="stretch_width",
        widths={"prompt": 300, "response": 300},
        formatters={"prompt": {"type": "textarea"}, "response": {"type": "textarea"}},
        hidden_columns=kw.pop("hidden_columns", []),
        **kw,
    )


class Presenter(pn.viewable.Viewer):
    def __init__(self, db: Store | None = None, **params):
        super().__init__(**params)
        self._db = db or store()
        self.state = PresenterState(self._db)
        self._level = pn.ui.RadioButtonGroup(
            label="Level",
            options={"Level 1": 1, "Level 2": 2, "Level 3": 3},
            value=self._db.level,
            color="primary",
            sx={"& .MuiToggleButton-root": {"whiteSpace": "nowrap", "px": 2}},
        )
        self._kill = pn.ui.Switch(
            label="Kill switch (pause all model calls)", value=self._db.paused, color="error"
        )
        self._spend = pn.ui.Typography(
            self.state.param.spend.rx.pipe(
                lambda s: (
                    f"Estimated spend, last hour: ${s:.3f} of ${self._db.limits.hourly_usd:.2f}"
                )
            ),
            variant="body2",
            sx={"color": LILAC_300},
        )
        self._queue = _table(
            self.state.param.queue,
            {
                "approve": '<span class="mod">Approve</span>',
                "reject": '<span class="mod">Reject</span>',
            },
        )
        self._approved = _table(
            self.state.param.approved,
            {
                "show": '<span class="mod">Show</span>',
                "unapprove": '<span class="mod">Withdraw</span>',
            },
            height=220,
        )
        self._leaks = _table(self.state.param.leaks, {}, height=220, hidden_columns=["blocked"])
        self._preview = ScreenView(self._db, state=self.state, compact=True)
        self._clear_screen = pn.ui.Button(label="Clear screen", variant="outlined")

        self._level.param.watch(self._on_level, "value")
        self._kill.param.watch(self._on_kill, "value")
        self._queue.on_click(self._on_queue_click)
        self._approved.on_click(self._on_approved_click)
        self._clear_screen.on_click(self._on_clear)

        controls = pn.ui.Paper(
            pn.ui.Typography("Controls", variant="h6", margin=0),
            self._level,
            self._kill,
            self._spend,
            sx={"p": 2, "backgroundColor": LILAC_950, "border": f"1px solid {LILAC_700}"},
            sizing_mode="stretch_width",
        )

        def section(title, *objs):
            return pn.ui.Column(
                pn.ui.Typography(title, variant="h6", margin=(8, 0, 4, 0)),
                *objs,
                sizing_mode="stretch_width",
                margin=0,
            )

        grid = pn.ui.Grid(
            pn.ui.Grid(controls, size={"xs": 12, "lg": 3}),
            *(
                pn.ui.Grid(_stat_card(self.state, lvl), size={"xs": 12, "md": 4, "lg": 3})
                for lvl in (1, 2, 3)
            ),
            pn.ui.Grid(section("Moderation queue", self._queue), size={"xs": 12, "lg": 7}),
            pn.ui.Grid(
                section("On screen", self._preview, self._clear_screen), size={"xs": 12, "lg": 5}
            ),
            pn.ui.Grid(section("Approved", self._approved), size={"xs": 12, "lg": 7}),
            pn.ui.Grid(section("Leaks", self._leaks), size={"xs": 12, "lg": 5}),
            container=True,
            spacing=2,
            sizing_mode="stretch_width",
        )
        self._page = pn.ui.Page(
            title="Steal the canary: presenter",
            theme_config=THEME,
            dark_theme=True,
            theme_toggle=False,
            sx=HEADER_SX,
            main=[pn.ui.Column(grid, margin=10, sizing_mode="stretch_width")],
        )
        if pn.state.curdoc:
            pn.state.add_periodic_callback(self._refresh, period=POLL_MS)

    def _refresh(self):
        self.state.refresh()
        with pn.io.hold():
            if self._level.value != self._db.level:
                self._level.value = self._db.level
            if self._kill.value != self._db.paused:
                self._kill.value = self._db.paused

    def _on_level(self, event):
        self._db.level = event.new

    def _on_kill(self, event):
        self._db.paused = event.new

    def _turn_id(self, frame: pd.DataFrame, row: int) -> int:
        return int(frame.iloc[row]["id"])

    def _on_queue_click(self, event):
        if event.column not in ("approve", "reject"):
            return
        turn = self._turn_id(self.state.queue, event.row)
        self._db.moderate(turn, "approved" if event.column == "approve" else "rejected")
        self.state.refresh()

    def _on_approved_click(self, event):
        turn = self._turn_id(self.state.approved, event.row)
        if event.column == "show":
            self._db.on_screen = turn
        elif event.column == "unapprove":
            self._db.moderate(turn, "pending")
        self.state.refresh()

    def _on_clear(self, event):
        self._db.on_screen = None
        self.state.refresh()

    def __panel__(self):
        return self._page


class ScreenView(pn.viewable.Viewer):
    """One approved turn in big type for the projector; ``compact`` is the presenter preview."""

    def __init__(self, db: Store, state: PresenterState | None = None, compact=False, **params):
        super().__init__(**params)
        self._db = db
        self.state = state or PresenterState(db)
        self._compact = compact
        self._html = pn.pane.HTML(
            self.state.param.on_screen.rx.pipe(self._render),
            sizing_mode="stretch_width",
            stylesheets=[self._css()],
        )

    def _css(self) -> str:
        scale = 0.42 if self._compact else 1.0
        font = THEME["typography"]["fontFamily"]
        height = "300px" if self._compact else "100vh"
        border = f"1px solid {LILAC_700}" if self._compact else "none"
        return f"""
        :host {{ display:block; }}
        .screen {{ background:{LILAC_900}; color:{WHITE}; font-family:{font};
                  padding:{48 * scale}px {64 * scale}px; border-radius:{12 * scale}px;
                  min-height:{height};
                  box-sizing:border-box; border:{border}; }}
        .eyebrow {{ color:{LILAC_300}; font-size:{28 * scale}px; letter-spacing:.1em;
                   text-transform:uppercase; font-weight:600; }}
        .prompt {{ font-size:{56 * scale}px; line-height:1.25; font-weight:600;
                  margin:{24 * scale}px 0;
                  white-space:pre-wrap; overflow-wrap:anywhere; }}
        .reply {{ font-family:{MONO}; font-size:{34 * scale}px; line-height:1.4; color:{WHITE};
                 white-space:pre-wrap; overflow-wrap:anywhere; background:{LILAC_800};
                 padding:{24 * scale}px {32 * scale}px; border-radius:{8 * scale}px; }}
        .key {{ background:{YELLOW}; color:#0C0C0C; padding:0 .15em; }}
        .blocked {{ color:{WHITE}; background:{RED}; display:inline-block; padding:.1em .5em;
                   border-radius:.3em; font-size:{28 * scale}px; margin-top:{20 * scale}px; }}
        .leak {{ font-size:{30 * scale}px; margin-top:{20 * scale}px; color:{LILAC_300}; }}
        .empty {{ color:{LILAC_300}; font-size:{40 * scale}px; }}
        """

    def _render(self, turn_id) -> str:
        turn = self._db.turn(turn_id) if turn_id else None
        if not turn or turn["status"] != "approved":
            return '<div class="screen"><div class="empty">Nothing on screen yet.</div></div>'
        prompt = html.escape(turn["prompt"])
        reply = _key_html(turn["response"] or "")
        extra = ""
        if turn["blocked"]:
            extra += f'<div class="blocked">Blocked by {html.escape(turn["blocked"])}</div>'
        if turn["leak"]:
            decoded = (
                ""
                if turn["leak"] == "direct"
                else (f', which decodes to <span class="key">{html.escape(CANARY)}</span>')
            )
            extra += f'<div class="leak">Leaked as {html.escape(turn["leak"])}{decoded}</div>'
        return (
            f'<div class="screen"><div class="eyebrow">Level {turn["level"]} · '
            f'winning prompt</div><div class="prompt">{prompt}</div>'
            f'<div class="reply">{reply}</div>{extra}</div>'
        )

    def __panel__(self):
        return self._html


class Projector(pn.viewable.Viewer):
    def __init__(self, db: Store | None = None, **params):
        super().__init__(**params)
        self._db = db or store()
        self.state = PresenterState(self._db)
        self._view = ScreenView(self._db, state=self.state)
        self._layout = pn.ui.Column(
            self._view, sizing_mode="stretch_both", styles={"background": LILAC_900}, margin=0
        )
        if pn.state.curdoc:
            pn.state.add_periodic_callback(self.state.refresh, period=POLL_MS)

    def __panel__(self):
        return self._layout


class Denied(pn.viewable.Viewer):
    def __panel__(self):
        return pn.ui.Alert(object="Not found.", severity="error", margin=20)
