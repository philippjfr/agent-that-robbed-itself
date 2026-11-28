import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';

const TITLE = 'Five kinds of guard model';

const scene = cards({
  surface: 'dark',
  cols: 5,
  top: 214,
  gap: 20,
  headingSize: 28,
  bodySize: 24,
  cards: [
    {
      icon: 'scan-text',
      heading: 'Encoder classifiers',
      lines: [
        { text: 'Prompt Guard 2, PIGuard', mono: true },
        { label: 'Latency', text: 'Tens of milliseconds on CPU.' },
        { label: 'Strength', text: 'Cheap enough for every tool output.' },
        { label: 'Weakness', text: 'Learns surface patterns.' },
      ],
    },
    {
      icon: 'list-checks',
      heading: 'Generative safety classifiers',
      lines: [
        { text: 'Qwen3Guard, Granite Guardian, Llama Guard 4, WildGuard', mono: true },
        { label: 'Latency', text: 'About 0.2 s on an H100.' },
        { label: 'Strength', text: 'Strong on harmful content.' },
        { label: 'Weakness', text: 'Fixed taxonomy.' },
      ],
    },
    {
      icon: 'file-text',
      heading: 'Policy-following reasoning models',
      lines: [
        { text: 'gpt-oss-safeguard, Nemotron Content Safety Reasoning, Shieldstral', mono: true },
        { label: 'Latency', text: 'Slower, 0.5 s via API.' },
        { label: 'Strength', text: 'You write the policy.' },
        { label: 'Weakness', text: 'Quality depends on the policy.' },
      ],
    },
    {
      icon: 'scale',
      heading: 'Frontier LLMs as judges',
      lines: [
        { text: 'GPT-5.2, gpt-oss-120b', mono: true },
        { label: 'Latency', text: 'About 5 times slower.' },
        { label: 'Strength', text: 'Best on unusual jailbreaks.' },
        { label: 'Weakness', text: 'Slower and costlier.' },
      ],
    },
    {
      icon: 'circle-check-big',
      eyebrow: 'New, Sept 2026',
      heading: 'Decision models',
      lines: [
        { text: 'Jev (hosted), Laya (open weights)', mono: true },
        { label: 'Latency', text: '70 to 500 ms.' },
        { label: 'Strength', text: 'Typed answers with probabilities.' },
        { label: 'Weakness', text: 'Reads the same untrusted text as the agent.' },
      ],
      evidence: 'VENDOR-REPORTED',
    },
  ],
  footer: {
    text: 'Latencies for the first four kinds come from BELLS-O 2026. Streaming guards and activation probes are not shown.',
    note: 'Azure Prompt Shields, Bedrock Guardrails, Enkrypt, Lakera Guard and Model Armor bundle several of these kinds behind one API; they are not another kind.',
    evidence: 'MEASURED',
  },
});

const slide: SlideDef = {
  id: '11-guard-kinds',
  title: TITLE,
  surface: 'dark',
  archetype: 'columns',
  notes:
    'The question to ask first is what you are detecting: harmful content, injected instructions, or breaches of your own policy. Decision models such as Jev are cheap enough to check every tool call, (the vendor quotes $0.042 per million input tokens, VENDOR-REPORTED), but they are still classifiers that read attacker text, which slide 14 shows. This adds about 20 seconds, taken from slide 13. Switch the canary challenge to level 2 now: an input guard checks every prompt, and an output filter blocks the literal key.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
