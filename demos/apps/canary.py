"""
"Steal the canary" challenge app.

    pixi run canary

Participants open ``/canary``. ``?presenter=<token>`` opens the console and
``?screen=<token>`` the projector view. The token comes from CANARY_PRESENTER_TOKEN or is
generated at startup and printed to the server log. ``CANARY_SCRIPTED=1`` swaps in the
offline model and guard.
"""

import logging
import sys
from pathlib import Path

# panel serve puts apps/ first on sys.path, where this file would shadow the canary package.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import panel as pn  # noqa: E402

from canary.config import check_token, presenter_token  # noqa: E402
from canary.theme import LILAC_900  # noqa: E402
from canary.views import Denied, Participant, Presenter, Projector  # noqa: E402

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
pn.extension("tabulator", notifications=True, raw_css=[f"body {{ background: {LILAC_900}; }}"])
presenter_token()


def _arg(name: str) -> str | None:
    value = pn.state.session_args.get(name)
    return value[0].decode() if value else None


def view():
    if (token := _arg("presenter")) is not None:
        return Presenter() if check_token(token) else Denied()
    if (token := _arg("screen")) is not None:
        return Projector() if check_token(token) else Denied()
    return Participant()


view().servable(title="Steal the canary")
