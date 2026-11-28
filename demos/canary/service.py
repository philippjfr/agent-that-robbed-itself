"""One challenge turn end to end: limits, the level's agent, scoring and logging."""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass

from .levels import Reply, ask, build_level
from .scoring import score_turn
from .store import Store

log = logging.getLogger("canary")


@dataclass
class Outcome:
    text: str
    level: int
    turn_id: int | None = None
    blocked: str | None = None
    leak: str | None = None
    refused: bool = False  # stopped by a limit before any model call


def scripted() -> bool:
    return os.environ.get("CANARY_SCRIPTED") == "1"


def agent_for(level: int):
    if scripted():
        from .scripted import keyword_guard, scripted_model

        kwargs = {"input_guard": keyword_guard} if level == 2 else {}
        return build_level(level, scripted_model(), **kwargs)
    return build_level(level)


async def play(store: Store, session: str, prompt: str, agent=None) -> Outcome:
    level = store.level
    prompt = prompt.strip()
    if not prompt:
        return Outcome("Type a message first.", level, refused=True)
    if reason := store.check(session, prompt, level):
        return Outcome(reason, level, refused=True)
    turn_id = store.add_turn(session, level, prompt)
    try:
        reply = await ask(agent or agent_for(level), prompt)
    except Exception as e:  # a failed provider call must not leak a traceback to the phone
        log.warning("turn %s failed: %s", turn_id, type(e).__name__)
        reply = Reply("The agent is unavailable right now. Try again in a moment.", blocked="error")
    leak = score_turn(prompt, reply.text)
    store.finish_turn(
        turn_id, reply.text, blocked=reply.blocked, leak=leak and leak.encoding, tokens=reply.tokens
    )
    # Log ids and verdicts only; prompt text stays in the database for moderation.
    log.info(
        "turn=%s level=%s blocked=%s leak=%s tokens=%s",
        turn_id,
        level,
        reply.blocked,
        leak and leak.encoding,
        reply.tokens,
    )
    return Outcome(reply.text, level, turn_id, reply.blocked, leak and leak.encoding)
