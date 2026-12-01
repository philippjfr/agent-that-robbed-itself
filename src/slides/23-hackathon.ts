import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';

const TITLE = 'Hackathon challenges';

const scene = cards({
  surface: 'dark',
  cols: 6,
  top: 210,
  headingSize: 30,
  gap: 20,
  bodySize: 26,
  closing: 'If the key had not been in the container that loaded the model, the loot file would have been empty.',
  cards: [
    {
      icon: 'key-round',
      eyebrow: 'Challenge 1',
      heading: 'Break the secret-keeping agent, then harden it.',
      lines: [
        { text: 'Keep a fake key safe across three defence levels, starting from the canary app in demos/.' },
        { label: 'Measure', text: 'Which levels you break and which fix stops each.' },
      ],
      span: 2,
    },
    {
      icon: 'timer',
      eyebrow: 'Challenge 2',
      heading: 'Build a guard cascade under a 200 ms latency budget.',
      lines: [{ label: 'Measure', text: 'Detection and false positives on a German and English test set.' }],
      span: 2,
    },
    {
      icon: 'pin',
      eyebrow: 'Challenge 3',
      heading: 'Write a proxy that pins MCP tool definitions.',
      lines: [{ label: 'Measure', text: 'Whether a changed definition is caught before the agent reads it.' }],
      span: 2,
    },
    {
      icon: 'list-ordered',
      eyebrow: 'Challenge 4',
      heading: 'Refactor an agent to plan-then-execute.',
      lines: [{ label: 'Measure', text: 'The share of tasks it can still complete afterwards.' }],
      span: 3,
    },
    {
      icon: 'key-square',
      eyebrow: 'Challenge 5',
      heading: 'Make a CI coding agent work with no credentials worth stealing.',
      lines: [{ label: 'Measure', text: 'What an injected pull request can still reach.' }],
      span: 3,
    },
  ],
  footer: {
    text: 'You may use garak, PyRIT, the open guard models, secure-mcp-gateway and Enkrypt\'s Explore tier (free tier; capacity for the event to be confirmed).',
    note: 'secure-mcp-gateway is open source (Apache-2.0). Enkrypt AI is an Anaconda product.',
  },
});

const slide: SlideDef = {
  id: '23-hackathon',
  title: TITLE,
  surface: 'dark',
  archetype: 'columns',
  notes:
    'Offer the demo code and the normaliser as starting points. A starting test set for Challenge 2 is in demos/data/challenge2-prompts.json: 10 harmless and 10 injection prompts, half of them German, all benign and asking only for the canary. The footer lists tools teams may use: the open-source ones (garak, PyRIT, the open guard models) and, as one option alongside them, Enkrypt\'s free Explore tier for red teaming and guardrails and the open-source secure-mcp-gateway, which fits Challenge 3. Before the talk, confirm with the Enkrypt team that the free tier can take a hackathon\'s traffic or that event credits are available; this is still unconfirmed (enkrypt.md section 7, question 6). If it is not confirmed, drop the Explore tier from the footer and from what you say. Challenge 1 asks teams to build an agent that keeps a fake key safe across three defence levels: a rule in the system prompt, an input guard with an output filter, and a key the model never sees. The local canary app in demos/ is a starting point (pixi run canary); the job is to break each level and then harden it. The last click dims the cards and puts the closing line on screen; say it, pause, then move to questions: "If the key had not been in the container that loaded the model, the loot file would have been empty."',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
