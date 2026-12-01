import { openDeck } from './_server';
const s = await openDeck('?instant');
try {
  const rows = await s.page.evaluate(() => window.__deck.slides.map((d, i) => [d.id, window.__deck.beatCount(i)] as [string, number]));
  let main = 0, beats = 0, past = false;
  for (const [id, b] of rows) { console.log(id, b); if (!past) { main++; beats += b; } if (id === '24-questions') past = true; }
  console.log(`main path: ${main} slides, ${beats} beats; total ${rows.length} slides`);
} finally { await s.close(); }
