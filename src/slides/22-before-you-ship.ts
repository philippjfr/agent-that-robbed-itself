import type { SlideDef } from '../motion/types';
import { checklist } from '../motion/scenes/checklist';

const scene = checklist({
  surface: 'light',
  y0: 290,
  rowGap: 98,
  items: [
    'Count the trifecta in every session.',
    'Give tools the least privilege and per-task credentials.',
    'Pin MCP servers and their tool definitions.',
    'Put an egress allowlist in front of the agent.',
    'Normalise and classify untrusted text and outbound tool calls.',
    "Log every tool call, and test that one action revokes the agent's credentials and network access.",
  ],
  footer:
    "The EU Cyber Resilience Act's reporting duty has applied since 11 September 2026, and the AI Act's robustness requirements apply from 2 December 2027 for stand-alone high-risk systems (Annex III) and from 2 August 2028 for high-risk AI in regulated products (Annex I).",
});

const slide: SlideDef = {
  id: '22-before-you-ship',
  title: 'Before you ship an agent',
  surface: 'light',
  archetype: 'checklist',
  notes:
    'The checklist is the slide people photograph, so keep it readable from the back of the room. On item 5, roll out any guard the same way: run it in logging-only mode first, measure false positives on your own traffic, then warn, then block.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = 'Before you ship an agent';
    container.append(h);
    return scene(container);
  },
};

export default slide;
