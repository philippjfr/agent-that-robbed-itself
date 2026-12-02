import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';

const TITLE = 'How this talk works';

const scene = cards({
  surface: 'dark',
  cols: 5,
  top: 250,
  gap: 20,
  headingSize: 28,
  bodySize: 24,
  cards: [
    { icon: 'triangle-alert', heading: 'The problem', lines: [{ text: 'Why models follow instructions hidden in data.' }] },
    { icon: 'map', heading: 'Where it shows up', lines: [{ text: '2026 incidents, MCP and CI.' }] },
    { icon: 'scan-search', heading: 'Detect', lines: [{ text: 'Guard models and what they miss.' }] },
    { icon: 'box', heading: 'Contain', lines: [{ text: 'Sandboxes that limit the damage.' }] },
    { icon: 'git-branch', heading: 'Design', lines: [{ text: 'Architectures with no slot for the attack.' }] },
    {
      icon: 'play',
      eyebrow: 'Built for this talk',
      heading: 'Four live demos on a real model',
      lines: [{ text: 'One agent and one document throughout, with a fake key and a local listener.' }],
      span: 3,
    },
    {
      icon: 'flask-conical',
      eyebrow: 'Measured myself',
      heading: 'Guard models on the same strings',
      lines: [{ text: 'Four guards, 33 harmless prompts and three attacks.' }],
      span: 2,
    },
  ],
});

const slide: SlideDef = {
  id: '01b-agenda',
  title: TITLE,
  surface: 'dark',
  archetype: 'columns',
  notes:
    'About 45 seconds. Five parts: the problem, where it shows up, then three mitigations from weakest to strongest, detect, contain and design. Each part ends with a live demo. I built the demos for this talk: the same summariser agent and the same document all the way through, on gpt-4.1-mini, leaking a fake key to a listener on this laptop. Every guard number marked MEASURED is from my own runs: four guard models on the same strings, 33 harmless prompts plus an email injection, a hidden-character prompt and a multi-turn split. Everything else carries a tag saying where it comes from.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
