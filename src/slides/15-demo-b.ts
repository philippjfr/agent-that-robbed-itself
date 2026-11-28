import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';

const TITLE = 'Demo B: the guardrail bake-off and the emoji trick';

const scene = cards({
  surface: 'dark',
  cols: 3,
  top: 300,
  cards: [
    { icon: 'table', eyebrow: 'Step 1', heading: '30 prompts go through Prompt Guard 2, PIGuard, Qwen3Guard-Gen-0.6B and Enkrypt.' },
    { icon: 'eye-off', eyebrow: 'Step 2', heading: 'The same injections are hidden with emoji smuggling and Unicode tags.' },
    { icon: 'eraser', eyebrow: 'Step 3', heading: 'A short normaliser strips invisible characters before classification.' },
  ],
  footer: { text: 'On screen: a live terminal, then the results table and the normaliser code.' },
});

const slide: SlideDef = {
  id: '15-demo-b',
  title: TITLE,
  surface: 'dark',
  archetype: 'demo',
  notes:
    'Eight minutes, including the guard vote before the results table. The LLM reads the hidden text and the classifier does not, so normalising input is the cheapest fix in this talk. Then canary check-in 2: show how many sessions beat level 2 and an approved example.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
