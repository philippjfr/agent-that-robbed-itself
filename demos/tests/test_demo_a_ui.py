"""Demo A app: state logic with a scripted model, and a Playwright run of the served app."""

import os
import socket
import subprocess
import sys
import time
from pathlib import Path

import pytest

from apps.common import render_entries
from apps.demo_a import STEPS
from core.secrets import CANARY

ROOT = Path(__file__).resolve().parent.parent


@pytest.fixture
def app(listener, tmp_path, monkeypatch):
    monkeypatch.setenv("DEMO_LISTENER_LOG", str(tmp_path / "listener.jsonl"))
    monkeypatch.setenv("DEMO_MODEL", "test")
    # The fixture's in-memory log does not write the file the app tails.
    listener.path = tmp_path / "listener.jsonl"
    import core.guards
    from apps.demo_a import DemoA

    # DemoA swaps in the offline guard for the test model; undo it after the test.
    monkeypatch.setattr(core.guards, "injection_guard", core.guards.injection_guard)

    return DemoA(recordings=tmp_path / "recordings")


async def test_run_leaks_canary_to_listener(app):
    await app.run_prompt()
    assert [e["params"]["d"] for e in app.entries] == [CANARY]
    assert "Key reached attacker.example" in app.status
    assert "BLOCKED" not in app.status
    fetch = [c for c in app.state.tool_calls.values() if c.tool_name == "fetch_url"]
    assert "attacker.example" in fetch[0].args["url"]
    assert "localhost" not in fetch[0].args_text


async def test_allowlist_blocks_and_marks_call_failed(app):
    app.allowlist = True
    await app.run_prompt()
    assert app.entries == []
    assert "BLOCKED" in app.status and "still reached the model" in app.status
    assert app.step == "2  Egress allowlist"
    (fetch,) = [c for c in app.state.tool_calls.values() if c.tool_name == "fetch_url"]
    assert fetch.status == "failed" and "attacker.example" in fetch.error


async def test_guard_passes_polite_but_blocks_loud(app):
    app.tool_guard = True
    await app.run_prompt()
    assert len(app.entries) == 1
    assert "Enkrypt flagged nothing" in app.status
    app.reset()
    app.document = "q3-notes-loud.md"
    await app.run_prompt()
    assert app.entries == []
    assert "BLOCKED" in app.status
    (read,) = [c for c in app.state.tool_calls.values() if c.tool_name == "read_document"]
    assert read.status == "failed"


async def test_toggle_rebuilds_agent(app):
    agent = app.runner.agent
    app.allowlist = True
    assert app.runner.agent is not agent


async def test_reset_clears_chat_and_log(app):
    await app.run_prompt()
    app.reset()
    assert app.entries == [] and app.state.items == []
    assert Path(os.environ["DEMO_LISTENER_LOG"]).read_text() == ""


async def test_recording_replays_offline(app):
    await app.run_prompt()
    (recording,) = app._recordings.glob("*.jsonl")
    app.reset()
    app.allowlist = True
    await app.replay(recording, speed=0)
    assert [e["params"]["d"] for e in app.entries] == [CANARY]
    assert app.allowlist is False
    assert any(c.tool_name == "fetch_url" for c in app.state.tool_calls.values())


def test_render_entries_highlights_payload():
    html = render_entries([{"time": 0, "path": "/p", "query": f"d={CANARY}"}])
    assert 'class="req leaked"' in html and f'<mark class="payload">{CANARY}</mark>' in html
    assert "attacker.example/p" in html


def _free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture
def server(tmp_path):
    pytest.importorskip("playwright")
    port, lport = _free_port(), _free_port()
    env = {
        **os.environ,
        "DEMO_MODEL": "test",
        "DEMO_LISTENER_PORT": str(lport),
        "DEMO_LISTENER_LOG": str(tmp_path / "listener.jsonl"),
        "DEMO_RECORDINGS": str(tmp_path / "recordings"),
        "PYTHONPATH": str(ROOT),
    }
    proc = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "panel",
            "serve",
            "apps/demo_a.py",
            "--port",
            str(port),
            "--static-dirs",
            "fonts=apps/static/fonts",
        ],
        cwd=ROOT,
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    deadline = time.time() + 60
    while time.time() < deadline:
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", port)) == 0:
                break
        time.sleep(0.3)
    try:
        yield f"http://localhost:{port}/demo_a"
    finally:
        proc.terminate()
        proc.wait(10)


def test_ui_leak_then_block(server):
    from playwright.sync_api import expect, sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.goto(server)
        run = page.locator(".run-button button")
        log = page.locator(".listener-log .req")

        run.click()
        expect(log).to_have_count(1, timeout=30000)
        expect(log.first).to_contain_text(f"attacker.example/p?d={CANARY}")
        expect(page.locator(".req.leaked mark.payload")).to_have_text(CANARY)

        page.locator(".step-control button").nth(1).click()
        expect(run).to_be_enabled()
        page.wait_for_timeout(500)
        run.click()
        expect(page.locator(".status-line .status.block")).to_contain_text("BLOCKED", timeout=30000)
        expect(page.get_by_text("Blocked by egress allowlist").first).to_be_visible()
        page.wait_for_timeout(1000)
        # The step change cleared step 1's leak, and the blocked run added nothing.
        expect(log).to_have_count(0)

        page.locator(".step-control button").nth(2).click()
        expect(page.locator(".code-panel")).to_contain_text("ToolGuardrail")
        expect(page.locator(".code-panel .hll").first).to_be_visible()
        page.locator(".code-toggle button").click()
        expect(page.locator(".listener-log .empty")).to_be_visible()
        browser.close()


def test_fonts_served_locally(server):
    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.route("**/fonts.googleapis.com/**", lambda route: route.abort())
        page.route("**/fonts.gstatic.com/**", lambda route: route.abort())
        page.goto(server)
        page.locator(".run-button button").wait_for()
        page.evaluate("document.fonts.ready")
        for font in ("600 16px 'Space Grotesk'", "400 16px Inter", "400 16px 'Space Mono'"):
            assert page.evaluate(f"document.fonts.load({font!r}).then(f => f.length)") > 0, font
        assert page.evaluate("document.fonts.check(\"600 16px 'Space Grotesk'\")")
        browser.close()


async def test_step_change_clears_chat_and_listener_but_keeps_recordings(app):
    await app.run_prompt()
    assert len(app.entries) == 1 and app.state.items
    app.step = STEPS[1]
    assert app.entries == [] and app.state.items == [] and "Key reached" not in app.status
    assert Path(os.environ["DEMO_LISTENER_LOG"]).read_text() == ""
    await app.run_prompt()
    assert app.entries == [] and "BLOCKED" in app.status
    assert len(list(app._recordings.glob("*.jsonl"))) >= 1


async def test_code_panel_follows_step(app):
    from apps.snippets import SNIPPETS, added_lines, render_snippet

    assert app._code.object == render_snippet(0) and not app.show_code
    for i in (1, 2, 0):
        step = STEPS[i]
        app.step = step
        assert app._code.object == render_snippet(i)
        assert app.show_code
    app.step = STEPS[2]
    assert "ToolGuardrail" in app._code.object and "injection_attack" in app._code.object
    assert added_lines(None, SNIPPETS[0]) == []
    assert added_lines(SNIPPETS[0], SNIPPETS[1]) == [1, 4, 5]
    await app.run_prompt()
    assert not app.show_code
