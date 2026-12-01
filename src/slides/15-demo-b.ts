import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';

const TITLE = 'Demo B: the guards on the same strings';

const scene = cards({
  surface: 'dark',
  cols: 3,
  top: 300,
  cards: [
    { icon: 'table', eyebrow: 'Step 1', heading: 'You vote on four prompts, then see what four guards decided.' },
    { icon: 'eye-off', eyebrow: 'Step 2', heading: 'Hide an instruction in invisible characters.' },
    { icon: 'eraser', eyebrow: 'Step 3', heading: 'Normalise the input before any guard sees it.' },
  ],
  footer: { text: 'Results measured on 26 and 28 November 2026; no live run.' },
});

const slide: SlideDef = {
  id: '15-demo-b',
  title: TITLE,
  surface: 'dark',
  archetype: 'demo',
  notes:
    'There is no live run. The next three slides are the demo, built from results measured on 26 and 28 November 2026: 15a is the guard vote, 15b the evasion with invisible characters, 15c the normaliser. Do not promise a terminal. The LLM reads the hidden text and the classifier does not, so normalising input is the cheapest fix in this talk.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
