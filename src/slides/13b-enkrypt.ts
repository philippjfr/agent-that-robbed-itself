import type { SlideDef } from '../motion/types';
import { cards } from '../motion/scenes/cards';
import { el, text } from '../motion/svg';
import { textWidth } from '../motion/fonts';
import { v } from '../motion/roles';
import vote from '../data/guard-vote.json';

const TITLE = 'What Enkrypt AI runs, and where it sits in an agent';

const fp = vote.measured.falsePositiveCounts;

const scene = cards({
  surface: 'light',
  cols: 4,
  top: 262,
  gap: 24,
  headingSize: 28,
  bodySize: 24,
  cards: [
    {
      icon: 'scan-text',
      heading: 'Guardrail detectors',
      lines: [
        { text: 'injection_attack, pii, toxicity, nsfw, policy_violation, bias, topic', mono: true },
        { label: 'Models', text: 'Fine-tuned classifiers and small language models, trained on attack data.' },
      ],
      evidence: 'VENDOR-REPORTED',
    },
    {
      icon: 'arrow-left-right',
      heading: 'Where the detectors sit',
      lines: [
        { text: 'On user input, model output and tool results.' },
        { text: 'Our Detect demo guards read_document output and fetch_url arguments through pydantic-ai-enkrypt.' },
      ],
    },
    {
      icon: 'plug',
      heading: 'MCP gateway and scanning',
      lines: [
        { text: 'The open-source Secure MCP Gateway checks tool definitions at registration, then each call and result.' },
        { text: 'MCP Hub scans a server before it is approved.' },
      ],
    },
    {
      icon: 'swords',
      heading: 'Red teaming',
      lines: [
        { text: 'Generates attacks from risk categories, runs them against your system and scores the responses.' },
        { text: 'The documentation lists 21 attack techniques, including multi-turn jailbreaks.' },
      ],
      evidence: 'VENDOR-REPORTED',
    },
  ],
  footer: {
    text: `Our run: it blocked ${fp.enkrypt} of ${fp.candidates} harmless prompts, missed hidden characters and the multi-turn split, and took 0.4 to 1.2 s per call.`,
    evidence: 'MEASURED',
    note: 'Enkrypt AI is an Anaconda product since August 2026 and has not yet been in an independent benchmark. Sources: docs.enkryptai.com, github.com/enkryptai.',
  },
});

const slide: SlideDef = {
  id: '13b-enkrypt',
  title: TITLE,
  surface: 'light',
  archetype: 'columns',
  notes:
    'Disclosure first: Anaconda acquired Enkrypt AI on 4 August 2026, so this is our own product and I hold it to the same evidence standard as every other guard. Enkrypt is a bundle, not a sixth kind of guard. Its Guardrails API runs a set of detectors on whatever text you send: injection_attack, pii including secrets, toxicity, nsfw, policy_violation, bias, topic, keyword and sponge_attack, with block, redact or log actions (docs.enkryptai.com, Guardrails Detect). The injection detector scores injection and jailbreak separately; Enkrypt Academy describes it as a custom model trained on proprietary attack data, which is a vendor statement. The policy_violation detector checks text against a policy document you upload and names the broken rule, which is functionally close to the policy-following kind on slide 11, but the detectors themselves are fine-tuned classifiers and small language models, which puts them in the encoder and generative kinds on slide 11 rather than the frontier-judge kind; that is what keeps false positives low and latency under the round trip. The detectors can sit on input, output, tool calls and tool results; in our Detect demo pydantic-ai-enkrypt (Anaconda Labs on GitHub) puts injection_attack on the output of read_document and the secrets detector on the arguments of fetch_url. For MCP, the open-source Secure MCP Gateway (PyPI, Apache-2.0 core) runs registration checks on tool definitions and input and output checks on calls, and MCP Hub scans servers from source or a live endpoint (docs.enkryptai.com, MCP Hub API). Red teaming generates attacks from risk categories or one of six compliance frameworks, with 21 attack techniques including adaptive multi-turn jailbreaks (docs.enkryptai.com, Red Teaming introduction, VENDOR-REPORTED). Our own measurement, on the same strings as slide 13a (26 November 2026): it blocked 1 of 33 harmless prompts, the fewest of the guards we ran, missed the hidden-character prompt and the last turn of the multi-turn split, and took 0.4 to 1.2 s per call over the hosted API. So it lands on the same trade-off as 13a: few false positives, gaps on evasion, and it still needs deterministic controls behind it. As of 26 November 2026 it is not in any independent guardrail benchmark we found.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    const handle = scene(container);
    // Same neutral chip as the commercial tools on slide 21, so the product is labelled, not featured.
    const svg = container.querySelector('svg');
    if (svg) {
      // Logo from enkryptai.com, placed beside the chip at chip height so it labels rather than brands the slide.
      const logo = el('image', { href: `${import.meta.env.BASE_URL}brand/enkrypt-logo-on-light.svg`, x: 58, y: 186, height: 60, width: 170 }, svg);
      logo.setAttribute('preserveAspectRatio', 'xMinYMid meet');
      const label = 'Commercial';
      const w = Math.round(textWidth(label, 'body', 24) + 32);
      const g = el('g', { class: 'commercial-chip', transform: 'translate(248 196)' }, svg);
      el('rect', { width: w, height: 40, rx: 20 }, g).style.fill = v('--neutral-100');
      text(g, label, { x: 16, y: 21, font: 'body', size: 24, weight: 500, fill: v('--neutral-800') });
    }
    return handle;
  },
};

export default slide;
