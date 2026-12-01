"""Screenshot the Design page idle, with code, and after a run, at 1920x1080.

python manual_tests/shot_design.py URL OUTPREFIX [wait_ms]
"""

import sys

from playwright.sync_api import sync_playwright

url, out = sys.argv[1], sys.argv[2]
wait = int(sys.argv[3]) if len(sys.argv) > 3 else 90000


def shot(page, name):
    page.screenshot(path=f"{out}-{name}.png")
    print(name, "|", page.locator(".status-line >> visible=true").inner_text().replace("\n", " "))


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    errors = []
    page.on("console", lambda m: m.type == "error" and errors.append(m.text))

    def visible(selector):
        return page.locator(f"{selector} >> visible=true")

    page.goto(f"{url}?section=design")
    visible(".run-button button").wait_for(timeout=30000)
    page.wait_for_timeout(2500)
    shot(page, "design-0-idle")
    visible(".code-toggle button").click()
    page.wait_for_timeout(800)
    shot(page, "design-1-code")
    visible(".code-toggle button").click()
    visible(".run-button button").click()
    page.wait_for_timeout(1500)
    visible(".run-button button:not([disabled])").wait_for(timeout=wait)
    page.wait_for_timeout(1500)
    shot(page, "design-2-run")
    print("console errors:", errors)
    browser.close()
