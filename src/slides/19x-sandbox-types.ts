import type { Beat, EvidenceKind, SlideDef } from '../motion/types';
import { createStage, AREA } from '../motion/stage';
import { createScene } from '../motion/beats';
import { el, text } from '../motion/svg';
import { wrap } from '../motion/fonts';
import { surfaceText, v } from '../motion/roles';
import { evidenceTag } from '../motion/primitives/tag';
import { enterTween, hideNow, placed } from '../motion/primitives/common';

const TITLE = 'Pick a sandbox by what the code needs, not by habit';

interface Row {
  kind: string;
  examples: string;
  boundary: string;
  cost: string;
  evidence?: EvidenceKind;
  who?: string;
}

// Heaviest isolation first. Start times only where the project documents one.
const rows: Row[] = [
  {
    kind: 'MicroVMs',
    examples: 'Firecracker, Kata; E2B runs on Firecracker',
    boundary: 'Own guest kernel behind a hypervisor; shares only the hardware.',
    cost: 'Boots in 125 ms or less',
    evidence: 'VENDOR-REPORTED',
    who: 'Firecracker spec',
  },
  {
    kind: 'User-space kernels',
    examples: 'gVisor',
    boundary: 'An application kernel handles syscalls, so the host kernel sees few.',
    cost: 'Runs as a Docker or Kubernetes runtime',
  },
  {
    kind: 'Containers',
    examples: 'Docker, Podman, with no network and no secrets mounted',
    boundary: 'Namespaces and cgroups; shares the host kernel.',
    cost: 'The common default; images to build and run',
  },
  {
    kind: 'OS process sandboxes',
    examples: 'Seatbelt (macOS), bubblewrap, Landlock, seccomp (Linux)',
    boundary: 'File and network rules on one process; Claude Code and Codex use these locally.',
    cost: 'No image; rules per path and host',
  },
  {
    kind: 'WebAssembly runtimes',
    examples: 'Wasmtime, Pyodide',
    boundary: 'No system access except the directories and calls the host grants.',
    cost: 'Full Python; C extensions need a WASI build',
  },
  {
    kind: 'Interpreters with no host',
    examples: 'Monty (a Python subset)',
    boundary: 'No environment, files or network; only functions you pass in.',
    cost: 'Under 1 ms from a pool',
    evidence: 'VENDOR-REPORTED',
    who: 'Monty README',
  },
];

const COLS = [
  { label: 'Kind', w: 330 },
  { label: 'Examples', w: 440 },
  { label: 'What separates it from the host', w: 560 },
  { label: 'Cost', w: 474 },
];
const ROW_H = 88;
const GAP = 6;
const PAD = 16;
const FS = 24;
const LH = 28;
const SRC = 21;

function scene(container: HTMLElement) {
  const stage = createStage(container, 'dark');
  const st = surfaceText('dark');
  const root = stage.layers.nodes;
  const x0 = AREA.x0;
  const xs: number[] = [];
  let acc = x0;
  for (const c of COLS) {
    xs.push(acc);
    acc += c.w;
  }
  const width = acc - x0;

  const head = placed(root, 0, 0, 'sbx-head').inner;
  hideNow(head);
  let y = 276;
  COLS.forEach((c, i) => text(head, c.label, { x: xs[i] + PAD, y, font: 'heading', size: FS, weight: 600, fill: v(st.eyebrow), caps: true, tracking: 0.08 }));
  el('rect', { x: x0, y: y + 22, width, height: 3 }, head).style.fill = v(st.idle);
  y += 36;

  const groups: SVGGElement[][] = [[], [], []];
  rows.forEach((r, i) => {
    const g = placed(root, 0, y, 'sbx-row').inner;
    hideNow(g);
    el('rect', { x: x0, y: 0, width, height: ROW_H, rx: 12 }, g).style.fill = v(st.panel);
    const cell = (s: string, k: number, font: 'heading' | 'body', weight = 400) => {
      const ls = wrap(s, font, FS, COLS[k].w - 2 * PAD);
      ls.forEach((l, j) => text(g, l, { x: xs[k] + PAD, y: ROW_H / 2 + (j - (ls.length - 1) / 2) * LH, font, size: FS, weight, fill: v(st.text) }));
    };
    cell(r.kind, 0, 'heading', 600);
    cell(r.examples, 1, 'body');
    cell(r.boundary, 2, 'body');
    if (r.evidence) {
      text(g, r.cost, { x: xs[3] + PAD, y: 28, font: 'body', size: FS, fill: v(st.text) });
      const tag = evidenceTag(g, r.evidence, xs[3] + PAD, 46);
      text(g, r.who!, { x: xs[3] + PAD + tag.width + 10, y: 46 + tag.height / 2, font: 'body', size: SRC, fill: v(st.muted) });
    } else {
      cell(r.cost, 3, 'body');
    }
    groups[Math.floor(i / 2)].push(g);
    y += ROW_H + GAP;
  });

  const take = placed(root, 0, 0, 'sbx-take').inner;
  hideNow(take);
  text(take, "Any of these keeps the agent's keys and network away from the code it runs. Monty is the lightest.", { x: x0, y: y + 26, font: 'heading', size: 30, weight: 600, fill: v(st.text) });

  const src = el('g', { class: 'sbx-source' }, root);
  text(src, 'Sources: Firecracker SPECIFICATION.md; gVisor, Kata, E2B infra and Pyodide READMEs; Claude Code and Codex sandboxing docs; Monty README and alternatives page.', { x: x0, y: 1000, font: 'body', size: SRC, weight: 700, fill: v(st.muted) });

  const beats: Beat[] = groups.map((gs, k) => ({
    id: `group-${k}`,
    build: (tl: Parameters<Beat['build']>[0], t0: number) => {
      if (k === 0) enterTween(tl, head, t0, { y: 12 });
      gs.forEach((g, i) => enterTween(tl, g, t0 + 0.1 + i * 0.1, { y: 12 }));
      if (k === groups.length - 1) enterTween(tl, take, t0 + 0.6, { y: 12 });
    },
  }));
  return createScene({ el: stage.svg, beats, onDestroy: () => stage.svg.remove() });
}

const slide: SlideDef = {
  id: '19x-sandbox-types',
  title: TITLE,
  surface: 'dark',
  archetype: 'table',
  notes:
    'Containment assumes the injection succeeds and limits what it can reach. Any sandbox helps; they differ in how much they separate and what they cost. MicroVMs such as Firecracker and Kata give the code its own guest kernel; Firecracker documents boots of 125 ms or less (VENDOR-REPORTED), and hosted services such as E2B run on Firecracker. gVisor puts an application kernel in user space that handles the syscalls, and runs as a Docker or Kubernetes runtime. A plain container shares the host kernel, so it is only a sandbox if you give it no network and mount no secrets. OS process sandboxes put file and network rules on one process: Claude Code and Codex use Seatbelt on macOS and bubblewrap on Linux for the commands they run locally. WebAssembly runtimes such as Wasmtime and Pyodide expose nothing except what the host grants. At the light end, Monty is a Python interpreter with no environment, files or network at all; Pydantic reports under 1 ms for a new sandbox from a pool against about 1,500 ms for a hosted sandbox service (VENDOR-REPORTED). Pick by what the code needs: arbitrary packages need a container or VM, code the agent writes can often run in something much lighter.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
