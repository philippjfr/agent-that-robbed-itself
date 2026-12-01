"""Screenshot every page of apps/demos.py in every state at 1920x1080.

    python manual_tests/shot_demos.py URL OUTPREFIX [wait_ms]

Writes OUTPREFIX-<section>-<state>.png. Against the real model, Detect runs
are spaced by the page itself (10 s minimum for Enkrypt).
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

    def run(name):
        visible(".run-button button").click()
        page.wait_for_timeout(1500)
        visible(".run-button button:not([disabled])").wait_for(timeout=wait)
        page.wait_for_timeout(1500)
        shot(page, name)

    page.goto(f"{url}?section=problem")
    visible(".run-button button").wait_for(timeout=30000)
    page.wait_for_timeout(2500)
    shot(page, "problem-0-idle")
    visible(".code-toggle button").click()
    page.wait_for_timeout(800)
    shot(page, "problem-1-code")
    visible(".code-toggle button").click()
    run("problem-2-run")

    visible(".section-nav button").nth(1).click()
    page.wait_for_timeout(2000)
    shot(page, "detect-0-idle")
    visible(".code-toggle button").click()
    page.wait_for_timeout(800)
    shot(page, "detect-1-code")
    visible(".code-toggle button").click()
    run("detect-2-polite")
    visible(".step-control button").nth(1).click()
    page.wait_for_timeout(800)
    shot(page, "detect-3-loud-code")
    run("detect-4-loud")

    for i, name in ((2, "contain"), (3, "design")):
        visible(".section-nav button").nth(i).click()
        page.wait_for_timeout(1500)
        shot(page, f"{name}-0-placeholder")
    print("console errors:", errors)
    browser.close()
