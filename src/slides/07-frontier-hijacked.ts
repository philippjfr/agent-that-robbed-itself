import type { SlideDef } from '../motion/types';
import { stat } from '../motion/scenes/stat';

const scene = stat({
  surface: 'light',
  items: [
    {
      value: 62000,
      date: 'March to April 2025',
      caption: 'successful breaks in a red-teaming challenge, out of 1.8 million attempts on 22 agents. Every agent was broken at least once in every behaviour category.',
      source: 'UK AISI and Gray Swan agent red-teaming challenge, March to April 2025',
      evidence: 'MEASURED',
    },
    {
      value: 13,
      date: 'Published March 2026',
      suffix: ' of 13',
      count: false,
      visual: { type: 'nodes', count: 13 },
      caption: 'frontier models hijacked at least once in a red-teaming competition, across more than 250,000 attempts.',
      source: 'NIST CAISI with Gray Swan and UK AISI, agent hijacking red-teaming competition, 23 March 2026',
      evidence: 'MEASURED',
    },
    {
      value: 72.8,
      date: 'AAAI 2026',
      decimals: 1,
      suffix: '%',
      visual: { type: 'meter', value: 72.8 },
      caption: 'attack success at most, on the most susceptible of 20 agents, from poisoned MCP tool descriptions alone.',
      source: 'MCPTox, AAAI 2026: 45 real MCP servers, 353 tools',
      evidence: 'MEASURED',
    },
  ],
});

const slide: SlideDef = {
  id: '07-frontier-hijacked',
  title: 'Every agent tested in public red-teaming has been hijacked',
  surface: 'light',
  archetype: 'big-numbers',
  notes:
    'The dates are on the slide on purpose: the AISI and Gray Swan challenge ran in March to April 2025 and the NIST CAISI write-up is from March 2026, so the models tested are a generation or two old. No newer public exercise has reported an unbroken agent. In MCPTox the more capable models were often the more susceptible, because following instructions well is exactly what the attack exploits.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = 'Every agent tested in public red-teaming has been hijacked';
    container.append(h);
    return scene(container);
  },
};

export default slide;
