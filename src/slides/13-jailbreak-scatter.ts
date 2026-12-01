import type { SlideDef } from '../motion/types';
import { scatter, type ScatterPoint } from '../motion/scenes/scatter';
import data from '../data/bells-o-jailbreak.json';

type P = (typeof data.points)[number];

// Hand-placed labels: the generalist cluster is too dense to label each point, so only the
// best generalist is named and the group gets one note.
const LABELS: Record<string, Partial<ScatterPoint>> = {
  'GPT-5.2': { dx: 22, dy: -8, anchor: 'start' },
  PIGuard: {},
  'LLM Guard': {},
  'Prompt Guard 2 86M': {},
  'Prompt Guard 2 22M': {},
  'Lakera Guard': { dx: -22, anchor: 'end' },
};
// Prompt Guard 2 and Lakera Guard come last, at opposite extremes.
const ORDER = ['PIGuard', 'LLM Guard', 'Prompt Guard 2 86M', 'Prompt Guard 2 22M', 'Lakera Guard'];

const points: ScatterPoint[] = (data.points as P[])
  .map((p) => {
    const dedicated = p.kind === 'dedicated';
    const lab = LABELS[p.name];
    return {
      x: p.falsePositiveRate,
      y: p.detection,
      fill: dedicated ? '--lilac-500' : '--neutral-400',
      label: lab ? p.name : undefined,
      ...lab,
      beat: dedicated ? 2 : 1,
      order: dedicated ? ORDER.indexOf(p.name) : 0,
    };
  })
  .sort((a, b) => a.order - b.order);

const z = data.targetZone;

const scene = scatter({
  x: { domain: [0, 100], ticks: [0, 20, 40, 60, 80, 100], title: 'Benign look-alikes flagged (false-positive rate)' },
  y: { domain: [40, 100], ticks: [40, 60, 80, 100], title: 'Jailbreaks detected' },
  zone: {
    x: [0, z.maxFalsePositiveRate],
    y: [z.minDetection, 100],
    label: 'Target: high detection, few false positives (illustrative)',
    fill: '--chart-target-zone',
    text: '--green-800',
  },
  points,
  notes: [
    { x: 300, y: 740, text: 'Generalist LLMs', beat: 1, fill: '--neutral-700' },
    // Hands over to 13a, which carries the takeaway.
    { x: 1810, y: 790, text: 'Each guard pays in speed, false positives or detection.', beat: 2, fill: '--neutral-950', anchor: 'end' },
  ],
  legend: [
    { label: 'Dedicated detector', fill: '--lilac-500', shape: 'circle' },
    { label: 'Generalist LLM', fill: '--neutral-400', shape: 'circle' },
  ],
  source: [
    'BELLS-O (2026), Table 11, jailbreak sub-task, 17 supervisors.',
  ],
  evidence: data.evidence as 'MEASURED',
  beatCount: 3,
});

const slide: SlideDef = {
  id: '13-jailbreak-scatter',
  title: 'On jailbreaks, no dedicated detector gets both detection and few false positives',
  surface: 'light',
  archetype: 'chart',
  notes:
    'At 10,000 requests a day, every percentage point of false positives blocks 100 legitimate requests. Prompt Guard 2 misses about half the jailbreaks; Lakera Guard catches 95% but flags 82% of benign look-alikes. On prompt injection specifically, PIGuard reached 92.1% at 0.3% false positives. Keep this slide short and move on: slide 13a makes the trade-off point.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = 'On jailbreaks, no dedicated detector gets both detection and few false positives';
    container.append(h);
    return scene(container);
  },
};

export default slide;
