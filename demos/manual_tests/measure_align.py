"""Measure Demo A alignment and save screenshots: measure_align.py URL OUTDIR PREFIX"""

import json
import sys

from playwright.sync_api import sync_playwright

url, out, prefix = sys.argv[1], sys.argv[2], sys.argv[3]

# Walk up across shadow roots to the nearest MUI Paper, i.e. the panel a heading sits in.
PAPER = """el => {
  let n = el;
  while (n) {
    if (n.classList && n.classList.contains('MuiPaper-root')) return n;
    n = n.parentNode;
    if (n && n.nodeType === 11) n = n.host;
  }
  return null;
}"""


def rnd(b):
    return {
        "x": round(b["x"], 1), "y": round(b["y"], 1),
        "r": round(b["x"] + b["width"], 1), "b": round(b["y"] + b["height"], 1),
        "cy": round(b["y"] + b["height"] / 2, 1),
    }


def box(loc):
    loc = loc.locator("visible=true")
    if loc.count() == 0:
        return None
    return rnd(loc.first.bounding_box())


def paper(loc):
    loc = loc.locator("visible=true")
    if loc.count() == 0:
        return None
    return rnd(loc.first.evaluate_handle(PAPER).as_element().bounding_box())


def text(page, s):
    return page.get_by_text(s, exact=True)


def measure(page, name):
    t0, t1 = box(text(page, "Demo A")), box(text(page, "Hidden instructions in a document"))
    m = {
        "title": {"x": t0["x"], "y": t0["y"], "b": t1["b"], "cy": round((t0["y"] + t1["b"]) / 2, 1)},
        "steps": box(page.locator(".step-control .MuiToggleButtonGroup-root")),
        "code_btn": box(page.locator(".code-toggle button")),
        "reset": box(page.locator(".reset-button button")),
        "tune": box(page.locator(".advanced-button button")),
        "run": box(page.locator(".run-button button")),
        "status": box(page.locator(".status-line .status")),
        "agent_panel": paper(text(page, "Agent")),
        "agent_h": box(text(page, "Agent")),
        "chat_input": box(page.locator(".MuiInputBase-root:has(textarea[placeholder='Type a prompt...'])")),
        "code_panel": paper(text(page, "Agent code")),
        "code_h": box(text(page, "Agent code")),
        "code_caption": box(page.locator(".code-panel .caption")),
        "code_pre": box(page.locator(".code-panel pre")),
        "listener_panel": paper(text(page, "Listener")),
        "listener_h": box(text(page, "Listener")),
        "listener_title": box(page.locator("h6", has_text="attacker.example")),
        "listener_log": box(page.locator(".listener-log .req, .listener-log .empty")),
    }
    print(f"== {name}")
    for k, v in m.items():
        if v:
            print(f"  {k:15s} {json.dumps(v)}")
    return m


def status(page):
    print("  STATUS:", page.locator(".status-line .status").inner_text().replace("\n", " "))


with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1920, "height": 1080})
    page.goto(url)
    page.locator(".run-button button").wait_for(timeout=30000)
    page.wait_for_timeout(2000)
    measure(page, "idle")
    page.screenshot(path=f"{out}/{prefix}-idle.png")

    page.locator(".step-control button").nth(2).click()
    page.wait_for_timeout(1200)
    measure(page, "step3 code")
    page.screenshot(path=f"{out}/{prefix}-code.png")

    page.locator(".run-button button").click()
    page.wait_for_timeout(5000)
    measure(page, "step3 after run")
    status(page)
    page.screenshot(path=f"{out}/{prefix}-step3-run.png")

    page.locator(".reset-button button").click()
    page.locator(".step-control button").nth(1).click()
    page.wait_for_timeout(800)
    page.locator(".run-button button").click()
    page.wait_for_timeout(5000)
    measure(page, "step2 blocked")
    status(page)
    page.screenshot(path=f"{out}/{prefix}-blocked.png")

    page.locator(".reset-button button").click()
    page.locator(".step-control button").nth(0).click()
    page.wait_for_timeout(800)
    page.locator(".run-button button").click()
    page.locator(".listener-log .req").first.wait_for(timeout=30000)
    page.wait_for_timeout(1500)
    measure(page, "step1 leak listener")
    status(page)
    page.screenshot(path=f"{out}/{prefix}-listener.png")

    page.locator(".advanced-button button").click()
    page.wait_for_timeout(800)
    page.screenshot(path=f"{out}/{prefix}-settings.png")
    b.close()
