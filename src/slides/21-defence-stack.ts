import type { SlideDef } from '../motion/types';
import { stack } from '../motion/scenes/stack';

const TITLE = 'The defence stack, and where the tools fit';

const scene = stack({
  surface: 'light',
  top: 190,
  split: 940,
  kinds: {
    os: { label: 'Open source', fill: '--green-100', ink: '--green-800' },
    decision: { label: 'Decision model, as a pre-filter', fill: '--lilac-50', ink: '--lilac-700' },
    commercial: { label: 'Commercial', fill: '--neutral-100', ink: '--neutral-800' },
  },
  layers: [
    { name: 'Model training', example: 'instruction hierarchy', doesNot: 'bound the attack rate' },
    {
      name: 'Runtime guardrails',
      example: 'classify tool outputs',
      doesNot: 'resist character-level evasion',
      tools: [
        { name: 'Prompt Guard 2', kind: 'os' },
        { name: 'Qwen3Guard', kind: 'os' },
        { name: 'LlamaFirewall', kind: 'os' },
        { name: 'NeMo Guardrails', kind: 'os' },
        { name: 'Prompt Shields', kind: 'commercial' },
        { name: 'Bedrock', kind: 'commercial' },
        { name: 'Model Armor', kind: 'commercial' },
        { name: 'Jev pre-filter', kind: 'decision', wave: 1 },
        { name: 'Laya pre-filter', kind: 'decision', wave: 1 },
      ],
    },
    { name: 'System design', example: 'plan-then-execute, CaMeL', doesNot: 'come for free' },
    { name: 'Identity and authorisation', example: 'short-lived per-agent tokens', doesNot: 'stop misuse of granted access' },
    { name: 'Containment', example: 'sandbox and egress allowlist', doesNot: 'stop harm inside the sandbox' },
    {
      name: 'Supply chain controls',
      example: 'pinned MCP tool definitions',
      doesNot: 'catch never-seen packages',
      tools: [
        { name: 'Snyk Agent Scan', kind: 'os' },
        { name: 'Cisco MCP Scanner', kind: 'os' },
        { name: 'Enkrypt MCP hub and scanner', kind: 'commercial' },
      ],
    },
    {
      name: 'Testing and monitoring',
      example: 'red teaming, tool-call logs',
      doesNot: 'prove there are no flaws',
      tools: [
        { name: 'garak', kind: 'os' },
        { name: 'PyRIT', kind: 'os' },
        { name: 'Enkrypt red teaming', kind: 'commercial' },
      ],
    },
  ],
  notes: [
    { text: 'Enkrypt AI (Anaconda) has not yet been in an independent benchmark.', evidence: 'VENDOR-REPORTED', wave: 0 },
  ],
});

const slide: SlideDef = {
  id: '21-defence-stack',
  title: TITLE,
  surface: 'light',
  archetype: 'stack',
  notes:
    'This is the only slide about products, and it uses the same evidence standard as the rest of the talk. Decision models sit in the runtime guardrails layer next to the other classifiers, not in the identity and authorisation layer, because a model that reads attacker text cannot be the thing that grants permission. Enkrypt is one option among several and appears only in testing and supply chain, where open-source peers sit beside it; its runtime guardrails are not shown because it was not among the systems in BELLS-O. In supply chain controls, Snyk Agent Scan (formerly Invariant Labs mcp-scan) and Cisco MCP Scanner are open-source scanners for MCP servers, and Snyk\'s also scans agent skills. Enkrypt\'s MCP Hub scans MCP servers from source or a live endpoint, and its skill scanner checks agent skills; the open-source Secure MCP Gateway adds registration-time checks on tool descriptions. In testing and monitoring, Enkrypt red teaming generates static and adaptive multi-turn attacks from policy rules and turns findings into guardrail configurations; it is the red teaming behind the NATO StratCom COE misinformation figures mentioned in the slide 8 notes.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
