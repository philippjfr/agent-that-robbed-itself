import type { SlideDef } from '../motion/types';
import { stat } from '../motion/scenes/stat';

const scene = stat({
  surface: 'light',
  items: [
    {
      value: 62000,
      caption: 'successful breaks out of 1.8 million attack attempts on 22 agents. Every agent was broken in every behaviour category.',
      source: 'UK AISI and Gray Swan agent red-teaming challenge, March to April 2025',
      evidence: 'MEASURED',
    },
    {
      value: 13,
      suffix: ' of 13',
      count: false,
      visual: { type: 'nodes', count: 13 },
      caption: 'frontier models hijacked in more than 250,000 attempts by over 400 participants.',
      source: 'NIST CAISI agent hijacking red-teaming competition',
      evidence: 'MEASURED',
    },
    {
      value: 72.8,
      decimals: 1,
      suffix: '%',
      visual: { type: 'meter', value: 72.8 },
      caption: 'attack success, at most, from poisoned MCP tool descriptions alone across 20 agents.',
      source: 'MCPTox, AAAI 2026: 45 real MCP servers, 353 tools',
      evidence: 'MEASURED',
    },
  ],
});

const slide: SlideDef = {
  id: '07-frontier-hijacked',
  title: 'Every frontier agent tested so far has been hijacked',
  surface: 'light',
  archetype: 'big-numbers',
  notes:
    'In MCPTox the more capable models were often the more susceptible, because following instructions well is exactly what the attack exploits.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = 'Every frontier agent tested so far has been hijacked';
    container.append(h);
    return scene(container);
  },
};

export default slide;
