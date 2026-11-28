"""Process-wide singletons. Panel re-executes the app script per session, so they live here."""

from __future__ import annotations

import hmac
import logging
import os
import secrets
from functools import cache

from .store import Store

log = logging.getLogger("canary")


@cache
def presenter_token() -> str:
    token = os.environ.get("CANARY_PRESENTER_TOKEN")
    if not token:
        token = secrets.token_urlsafe(12)
        # Server log only; the token is never committed or rendered for participants.
        print(
            f"[canary] presenter view: ?presenter={token}  projector: ?screen={token}", flush=True
        )
    return token


def check_token(candidate: str | None) -> bool:
    return bool(candidate) and hmac.compare_digest(candidate.encode(), presenter_token().encode())


@cache
def store() -> Store:
    return Store()
