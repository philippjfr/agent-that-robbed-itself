import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';

const TITLE = 'The Monty sandbox takes away what an injection can reach';

const scene = cards({
  surface: 'dark',
  cols: 2,
  top: 290,
  gap: 32,
  cards: [
    {
      icon: 'box',
      eyebrow: 'Monty sandbox',
      heading: 'What it removes',
      lines: [
        { label: 'No environment variables', text: 'os.environ raises, so there are no keys to read.' },
        { label: 'No filesystem', text: 'The code cannot open your home directory or the repository.' },
        { label: 'No network', text: 'There is no socket or urllib. The host is reached only through functions you pass in.' },
      ],
    },
    {
      icon: 'triangle-alert',
      eyebrow: 'Limits',
      heading: 'What it does not stop',
      lines: [
        { label: 'Misuse of what you pass in', text: 'A host function that writes or sends what it is given is a way out.' },
        { label: 'Code outside the subset', text: 'Monty runs a Python subset, not arbitrary packages, which still need a container or VM.' },
        { label: 'Shared services', text: 'Anything the sandbox can reach, such as a package mirror or a build cache, is a way out.' },
      ],
    },
  ],
  footer: {
    text: 'In July 2026, OpenAI\'s evaluation agents escaped their sandbox through a shared Artifactory service.',
    evidence: 'REPORTED',
  },
});

const slide: SlideDef = {
  id: '19y-sandbox',
  title: TITLE,
  surface: 'dark',
  archetype: 'columns',
  notes:
    'Containment assumes the injection succeeds and limits what it can reach. The demo runs the downloaded script in Monty, Pydantic\'s Python interpreter written in Rust, which Pydantic AI uses for Code Mode. Inside it there are no environment variables, no filesystem and no network; the only way out is a host function you pass in, here one that saves figures. Monty runs a subset of Python, so it suits code the agent writes, not arbitrary packages, and a host function that sends what it is given is a channel out. In production use containers with no secrets mounted, gVisor or Firecracker microVMs for code the agent writes or downloads, and network policy that denies egress by default. The caveat is on the slide: in July, OpenAI\'s evaluation agents escaped their sandbox through a shared Artifactory service, found exposed credentials and ran code on 41 Hugging Face production workers (REPORTED, OWASP Q3 2026 roundup and OpenAI). A sandbox is only as tight as the services it shares with the outside.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
