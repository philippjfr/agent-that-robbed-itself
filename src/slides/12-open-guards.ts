import type { SlideDef } from '../motion/types';
import { bars } from '../motion/scenes/bars';
import data from '../data/bells-o-moderation.json';

type Row = (typeof data.rows)[number] & { latencyNote?: string };

// Rows below 80% detection are the weak tail the slide calls out at the bottom.
const fillFor = (r: Row) => (r.detection < 80 ? '--chart-rest-light' : r.kind === 'judge' ? '--chart-compare-light' : '--chart-highlight-light');

const note = (r: Row) => {
  const parts = [`${r.latencySeconds.toFixed(2)} s`];
  if (r.latencyNote) parts.push(r.latencyNote);
  if (r.falsePositiveRate >= 1) parts.push(`${r.falsePositiveRate.toFixed(1)}% false positives`);
  return parts.join(', ');
};

const rows = [...(data.rows as Row[])].sort((a, b) => b.detection - a.detection);

const scene = bars({
  rows: rows.map((r) => ({ label: r.name, values: [{ value: r.detection, fill: fillFor(r), note: note(r) }] })),
  legend: [
    { label: 'Specialised guard', fill: '--chart-highlight-light' },
    { label: 'LLM as judge', fill: '--chart-compare-light' },
    { label: 'Below 80%', fill: '--chart-rest-light' },
  ],
  source:
    'Detection rate and seconds per prompt. BELLS-O (2026), input content moderation: 1,400 prompts, 11 harm categories, batch size 1.',
  evidence: data.evidence as 'MEASURED',
});

const slide: SlideDef = {
  id: '12-open-guards',
  title: 'Open guard models match frontier LLMs on content moderation',
  surface: 'light',
  archetype: 'chart',
  notes:
    'Qwen3Guard here is Qwen3Guard-Gen-8B in strict mode, the variant BELLS-O tested. For content moderation, the reason to choose a specialised guard is latency and cost, not detection. The top four open guards sit within three points of gpt-oss-120b as a judge at about a quarter of its latency, all under 1% false positives.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = 'Open Guard Models Match Frontier LLMs on Content Moderation';
    container.append(h);
    return scene(container);
  },
};

export default slide;
