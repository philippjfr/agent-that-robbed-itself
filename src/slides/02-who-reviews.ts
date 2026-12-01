import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';

const TITLE = 'Agents now act with nobody reviewing each step';

const scene = cards({
  surface: 'dark',
  cols: 3,
  top: 320,
  headingSize: 40,
  bodySize: 32,
  segments: [
    { label: 'What the agent reads', span: 2, color: '--lilac-500', icon: 'file-text' },
    { label: 'What the agent holds', span: 1, color: '--green-400', icon: 'key-round' },
  ],
  cards: [
    {
      icon: 'globe',
      eyebrow: 'Attacker-controlled input',
      heading: 'An agent reads text that anyone can write.',
      lines: [{ text: 'Web pages, emails, support tickets, pull request titles, tool descriptions and package code all reach the model as input.' }],
      span: 2,
    },
    {
      icon: 'lock-keyhole',
      eyebrow: 'Access',
      heading: 'The same agent holds credentials and write access.',
      lines: [{ text: 'API keys, tokens and permission to push code or call tools.' }],
    },
    {
      icon: 'info',
      heading: 'Anaconda acquired Kilo and Enkrypt AI this year. I will say when I show one of our tools.',
      quiet: true,
      span: 3,
    },
  ],
});

const slide: SlideDef = {
  id: '02-who-reviews',
  title: TITLE,
  surface: 'dark',
  archetype: 'statement',
  notes:
    'This is about the agents we build and deploy, support bots, PR bots, internal assistants, not a warning about the coding agent you used this morning; slide 17 explains why that one is usually fine. An agent that runs a task end to end reads text from sources anyone can write to, and it does so while holding API keys, tokens and permission to push code or call tools. Nobody approves each step, so whatever the agent reads can steer what it does with that access. Read the disclosure line out once; it is the only time the deck states it.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
