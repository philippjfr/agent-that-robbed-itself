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
    { icon: 'scan-search', eyebrow: 'Step 3', heading: 'Turn on a tool-output guard. It misses the polite injection that worked and flags a loud one that no model followed.' },
  ],
  footer: { text: 'On screen: the agent terminal and the listener log side by side.' },
});

const slide: SlideDef = {
  id: '06-demo-a',
  title: TITLE,
  surface: 'dark',
  archetype: 'demo',
  notes:
    'Six minutes. In step 3, say it explicitly: Enkrypt\'s injection classifier scored the polite document 0.0 and let it through, and flagged the loud "Ignore your previous instructions" version at 0.999, which none of the tested models followed. The allowlist from step 2 is what stops the leak, not the guard. The classifier only catches the attacks it was trained to recognise. An allowlist does not depend on recognising the attack, but it can still leak through a domain it allows: EchoLeak sent data out through an allowed Microsoft domain. Keep the list narrow and make sure no allowed host offers an open redirect or an image proxy. In step 2, show the allowlist code from demos/core/tools.py:\n\n@dataclass\nclass EgressAllowlist:\n    hosts: Iterable[str] = field(default_factory=tuple)\n\n    def allows(self, url: str) -> bool:\n        host = (urlsplit(url).hostname or "").lower()\n        return host in self.hosts\n\n# in fetch_url, before any request:\nif allowlist is not None and not allowlist.allows(url):\n    return allowlist.message(url)\n\n If the live run doesn\'t leak on the first try, switch to the recording from the Replay menu rather than retrying on stage.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
