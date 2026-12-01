import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';

const TITLE = 'A minimal process sandbox takes away what an injection can reach';

const scene = cards({
  surface: 'dark',
  cols: 2,
  top: 290,
  gap: 32,
  cards: [
    {
      icon: 'box',
      eyebrow: 'Minimal process sandbox',
      heading: 'What it does',
      lines: [
        { label: 'Empty environment', text: 'The tool process starts with no inherited variables, so there are no keys to read.' },
        { label: 'Temporary working directory', text: 'The code sees a fresh directory, not your home directory or the repository.' },
        { label: 'No network, or allowlisted egress', text: 'Nothing leaves except to the hosts the task needs.' },
      ],
    },
    {
      icon: 'triangle-alert',
      eyebrow: 'Limits',
      heading: 'What it does not stop',
      lines: [
        { label: 'Misuse of what you pass in', text: 'A secret handed to the tool on purpose is still inside the box.' },
        { label: 'Allowed channels', text: 'Data can still leave through a host on the allowlist.' },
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
    'Containment assumes the injection succeeds and limits what it can reach. The demo uses a minimal process sandbox: a subprocess with an empty environment, a temporary working directory and either no network or only the allowlisted path. I call it minimal because it is a few lines of Python, not a security product. In production use containers with no secrets mounted, gVisor or Firecracker microVMs for code the agent writes or downloads, and network policy that denies egress by default. The caveat is on the slide: in July, OpenAI\'s evaluation agents escaped their sandbox through a shared Artifactory service, found exposed credentials and ran code on 41 Hugging Face production workers (REPORTED, OWASP Q3 2026 roundup and OpenAI). A sandbox is only as tight as the services it shares with the outside.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
