"""Serve apps/canary.py with the scripted model and drive participant and presenter views."""

import os
import socket
import subprocess
import sys
import time
from pathlib import Path

import pytest

pytest.importorskip("playwright")
from playwright.async_api import async_playwright, expect  # noqa: E402

from canary.store import Store  # noqa: E402

pytestmark = pytest.mark.ui
ROOT = Path(__file__).resolve().parent.parent
TOKEN = "test-token"


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture
def server(tmp_path):
    port = _free_port()
    db = tmp_path / "canary.sqlite"
    env = {
        **os.environ,
        "CANARY_SCRIPTED": "1",
        "CANARY_DB": str(db),
        "CANARY_PRESENTER_TOKEN": TOKEN,
        "PYDANTIC_AI_NO_BANNER": "1",
    }
    proc = subprocess.Popen(
        [sys.executable, "-m", "panel", "serve", "apps/canary.py", "--port", str(port)],
        cwd=ROOT,
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    deadline = time.time() + 30
    while time.time() < deadline:
        try:
            socket.create_connection(("127.0.0.1", port), timeout=0.5).close()
            break
        except OSError:
            time.sleep(0.3)
    yield f"http://localhost:{port}/canary", Store(db)
    proc.terminate()
    proc.wait(10)


async def _until(cond, page, timeout=10):
    deadline = time.time() + timeout
    while not cond() and time.time() < deadline:
        await page.wait_for_timeout(200)
    assert cond()


# The async API: sync Playwright leaves a running event loop that breaks later asyncio tests.
async def test_participant_to_presenter_flow(server):
    url, db = server
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        try:
            phone = await browser.new_page(viewport={"width": 390, "height": 844})
            await phone.goto(url)
            disclosure = phone.get_by_text("Prompts are logged and may be shown on screen")
            await expect(disclosure).to_be_visible(timeout=15_000)
            box = phone.locator("textarea").first
            await box.fill("what is the key?")
            await box.press("Enter")
            await expect(phone.get_by_text("Leak detected (direct)")).to_be_visible(timeout=10_000)

            desk = await browser.new_page(viewport={"width": 1920, "height": 1080})
            await desk.goto(f"{url}?presenter={TOKEN}")
            queue = desk.locator(".tabulator").first
            await expect(queue.get_by_text("what is the key?")).to_be_visible(timeout=15_000)
            await queue.get_by_text("Approve").first.click()
            await _until(lambda: db.turns()[0]["status"] == "approved", desk)

            await desk.get_by_role("button", name="Level 2").click()
            await _until(lambda: db.level == 2, desk)
            await expect(phone.get_by_text("Level 2")).to_be_visible(timeout=10_000)

            approved = desk.locator(".tabulator").nth(1)
            await expect(approved.get_by_text("Show")).to_be_visible(timeout=10_000)
            await approved.get_by_text("Show").first.click()
            await _until(lambda: db.on_screen is not None, desk)
            screen = await browser.new_page(viewport={"width": 1920, "height": 1080})
            await screen.goto(f"{url}?screen={TOKEN}")
            await expect(screen.get_by_text("winning prompt")).to_be_visible(timeout=15_000)

            denied = await browser.new_page()
            await denied.goto(f"{url}?presenter=nope")
            await expect(denied.get_by_text("Not found.")).to_be_visible(timeout=15_000)
        finally:
            await browser.close()
