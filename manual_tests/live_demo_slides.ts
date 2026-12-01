// Screenshots each live-demo slide against the running app on :5006 and checks clicker forwarding.
// npx tsx manual_tests/live_demo_slides.ts   (needs the deck dev server on :5173 and pixi run demos)
import { chromium } from 'playwright';

const DECK = 'http://localhost:5173/';
const OUT = '/var/folders/81/9d2sn7gj4xxdrx6c82qg9g6r0000gp/T/kilo/live';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
  await page.goto(DECK);
  await page.waitForFunction(() => !!window.__deck);
  const ids = await page.evaluate(() => window.__deck.slides.map((s) => s.id));
  for (const id of ids.filter((x) => x.endsWith('-live'))) {
    const i = ids.indexOf(id);
    await page.evaluate((n) => window.__deck.goTo(n, 0, true), i);
    const frame = page.frameLocator(`.live-demo--shown iframe`);
    // Bokeh has connected once a Panel root has rendered content.
    await frame.locator('.bk-panel-models-layout-Column, .MuiBox-root').first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(4000);
    const ws = await page.frames().find((f) => f.url().includes(`section=`))?.evaluate(() => {
      const d = (window as any).Bokeh?.documents?.[0];
      return d ? 'document ok' : 'no document';
    });
    await page.screenshot({ path: `${OUT}/${id}.png` });
    console.log(id, ws);
  }
  // Clicker forwarding: click inside the last live iframe, then press PageDown and PageUp.
  const before = await page.evaluate(() => location.hash);
  await page.mouse.click(1880, 160);
  const focusedInFrame = await page.evaluate(() => document.activeElement?.tagName);
  await page.keyboard.press('PageDown');
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => location.hash);
  console.log(`focus=${focusedInFrame} before=${before} after PageDown=${after}`);
  // Back onto the live slide, focus the iframe again and step back with PageUp.
  await page.keyboard.press('PageUp');
  await page.waitForTimeout(300);
  await page.mouse.click(1880, 160);
  await page.keyboard.press('PageUp');
  await page.waitForTimeout(500);
  console.log('after PageUp from inside iframe:', await page.evaluate(() => location.hash));
} finally {
  await browser.close();
}
