import type { SlideDef } from '../motion/types';
import { stat } from '../motion/scenes/stat';

const TITLE = 'Breached organisations report the same thing';
const SOURCE = 'IBM Cost of a Data Breach 2026: 602 breached organisations, March 2025 to February 2026';

const scene = stat({
  surface: 'light',
  items: [
    {
      value: 1,
      suffix: ' in 4',
      count: false,
      caption: 'malicious breaches was AI-enabled, up 56%, costing USD 6 million on average.',
      source: SOURCE,
      evidence: 'SURVEY',
    },
    {
      value: 20,
      prefix: '>',
      suffix: '%',
      caption: 'reported a breach of their own AI models or applications, up from 13%.',
      source: SOURCE,
      evidence: 'SURVEY',
    },
    {
      kind: 'list',
      heading: 'Most common causes',
      rows: ['Compromised APIs or plug-ins: 27%', 'Cloud misconfiguration: 27%'],
      source: SOURCE,
      evidence: 'SURVEY',
    },
  ],
});

const slide: SlideDef = {
  id: '09-breached-orgs',
  title: TITLE,
  surface: 'light',
  archetype: 'big-numbers',
  notes:
    'These figures describe breached organisations only, not the market as a whole. The causes are ordinary security failures around the model, which is good news, because the fixes are ones engineers already know.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
