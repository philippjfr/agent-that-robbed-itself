import { openDeck } from '../scripts/_server';
const s = await openDeck('?instant');
try {
  await s.page.evaluate(() => window.__deck.goTo(0, 0, true));
  console.log('duration', await s.page.evaluate(() => window.__deck.duration()));
  for (const t of [0.15, 0.4, 0.7, 1.0]) {
    await s.page.evaluate((t) => window.__deck.seek(t), t);
    await s.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await s.page.screenshot({ path: `out/shots/01-mid-${t}.png` });
  }
} finally { await s.close(); }
