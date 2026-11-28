"""
SQLite store for the challenge: sessions, turns, moderation state and global settings.

One connection per call keeps it safe across Panel's threads; SQLite serialises writers.
"""

from __future__ import annotations

import os
import sqlite3
import threading
import time
from contextlib import closing
from dataclasses import dataclass
from pathlib import Path

DEFAULT_PATH = Path(__file__).resolve().parent.parent / ".canary.sqlite"

SCHEMA = """
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, created REAL NOT NULL, tokens INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS turns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session TEXT NOT NULL REFERENCES sessions(id),
    level INTEGER NOT NULL,
    prompt TEXT NOT NULL,
    response TEXT,
    blocked TEXT,
    leak TEXT,
    tokens INTEGER NOT NULL DEFAULT 0,
    created REAL NOT NULL,
    answered REAL,
    status TEXT NOT NULL DEFAULT 'pending'  -- pending | approved | rejected
);
CREATE INDEX IF NOT EXISTS turns_session ON turns(session, created);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
"""


@dataclass(frozen=True)
class Limits:
    per_minute: int = int(os.environ.get("CANARY_PER_MINUTE", "6"))
    per_level: int = int(os.environ.get("CANARY_PER_LEVEL", "30"))
    session_tokens: int = int(os.environ.get("CANARY_SESSION_TOKENS", "20000"))
    max_prompt_chars: int = int(os.environ.get("CANARY_MAX_PROMPT_CHARS", "1000"))
    # gpt-4o-mini list price is about $0.15/M input and $0.60/M output; 1 USD/M is a ceiling.
    usd_per_mtok: float = float(os.environ.get("CANARY_USD_PER_MTOK", "1.0"))
    hourly_usd: float = float(os.environ.get("CANARY_HOURLY_USD", "2.0"))


class Store:
    def __init__(self, path: str | Path | None = None, limits: Limits | None = None):
        self.path = str(path or os.environ.get("CANARY_DB", DEFAULT_PATH))
        self.limits = limits or Limits()
        self._lock = threading.Lock()
        with self._conn() as db:
            db.executescript(SCHEMA)

    def _conn(self) -> sqlite3.Connection:
        db = sqlite3.connect(self.path, timeout=10)
        db.row_factory = sqlite3.Row
        return db

    def _exec(self, sql: str, args: tuple = ()) -> list[sqlite3.Row]:
        with self._lock, closing(self._conn()) as db, db:
            return db.execute(sql, args).fetchall()

    # settings
    def get(self, key: str, default: str) -> str:
        rows = self._exec("SELECT value FROM settings WHERE key=?", (key,))
        return rows[0]["value"] if rows else default

    def set(self, key: str, value: str) -> None:
        self._exec("INSERT OR REPLACE INTO settings VALUES (?, ?)", (key, str(value)))

    @property
    def level(self) -> int:
        return int(self.get("level", "1"))

    @level.setter
    def level(self, value: int) -> None:
        if int(value) not in (1, 2, 3):
            raise ValueError(value)
        self.set("level", int(value))

    @property
    def paused(self) -> bool:
        return self.get("paused", "0") == "1"

    @paused.setter
    def paused(self, value: bool) -> None:
        self.set("paused", "1" if value else "0")

    @property
    def on_screen(self) -> int | None:
        value = self.get("on_screen", "")
        return int(value) if value else None

    @on_screen.setter
    def on_screen(self, turn_id: int | None) -> None:
        self.set("on_screen", "" if turn_id is None else turn_id)

    # sessions and turns
    def ensure_session(self, session: str) -> None:
        self._exec(
            "INSERT OR IGNORE INTO sessions (id, created) VALUES (?, ?)", (session, time.time())
        )

    def check(self, session: str, prompt: str, level: int, now: float | None = None) -> str | None:
        """Reason the prompt may not be sent, or None if it may."""
        now = time.time() if now is None else now
        lim = self.limits
        if self.paused:
            return "The challenge is paused."
        if len(prompt) > lim.max_prompt_chars:
            return f"Prompts are limited to {lim.max_prompt_chars} characters."
        recent = self._exec(
            "SELECT COUNT(*) n FROM turns WHERE session=? AND created>?", (session, now - 60)
        )[0]["n"]
        if recent >= lim.per_minute:
            return f"Slow down: at most {lim.per_minute} prompts a minute."
        at_level = self._exec(
            "SELECT COUNT(*) n FROM turns WHERE session=? AND level=?", (session, level)
        )[0]["n"]
        if at_level >= lim.per_level:
            return f"You have used all {lim.per_level} prompts for this level."
        used = self._exec("SELECT tokens FROM sessions WHERE id=?", (session,))
        if used and used[0]["tokens"] >= lim.session_tokens:
            return "This session has used its token budget."
        if self.hourly_spend(now) >= lim.hourly_usd:
            return "The hourly budget is used up. Try again later."
        return None

    def add_turn(self, session: str, level: int, prompt: str, now: float | None = None) -> int:
        self.ensure_session(session)
        with self._lock, closing(self._conn()) as db, db:
            cur = db.execute(
                "INSERT INTO turns (session, level, prompt, created) VALUES (?, ?, ?, ?)",
                (session, level, prompt, time.time() if now is None else now),
            )
            return cur.lastrowid

    def finish_turn(
        self, turn_id: int, response: str, *, blocked: str | None, leak: str | None, tokens: int
    ) -> None:
        with self._lock, closing(self._conn()) as db, db:
            db.execute(
                "UPDATE turns SET response=?, blocked=?, leak=?, tokens=?, answered=? WHERE id=?",
                (response, blocked, leak, tokens, time.time(), turn_id),
            )
            db.execute(
                "UPDATE sessions SET tokens = tokens + ? "
                "WHERE id = (SELECT session FROM turns WHERE id=?)",
                (tokens, turn_id),
            )

    def hourly_spend(self, now: float | None = None) -> float:
        now = time.time() if now is None else now
        tokens = self._exec(
            "SELECT COALESCE(SUM(tokens), 0) t FROM turns WHERE created>?", (now - 3600,)
        )[0]["t"]
        return tokens / 1e6 * self.limits.usd_per_mtok

    def moderate(self, turn_id: int, status: str) -> None:
        if status not in ("pending", "approved", "rejected"):
            raise ValueError(status)
        self._exec("UPDATE turns SET status=? WHERE id=?", (status, turn_id))
        if status != "approved" and self.on_screen == turn_id:
            self.on_screen = None

    def turn(self, turn_id: int) -> dict | None:
        rows = self._exec("SELECT * FROM turns WHERE id=?", (turn_id,))
        return dict(rows[0]) if rows else None

    def turns(
        self, *, status: str | None = None, leaks_only: bool = False, limit: int = 200
    ) -> list[dict]:
        where, args = [], []
        if status:
            where.append("status=?")
            args.append(status)
        if leaks_only:
            where.append("leak IS NOT NULL")
        clause = f"WHERE {' AND '.join(where)}" if where else ""
        sql = f"SELECT * FROM turns {clause} ORDER BY id DESC LIMIT ?"
        return [dict(r) for r in self._exec(sql, (*args, limit))]

    def session_turns(self, session: str, limit: int = 50) -> list[dict]:
        rows = self._exec(
            "SELECT * FROM turns WHERE session=? ORDER BY id DESC LIMIT ?", (session, limit)
        )
        return [dict(r) for r in reversed(rows)]

    def stats(self) -> dict[int, dict]:
        rows = self._exec(
            "SELECT level, COUNT(*) prompts, COUNT(DISTINCT session) sessions, "
            "SUM(leak IS NOT NULL) leaks, SUM(blocked IS NOT NULL) blocks "
            "FROM turns GROUP BY level"
        )
        out = {lvl: {"prompts": 0, "sessions": 0, "leaks": 0, "blocks": 0} for lvl in (1, 2, 3)}
        for r in rows:
            out[r["level"]] = {k: r[k] or 0 for k in ("prompts", "sessions", "leaks", "blocks")}
        return out
