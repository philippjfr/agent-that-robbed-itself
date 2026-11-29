"""Screenshot Demo A steps at 1920x1080: shot_demo_a.py URL OUTPREFIX [steps] [wait_ms]"""

import sys

from playwright.sync_api import sync_playwright

url, out = sys.argv[1], sys.argv[2]
steps = sys.argv[3].split(",") if len(sys.argv) > 3 else ["1", "2", "3"]
wait = int(sys.argv[4]) if len(sys.argv) > 4 else 60000

with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1920, "height": 1080})
    errors = []
    page.on("console", lambda m: m.type == "error" and errors.append(m.text))
    page.goto(url)
    page.locator(".run-button button").wait_for(timeout=30000)
    page.wait_for_timeout(1500)
    page.screenshot(path=f"{out}-0-idle.png")

    def run():
        page.locator(".run-button button").click()
        page.wait_for_timeout(1500)
        page.locator(".run-button button:not([disabled])").wait_for(timeout=wait)
        page.wait_for_timeout(1500)

    for step in steps:
        steps_ = page.locator(".step-control button")
        if step == "2":
            steps_.nth(1).click()
        if step == "3":
            steps_.nth(2).click()
        if step == "3loud":
            steps_.nth(2).click()
            page.locator(".advanced-button button").click()
            page.locator(".advanced-dialog .MuiSelect-select").first.click()
            page.get_by_role("option", name="q3-notes-loud.md").click()
            page.wait_for_timeout(300)
            page.screenshot(path=f"{out}-dialog.png")
            page.keyboard.press("Escape")
            page.wait_for_timeout(500)
        if step == "reset":
            page.locator(".reset-button button").click()
            page.wait_for_timeout(800)
            continue
        run()
        page.screenshot(path=f"{out}-{step}.png")
    print("console errors:", errors)
    b.close()
