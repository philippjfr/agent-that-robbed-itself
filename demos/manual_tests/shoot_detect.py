"""Screenshot both Detect steps on a running server (live runs). Usage: shoot_detect.py URL"""

import asyncio
import sys

from playwright.async_api import async_playwright, expect


async def main(url):
    async with async_playwright() as p:
        b = await p.chromium.launch()
        page = await b.new_page(viewport={"width": 1920, "height": 1080})
        await page.goto(url)
        await page.locator(".section-nav button").nth(1).click()
        run = page.locator(".run-button button")
        status = page.locator(".status-line .status.block")
        for i, name in enumerate(["detect-1-injection", "detect-2-secrets"]):
            await page.locator(".step-control button").nth(i).click()
            await page.wait_for_timeout(800)
            await run.click()
            await expect(status).to_contain_text("BLOCKED", timeout=60000)
            await page.wait_for_timeout(1500)
            await page.screenshot(path=f"screenshots/{name}.png")
            code = page.locator("text=Code").first
            await code.click()
            await page.wait_for_timeout(800)
            await page.screenshot(path=f"screenshots/{name}-code.png")
            await code.click()
            await page.wait_for_timeout(11000)
        await b.close()


asyncio.run(main(sys.argv[1]))
