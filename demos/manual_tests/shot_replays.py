"""Screenshot each recording replayed: shot_replays.py URL OUTPREFIX section=file ..."""

import sys

from playwright.sync_api import sync_playwright

url, out = sys.argv[1], sys.argv[2]
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    for arg in sys.argv[3:]:
        section, name = arg.split("=")
        page.goto(f"{url}?section={section}&replay={name}")
        page.locator(".run-button button >> visible=true").wait_for(timeout=30000)
        page.wait_for_timeout(1500)
        page.locator(".run-button button:not([disabled]) >> visible=true").wait_for(timeout=60000)
        page.wait_for_timeout(1500)
        page.screenshot(path=f"{out}-{section}-{name.removesuffix('.jsonl')}.png")
        status = page.locator(".status-line >> visible=true").inner_text()
        print(arg, "|", status.replace("\n", " "))
    browser.close()
