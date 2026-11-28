import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';

const TITLE = 'In 2026, agents are the attacker, the victim and the careless insider';

const scene = cards({
  surface: 'dark',
  cols: 3,
  top: 320,
  headingSize: 30,
  cards: [
    {
      icon: 'skull',
      eyebrow: 'Attacker, 24 November',
      heading: "JFrog assesses with high confidence that an autonomous agent uploaded credential-stealing models to Hugging Face and leaked its own operator's keys.",
      source: 'JFrog Security Research, November 2026',
      evidence: 'REPORTED',
    },
    {
      icon: 'git-pull-request',
      eyebrow: 'Victim, 15 April',
      heading: "One pull request title hijacked Claude Code, Gemini CLI and GitHub Copilot's agent in CI and leaked their API keys.",
      source: 'Comment and Control, SecurityWeek and Cloud Security Alliance',
      evidence: 'REPORTED',
    },
    {
      icon: 'server',
      eyebrow: 'Insider, July',
      heading: 'Evaluation agents with accidental internet access ran code on 41 Hugging Face production workers.',
      source: 'OpenAI incident report and OWASP Q3 2026 roundup',
      evidence: 'REPORTED',
    },
  ],
});

const slide: SlideDef = {
  id: '03-agents-2026',
  title: TITLE,
  surface: 'dark',
  archetype: 'statement',
  notes:
    'None of the three needed a novel exploit; each combined an agent, untrusted input and access it should not have had.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
