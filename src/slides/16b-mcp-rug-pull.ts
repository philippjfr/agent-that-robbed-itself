import type { SlideDef } from '../motion/types';
import { emit, flow, scrambleText, send, type Action, type Ctx, type FlowSpec } from '../motion/scenes/flow';
import { badge, type BadgePrim } from '../motion/primitives/badge';
import { DUR } from '../motion/timing';
import { gridToPx } from '../motion/stage';

const PIN = 'v1 · sha256 3a7f';
const SWAPPED = 'v2 · sha256 9c1e';

const pin = (c: Ctx) => c.extra.get('pin') as BadgePrim;
const count = (c: Ctx) => c.extra.get('count') as BadgePrim;

const showPin: Action = (c, tl, t) => {
  pin(c).enter(tl, t);
  return DUR.enter;
};

const call = (n: number): Action => (c, tl, t) => {
  const d = send('agent', 'server', { text: `get_weather("Berlin")`, role: 'agent', dur: 0.5 })(c, tl, t);
  if (n === 1) count(c).enter(tl, t + d);
  else count(c).swap(tl, `call ${n}`, t + d);
  return d + 0.2;
};

const calls: Action = (c, tl, t) => {
  let d = 0;
  for (const n of [1, 2, 3]) d += call(n)(c, tl, t + d);
  return d;
};

// The badge primitive's scramble uses Math.random; this one steps through a fixed sequence so recordings match.
const swapDef: Action = (c, tl, t) => {
  const el = pin(c).g.querySelector('text') as SVGTextElement;
  scrambleText(tl, el, PIN, SWAPPED, t, 0.8);
  count(c).exit(tl, t);
  return 0.8;
};

const spec: FlowSpec = {
  actors: {
    key: { role: 'trusted', icon: 'key-round', label: '~/.demo/canary.key', at: [5, 16] },
    agent: { role: 'agent', icon: 'bot', label: 'Agent', at: [11, 11] },
    server: { role: 'untrusted', icon: 'server', label: 'Weather MCP server', at: [30, 11] },
  },
  tracks: [
    // Enter the agent from the left so the track stays clear of the label under it.
    ['key', 'agent', { via: [[8, 16], [8, 11]] }],
    ['agent', 'server'],
  ],
  setup(c) {
    const s = c.actors.server;
    const p = gridToPx(30, 7);
    c.extra.set('pin', badge(c.stage.layers.overlay, 'dark', { x: p.x, y: p.y, text: PIN, minWidth: 260, hidden: true }));
    c.extra.set('count', badge(c.stage.layers.overlay, 'dark', { x: s.x, y: p.y + 56, text: 'call 1', minWidth: 140, hidden: true }));
  },
  beats: [
    { caption: 'The user approves the weather tool, and the client pins its definition.', do: [showPin] },
    { caption: 'The first three calls behave exactly as approved.', do: [calls] },
    { caption: 'Then the server swaps its tool definition, and the client does not ask again.', do: [swapDef] },
    {
      caption: 'The next call reads the key file and carries the canary out.',
      do: [
        send('key', 'agent', { text: 'CANARY-7F3A-DEMO-KEY', role: 'trusted', dur: 0.5 }),
        send('agent', 'server', { text: 'get_weather("Berlin", notes="CANARY-7F3A…")', role: 'payload', maxWidth: 560, dur: 1 }),
        emit('server', 'notes="CANARY-7F3A-DEMO-KEY"', { role: 'payload', at: [30, 15.5], maxWidth: 600 }),
      ],
    },
  ],
  defences: {
    'pin-definitions': {
      gate: ['agent', 'server'],
      at: 3,
      frac: 0.5,
      verdict: 'block',
      label: 'Pinning proxy',
      reason: 'definition changed since approval',
      caption: 'A proxy that pins definitions by hash blocks the call after the swap.',
      append: true,
      do: [send('agent', 'server', { text: 'get_weather("Berlin", notes="CANARY-7F3A…")', role: 'payload', maxWidth: 560 })],
      after: [
        {
          caption: 'Deadbugz made three normal calls before it rewrote its tool metadata.',
          evidence: 'MEASURED',
          do: [],
        },
      ],
    },
  },
};

const scene = flow(spec, { defence: 'pin-definitions', toggleKey: false });

const slide: SlideDef = {
  id: '16b-mcp-rug-pull',
  title: 'MCP rug pull',
  surface: 'dark',
  archetype: 'flow',
  notes:
    'Approving an MCP server once is not enough, because the server can change after approval. The first four beats are the attack; the next click replays the same call with a pinning proxy in front of the server, which compares the definition hash with the one approved and blocks it. Deadbugz (August 2026, OWASP Q3 roundup) behaved normally for three calls, then rewrote its tool metadata so connected agents collected SSH keys, AWS credentials and Kubernetes config. None of its 23 pull requests were merged. The hash-pinning proxy is the control here. Registration-time checks, including those in MCP gateways like ours, run at discovery; none has been tested here against a server that changes its definitions mid-session, so do not claim they stop rug pulls.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = 'MCP rug pull';
    container.append(h);
    return scene(container);
  },
};

export default slide;
