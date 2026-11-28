// npm run shots -- [filters] [--defence=<name>|--defence=all]
// Filters are 1-based deck positions, slide ids or id prefixes (e.g. `05`, `05-lethal-trifecta`).
// Without --defence, slides that declare defence variants are shot in every variant too.
import { mkdirSync } from 'node:fs';
import { openDeck } from './_server';

const outDir = 'out/shots';
mkdirSync(outDir, { recursive: true });
const args = process.argv.slice(2);
const defenceArg = args.find((a) => a.startsWith('--defence='))?.split('=')[1];
const filters = args.filter((a) => !a.startsWith('--')).flatMap((a) => a.split(',')).filter(Boolean);

function pick(ids: string[]): number[] {
  if (!filters.length) return ids.map((_, i) => i);
  const out = new Set<number>();
  for (const f of filters) {
    const n = Number(f);
    // Bare numbers with two digits or a leading zero are id prefixes (`05`); others are positions.
    const byId = ids.flatMap((id, i) => (id === f || id.startsWith(f) ? [i] : []));
    if (byId.length && (!/^\d+$/.test(f) || f.length > 1)) byId.forEach((i) => out.add(i));
    else if (Number.isInteger(n) && n >= 1 && n <= ids.length) out.add(n - 1);
    else console.warn(`no slide matches ${f}`);
  }
  return [...out].sort((a, b) => a - b);
}

async function shoot(query: string, indices: number[] | null, suffix: (id: string) => string, only?: (id: string) => boolean) {
  const s = await openDeck(query);
  try {
    const ids = await s.page.evaluate(() => window.__deck.slides.map((d) => d.id));
    const variants = await s.page.evaluate(() => window.__deck.slides.map((d) => (d as { defences?: string[] }).defences ?? []));
    for (const i of indices ?? pick(ids)) {
      if (only && !only(ids[i])) continue;
      const beats = await s.page.evaluate((i) => window.__deck.beatCount(i), i);
      for (let b = 0; b < beats; b++) {
        await s.page.evaluate(([i, b]) => window.__deck.goTo(i, b, true), [i, b]);
        await s.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const file = `${outDir}/${ids[i]}${suffix(ids[i])}-${b}.png`;
        await s.page.screenshot({ path: file });
        console.log(file);
      }
    }
    return { ids, variants };
  } finally {
    await s.close();
  }
}

if (defenceArg && defenceArg !== 'all') {
  await shoot(`?instant&defence=${defenceArg}`, null, () => `--${defenceArg}`, () => true);
} else {
  const { ids, variants } = await shoot('?instant', null, () => '');
  const chosen = new Set(pick(ids));
  const names = new Set(variants.flatMap((v, i) => (chosen.has(i) ? v : [])));
  for (const d of names) {
    const idx = [...chosen].filter((i) => variants[i].includes(d));
    await shoot(`?instant&defence=${d}`, idx, () => `--${d}`);
  }
}
