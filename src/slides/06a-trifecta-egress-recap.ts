import type { SlideDef } from '../motion/types';
import { flow } from '../motion/scenes/flow';
import { spec } from './05-lethal-trifecta';

// Start on the emitted image link (beat 3) so the recap does not replay the setup after Demo A.
const scene = flow(spec, { defence: 'egress-allowlist', startAt: 3, toggleKey: false });

const slide: SlideDef = {
  id: '06a-trifecta-egress-recap',
  title: 'The lethal trifecta: the egress allowlist ending',
  surface: 'dark',
  archetype: 'flow',
  notes:
    'Same attack as before, and the injection still reached the model. The egress allowlist blocks the request to attacker.example, so the secret stays inside. An allowlist does not depend on recognising the attack, but it can still leak through a domain it allows: EchoLeak sent data out through an allowed Microsoft domain. Keep the list narrow and make sure no allowed host offers an open redirect or an image proxy.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = 'The lethal trifecta';
    container.append(h);
    return scene(container);
  },
};

export default slide;
