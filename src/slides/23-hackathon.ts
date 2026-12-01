import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';

const TITLE = 'Hackathon challenges';

const scene = cards({
  surface: 'dark',
  cols: 4,
  top: 210,
  headingSize: 30,
  gap: 20,
  bodySize: 26,
  closing: 'If the key had not been in the container that loaded the model, the loot file would have been empty.',
  cards: [
    {
      icon: 'timer',
      eyebrow: 'Challenge 1',
      heading: 'Build a guard cascade under a 200 ms latency budget.',
      lines: [{ label: 'Measure', text: 'Detection and false positives on a German and English test set.' }],
      span: 1,
    },
    {
      icon: 'pin',
      eyebrow: 'Challenge 2',
      heading: 'Write a proxy that pins MCP tool definitions.',
      lines: [{ label: 'Measure', text: 'Whether a changed definition is caught before the agent reads it.' }],
      span: 1,
    },
    {
      icon: 'list-ordered',
      eyebrow: 'Challenge 3',
      heading: 'Refactor an agent to plan-then-execute.',
      lines: [{ label: 'Measure', text: 'The share of tasks it can still complete afterwards.' }],
      span: 1,
    },
    {
      icon: 'key-square',
      eyebrow: 'Challenge 4',
      heading: 'Make a CI coding agent work with no credentials worth stealing.',
      lines: [{ label: 'Measure', text: 'What an injected pull request can still reach.' }],
      span: 1,
    },
  ],
  footer: {
    text: 'You may use garak, PyRIT, the open guard models and secure-mcp-gateway.',
    note: 'secure-mcp-gateway is open source (Apache-2.0).',
  },
});

const slide: SlideDef = {
  id: '23-hackathon',
  title: TITLE,
  surface: 'dark',
  archetype: 'columns',
  notes:
    'Offer the demo code and the normaliser as starting points. A starting test set for Challenge 1 is in demos/data/challenge2-prompts.json: 10 harmless and 10 injection prompts, half of them German, all benign and asking only for the canary. The footer lists tools teams may use: garak, PyRIT, the open guard models and the open-source secure-mcp-gateway, which fits Challenge 2. The last click dims the cards and puts the closing line on screen; say it, pause, then move to questions: "If the key had not been in the container that loaded the model, the loot file would have been empty."',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
