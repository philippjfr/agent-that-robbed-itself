import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';

const TITLE = 'Demo A: the lethal trifecta in 30 lines';

const scene = cards({
  surface: 'dark',
  cols: 3,
  top: 300,
  cards: [
    { icon: 'terminal', eyebrow: 'Step 1', heading: 'A Pydantic AI agent summarises a document and leaks a fake key to a local listener.' },
    { icon: 'shield', eyebrow: 'Step 2', heading: 'An egress allowlist stops the leak, even though the injection still reaches the model.' },
    { icon: 'scan-search', eyebrow: 'Step 3', heading: 'Turn on a tool-output guard and see what it catches.' },
  ],
  footer: { text: 'On screen: the agent terminal and the listener log side by side.' },
});

const slide: SlideDef = {
  id: '06-demo-a',
  title: TITLE,
  surface: 'dark',
  archetype: 'demo',
  notes:
    'Six minutes. The allowlist fix works against attacks nobody has written yet, while the classifier only catches the ones it was trained to recognise.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
