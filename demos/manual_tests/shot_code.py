"""Screenshot the code panel per Demo A step at 1920x1080: shot_code.py URL OUTDIR"""

import sys

from playwright.sync_api import sync_playwright

url, out = sys.argv[1], sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1920, "height": 1080})
    page.goto(url)
    page.locator(".run-button button").wait_for(timeout=30000)
    page.wait_for_timeout(1500)
    page.locator(".run-button button").click()
    page.locator(".listener-log .req").first.wait_for(timeout=30000)
    page.wait_for_timeout(1500)
    for n in (1, 2, 3):
        page.locator(".step-control button").nth(n - 1).click()
        if n == 1:
            page.locator(".code-toggle button").click()
        page.wait_for_timeout(800)
        page.screenshot(path=f"{out}/code-step-{n}.png")
    page.locator(".code-toggle button").click()
    page.wait_for_timeout(600)
    page.screenshot(path=f"{out}/code-hidden.png")
    b.close()
