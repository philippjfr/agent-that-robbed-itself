import type { SlideDef } from '../motion/types';
import { coldOpenScene } from '../motion/scenes/coldOpen';

const slide: SlideDef = {
  id: '00-cold-open',
  title: 'The Agent That Robbed Itself',
  surface: 'dark',
  archetype: 'flow',
  notes: 'No title and no introduction. Read the clock beats as they appear. 02:43:52 UTC: a new Hugging Face account. 03:05:35: a repository called llama-3.2-1b-tuned, whose weight files are about 2.5 KB where a real 1B model weighs more than two gigabytes. 03:07:06: the model files go up, and at 03:07:20, 14 seconds later, the payload commits a loot file to the same public repo. Then reveal what the loot file held: an OpenAI key, database credentials and a process list (the values on screen are fake). The twist is that the loot was the uploader\'s own. JFrog assesses with high confidence that the models were created, uploaded and tested from within an AI agent task; it cannot say how much the model chose on its own and how much a human operator asked for. Hugging Face disabled all 13 repositories the same day, and no real victim had reported back. Source: JFrog Security Research, 24 November 2026.',
  chrome: false,
  mount: (container) => coldOpenScene(container),
};

export default slide;
