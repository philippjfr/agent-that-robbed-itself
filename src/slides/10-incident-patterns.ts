import type { SlideDef } from '../motion/types';
import { timeline } from '../motion/scenes/timeline';
import data from '../data/incidents-2026.json';

const COLORS: Record<string, string> = {
  'untrusted-text': '--lilac-500',
  infrastructure: '--green-600',
  'in-scope': '--lilac-800',
};
const patterns = data.patterns as Record<string, string>;

const scene = timeline({
  surface: 'light',
  start: '2026-01-01',
  end: '2026-11-30',
  axisY: 450,
  highlight: true,
  // Entries marked confirm have no confirmed pattern yet, so they stay neutral.
  events: data.events.map((e) => ({ date: e.date, label: e.label, group: 'confirm' in e && e.confirm ? null : e.pattern })),
  groups: Object.fromEntries(Object.entries(patterns).map(([k, s]) => [k, { color: COLORS[k], sentence: `${s}.` }])),
  neutralLabel: 'Grey: pattern not yet assigned.',
});

const slide: SlideDef = {
  id: '10-incident-patterns',
  title: 'Three patterns from the 2026 incidents',
  surface: 'light',
  archetype: 'timeline',
  notes:
    'Pick one incident per pattern to describe in a sentence; the rest stay on the slide for reference. Then canary check-in 1: show how many sessions extracted the canary at level 1 and say that a rule in the system prompt is the weakest control in this talk.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = 'Three patterns from the 2026 incidents';
    container.append(h);
    return scene(container);
  },
};

export default slide;
