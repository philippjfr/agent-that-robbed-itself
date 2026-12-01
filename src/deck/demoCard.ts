import type { SlideDef } from '../motion/types';
import { cards, type Card } from '../motion/scenes/cards';

const FOOTER = 'Live in demos/apps/demos.py, one page per section. If the live run fails, the code is in the repository.';

/** Demo title card: three step cards and the shared footer pointing at the demo app page. */
export function demoCard(o: { id: string; title: string; page: string; steps: [Card, Card, Card]; notes: string; footer?: string }): SlideDef {
  const scene = cards({
    surface: 'dark',
    cols: 3,
    top: 300,
    cards: o.steps.map((s, i) => ({ eyebrow: `Step ${i + 1}`, ...s })),
    footer: { text: o.footer ?? `On screen: the ${o.page} page of the demo app.`, note: FOOTER },
  });
  return {
    id: o.id,
    title: o.title,
    surface: 'dark',
    archetype: 'demo',
    notes: o.notes,
    mount(container) {
      const h = document.createElement('h1');
      h.className = 'slide-title';
      h.textContent = o.title;
      container.append(h);
      return scene(container);
    },
  };
}
