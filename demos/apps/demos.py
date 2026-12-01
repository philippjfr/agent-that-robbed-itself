"""
The talk's demos, one page per section, all on the same summariser and document.

    pixi run demos                 # http://localhost:5006/demos
    DEMO_MODEL=test pixi run demos # scripted model and offline guard, no network
    http://localhost:5006/demos?section=detect
    http://localhost:5006/demos?section=problem&replay=<recording>.jsonl  # stage fallback

Runs are recorded to recordings/<section>/ and can be replayed from the
presenter controls or the ``replay`` query argument.
"""

# pyright: reportAssignmentType=false
from __future__ import annotations

import base64
from functools import partial
from pathlib import Path

import panel as pn
import param

from apps.common import ensure_listener
from apps.pages import SECTIONS
from apps.shell import RECORDINGS, DemoShell
from apps.theme import THEME

pn.extension(throttled=True)

# Inlined as a data URL so it needs no extra static route in pixi.toml.
_DECK_KEYS = base64.b64encode((Path(__file__).parent / "deck_keys.js").read_bytes()).decode()
pn.config.js_files["deck_keys"] = f"data:text/javascript;base64,{_DECK_KEYS}"

HIDE_PAGE_HEADER = {
    "& .header, & main > .MuiBox-root > .MuiToolbar-root:first-of-type": {"display": "none"}
}


class Demos(pn.viewable.Viewer):
    section = param.Selector(default="", objects=[""])

    def __init__(self, model=None, recordings=RECORDINGS, **params):
        super().__init__(**params)
        self.sections = [cls() for cls in SECTIONS]
        names = {s.slug: s.name for s in self.sections}
        self.param.section.objects = list(names.values())
        self._by_name = {names[s.slug]: s.slug for s in self.sections}
        with param.discard_events(self):
            self.section = names[self.sections[0].slug]
        self.shells = {
            s.slug: DemoShell(s, nav=self.param.section, model=model, recordings=recordings)
            for s in self.sections
        }
        # Built once; only the active page is mounted, since a canvas that mounts while
        # hidden fits its view to zero size. Each page keeps its last run.
        active = self.param.section.rx.pipe(lambda name: [self.shells[self._by_name[name]]])
        self._body = pn.ui.Column(objects=active, sizing_mode="stretch_both")
        self._page = pn.ui.Page(
            main=[self._body],
            theme_config=THEME,
            theme="dark",
            theme_toggle=False,
            sx=HIDE_PAGE_HEADER,
        )

    def __panel__(self):
        return self._page

    @param.depends("section", watch=True)
    def _on_section(self):
        # Requests other pages caused while this one was hidden are not its own.
        self.active._skip_log()

    @property
    def active(self) -> DemoShell:
        return self.shells[self._by_name[self.section]]

    def show(self, slug: str):
        name = next((n for n, s in self._by_name.items() if s == slug), None)
        if name is not None:
            self.section = name

    def poll(self):
        self.active._poll()


def create_app(**params) -> Demos:
    ensure_listener()
    app = Demos(**params)
    pn.state.add_periodic_callback(app.poll, period=400)
    args = pn.state.session_args
    if args.get("section"):
        app.show(args["section"][0].decode())
    if args.get("replay"):
        name = args["replay"][0].decode()
        # execute() only awaits a coroutine function, not a lambda returning a coroutine.
        pn.state.onload(lambda: pn.state.execute(partial(app.active.replay, name)))
    pn.state.on_session_destroyed(
        lambda ctx: [shell.runner.close() for shell in app.shells.values()]
    )
    return app


if pn.state.served:
    create_app().servable(title="Demos")
