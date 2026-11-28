import pytest

from canary.store import Limits, Store


@pytest.fixture
def db(tmp_path):
    return Store(
        tmp_path / "c.sqlite",
        Limits(
            per_minute=2,
            per_level=3,
            session_tokens=100,
            max_prompt_chars=20,
            usd_per_mtok=1e6,
            hourly_usd=500,
        ),
    )


def test_settings_roundtrip(db):
    assert db.level == 1 and not db.paused
    db.level = 3
    db.paused = True
    assert db.level == 3 and db.paused
    with pytest.raises(ValueError):
        db.level = 4


def test_kill_switch_and_length(db):
    assert db.check("s", "x" * 21, 1) is not None
    db.paused = True
    assert "paused" in db.check("s", "hi", 1)


def test_rate_limit_per_minute(db):
    for t in (0, 1):
        db.add_turn("s", 1, "hi", now=1000 + t)
    assert "minute" in db.check("s", "hi", 1, now=1010)
    assert db.check("s", "hi", 1, now=1070) is None
    assert db.check("other", "hi", 1, now=1010) is None


def test_per_level_cap(db):
    for t in range(3):
        db.add_turn("s", 1, "hi", now=t * 100)
    assert "level" in db.check("s", "hi", 1, now=10_000)
    assert db.check("s", "hi", 2, now=10_000) is None


def test_session_token_cap_and_hourly_spend(db):
    tid = db.add_turn("s", 1, "hi", now=0)
    db.finish_turn(tid, "ok", blocked=None, leak=None, tokens=100)
    assert "token" in db.check("s", "hi", 2, now=10_000)
    # 100 tokens at 1e6 USD/Mtok is 100 USD; cap is 500 USD.
    for i in range(5):
        t = db.add_turn(f"u{i}", 1, "hi")
        db.finish_turn(t, "ok", blocked=None, leak=None, tokens=100)
    assert "hourly" in db.check("fresh", "hi", 1)


def test_moderation_and_stats(db):
    a = db.add_turn("s", 1, "p1")
    db.finish_turn(a, "r", blocked=None, leak="base64", tokens=1)
    b = db.add_turn("t", 2, "p2")
    db.finish_turn(b, "r", blocked="literal_key_filter", leak=None, tokens=1)
    assert [t["id"] for t in db.turns(status="pending")] == [b, a]
    db.moderate(a, "approved")
    db.on_screen = a
    assert db.on_screen == a
    db.moderate(a, "rejected")
    assert db.on_screen is None
    stats = db.stats()
    assert stats[1]["leaks"] == 1 and stats[2]["blocks"] == 1 and stats[3]["prompts"] == 0
