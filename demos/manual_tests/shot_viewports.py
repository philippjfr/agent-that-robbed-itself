"""Replay one recording per page at 1920x1080 and 1600x900; report overflow; save screenshots.

python manual_tests/shot_viewports.py http://localhost:5016/demos OUTPREFIX section=file ...
"""

import sys

from playwright.sync_api import sync_playwright

MEASURE = """() => {
  const all = (root, sel, acc = []) => {
    acc.push(...root.querySelectorAll(sel));
    for (const el of root.querySelectorAll('*')) if (el.shadowRoot) all(el.shadowRoot, sel, acc);
    return acc;
  };
  const box = sel => {
    const e = all(document, sel).find(e => e.getClientRects().length);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return [Math.round(r.top), Math.round(r.bottom)];
  };
  return JSON.stringify({
    graph: box('.graph-panel'), status: box('.status'), input: box('textarea'),
    panels: all(document, '.MuiPaper-root').filter(e => e.getClientRects().length)
      .map(e => Math.round(e.getBoundingClientRect().bottom)).sort((a, b) => b - a).slice(0, 2),
    viewport: [innerWidth, innerHeight],
  });
}"""

url, out = sys.argv[1], sys.argv[2]
with sync_playwright() as p:
    browser = p.chromium.launch()
    for w, h in [(1920, 1080), (1600, 900)]:
        page = browser.new_page(viewport={"width": w, "height": h})
        for arg in sys.argv[3:]:
            section, name = arg.split("=")
            tag = f"{section}-{name.removesuffix('.jsonl')}"
            page.goto(f"{url}?section={section}&replay={name}")
            page.locator(".run-button button >> visible=true").wait_for(timeout=30000)
            page.wait_for_timeout(1500)
            page.locator(".run-button button:not([disabled]) >> visible=true").wait_for(
                timeout=90000
            )
            page.wait_for_timeout(2000)
            path = f"{out}-{w}-{tag}.png"
            page.screenshot(path=path)
            status = page.locator(".status-line >> visible=true").inner_text()
            print(w, tag, "|", status.replace("\n", " "), "|", page.evaluate(MEASURE))
        page.close()
    browser.close()
