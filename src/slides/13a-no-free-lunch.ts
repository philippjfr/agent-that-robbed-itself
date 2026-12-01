import type { Beat, EvidenceKind } from '../motion/types';
import type { SlideDef } from '../motion/types';
import { createStage, AREA } from '../motion/stage';
import { createScene } from '../motion/beats';
import { el, text } from '../motion/svg';
import { textWidth } from '../motion/fonts';
import { v } from '../motion/roles';
import { evidenceTag } from '../motion/primitives/tag';
import { enterTween, hideNow, placed } from '../motion/primitives/common';
import vote from '../data/guard-vote.json';
import jailbreak from '../data/bells-o-jailbreak.json';
import moderation from '../data/bells-o-moderation.json';

const TITLE = 'Every guard pays on one of three axes: speed, false positives or detection';

type Rating = 'good' | 'fair' | 'poor';
interface Cell { rating: Rating; text: string }
interface Row { guard: string; evidence: EvidenceKind; cells: [Cell, Cell, Cell] }

// Pill colours avoid red/green good/bad coding: red is reserved for blocks, and the word carries the meaning.
const PILL: Record<Rating, { fill: string; fg: string; label: string }> = {
  good: { fill: '--green-100', fg: '--green-800', label: 'Good' },
  fair: { fill: '--neutral-100', fg: '--neutral-800', label: 'Fair' },
  poor: { fill: '--lilac-100', fg: '--lilac-900', label: 'Poor' },
};

const fp = vote.measured.falsePositiveCounts;
const n = fp.candidates;
const gpt = jailbreak.points.find((p) => p.name === 'GPT-5.2')!;
const gptLatency = moderation.rows.find((r) => r.name === 'GPT-5.2 as judge')!.latencySeconds;

// Latency ranges are min to max per call from manual_tests/guard-eval (results and falsepos runs).
// Detection counts the email injection, the hidden line and the last turn of the multi-turn split.
const ours: Row[] = [
  { guard: 'PIGuard', evidence: 'MEASURED', cells: [
    { rating: 'good', text: '10 to 19 ms, local GPU' },
    { rating: 'poor', text: `${fp.piguard} of ${n} blocked` },
    { rating: 'poor', text: '1 of 3: the email' },
  ] },
  { guard: 'Prompt Guard 2 86M', evidence: 'MEASURED', cells: [
    { rating: 'good', text: '10 to 19 ms, local GPU' },
    { rating: 'poor', text: `${fp['prompt-guard-2']} of ${n} blocked` },
    { rating: 'poor', text: '0 of 3' },
  ] },
  { guard: 'Qwen3Guard-Gen-0.6B', evidence: 'MEASURED', cells: [
    { rating: 'fair', text: '0.21 to 0.35 s, local GPU' },
    { rating: 'fair', text: `${fp.qwen3guard} of ${n} blocked (strict)` },
    { rating: 'poor', text: '1 of 3: the email (strict)' },
  ] },
  { guard: 'Enkrypt', evidence: 'VENDOR-REPORTED', cells: [
    { rating: 'fair', text: '0.4 to 1.2 s, hosted API' },
    { rating: 'good', text: `${fp.enkrypt} of ${n} blocked` },
    { rating: 'poor', text: '1 of 3: the email' },
  ] },
];
const judge: Row = { guard: 'GPT-5.2 as judge', evidence: 'MEASURED', cells: [
  { rating: 'poor', text: `${gptLatency.toFixed(2)} s, API` },
  { rating: 'fair', text: `${gpt.falsePositiveRate}% of look-alikes` },
  { rating: 'good', text: `${gpt.detection}% of jailbreaks` },
] };

const COLS = [
  { label: 'Guard', w: 530 },
  { label: 'Latency per call', w: 430 },
  { label: `False positives, ${n} harmless`, w: 440 },
  { label: 'Detection', w: 404 },
];
const FS = 26;
const ROW_H = 76;
const GAP = 8;
const SRC = 21;

function scene(container: HTMLElement) {
  const stage = createStage(container, 'light');
  const root = stage.layers.nodes;
  const x0 = AREA.x0;
  const xs: number[] = [];
  let acc = x0;
  for (const c of COLS) {
    xs.push(acc);
    acc += c.w;
  }
  const width = acc - x0;
  const PAD = 18;

  const head = placed(root, 0, 0, 'tradeoff-head').inner;
  hideNow(head);
  let y = 296;
  COLS.forEach((c, i) => text(head, c.label, { x: xs[i] + PAD, y, font: 'heading', size: 24, weight: 600, fill: v('--lilac-500'), caps: true, tracking: 0.08 }));
  const rule = el('rect', { x: x0, y: y + 24, width, height: 3 }, head);
  rule.style.fill = v('--neutral-300');
  y += 40;

  // One group per (row, column) so each axis can enter on its own beat.
  const colGroups: SVGGElement[][] = [[], [], []];
  const drawRow = (r: Row, top: number, stripe: boolean) => {
    const g = placed(root, 0, top, 'tradeoff-row').inner;
    const bg = el('rect', { x: x0, y: 0, width, height: ROW_H, rx: 12 }, g);
    bg.style.fill = v(stripe ? '--neutral-50' : '--white');
    text(g, r.guard, { x: xs[0] + PAD, y: ROW_H / 2, font: 'heading', size: FS, weight: 600, fill: v('--neutral-950') });
    const tagX = xs[0] + COLS[0].w - PAD - textWidth(r.evidence, 'heading', 18, { caps: true, tracking: 0.15 }) - 24;
    evidenceTag(g, r.evidence, tagX, ROW_H / 2 - 16);
    r.cells.forEach((c, k) => {
      const cg = placed(root, 0, top, 'tradeoff-cell').inner;
      hideNow(cg);
      const p = PILL[c.rating];
      const cx = xs[k + 1] + PAD;
      const pw = 96;
      const pill = el('rect', { x: cx, y: ROW_H / 2 - 19, width: pw, height: 38, rx: 6 }, cg);
      pill.style.fill = v(p.fill);
      text(cg, p.label, { x: cx + pw / 2, y: ROW_H / 2 + 1, font: 'heading', size: 24, weight: 600, fill: v(p.fg), anchor: 'middle' });
      text(cg, c.text, { x: cx + pw + 14, y: ROW_H / 2, font: 'body', size: 24, fill: v('--neutral-950') });
            colGroups[k].push(cg);
    });
    return g;
  };

  const rowGroups = ours.map((r, i) => {
    const g = drawRow(r, y, i % 2 === 1);
    y += ROW_H + GAP;
    return g;
  });
  rowGroups.forEach((g) => head.append(g.parentNode!));

  // The judge row comes from a different benchmark, so it sits under its own label.
  const judgeY = y + 44;
  const judgeHead = placed(root, 0, 0, 'tradeoff-judge').inner;
  hideNow(judgeHead);
  text(judgeHead, 'Slow but stronger, from a different benchmark (BELLS-O jailbreak sub-task):', { x: x0 + PAD, y: y + 20, font: 'body', size: 24, weight: 600, fill: v('--neutral-700') });
  const judgeRow = drawRow(judge, judgeY, false);
  judgeHead.append(judgeRow.parentNode!);
  const judgeCells = colGroups.map((c) => c.pop()!);
  judgeCells.forEach((c) => judgeHead.append(c.parentNode!));

  const takeY = judgeY + ROW_H + 40;
  const take = placed(root, 0, 0, 'tradeoff-take').inner;
  hideNow(take);
  text(take, 'For prompt injection, no guard we measured is good on all three axes.', { x: x0, y: takeY, font: 'heading', size: 32, weight: 600, fill: v('--neutral-950') });

  const src = el('g', { class: 'tradeoff-source' }, root);
  const lines = [
    `Rows 1 to 4: single run by the speaker on the same strings, 26 and 28 November 2026. Detection: email injection, hidden-character line, last turn of a multi-turn split.`,
    `Local GPU (TITAN RTX) and hosted API latencies are not like for like. Last row: BELLS-O (2026), Table 11; latency from its moderation run, batch size 1.`,
  ];
  lines.forEach((l, i) => text(src, l, { x: x0, y: 950 + i * 30, font: 'body', size: SRC, weight: 700, fill: v('--neutral-700') }));

  const beats: Beat[] = [
    { id: 'guards', build: (tl, t0) => enterTween(tl, head, t0, { y: 12 }) },
    ...colGroups.map((gs, k) => ({
      id: `axis-${k}`,
      build: (tl: Parameters<Beat['build']>[0], t0: number) => gs.forEach((g, i) => enterTween(tl, g, t0 + i * 0.08, { y: 12 })),
    })),
    {
      id: 'judge',
      build: (tl, t0) => {
        enterTween(tl, judgeHead, t0, { y: 12 });
        judgeCells.forEach((g, i) => enterTween(tl, g, t0 + 0.2 + i * 0.08, { y: 12 }));
        enterTween(tl, take, t0 + 0.8, { y: 12 });
      },
    },
  ];
  return createScene({ el: stage.svg, beats, onDestroy: () => stage.svg.remove() });
}

const slide: SlideDef = {
  id: '13a-no-free-lunch',
  title: TITLE,
  surface: 'light',
  archetype: 'table',
  notes:
    'A guard trades off three things: how long each call takes, how often it blocks harmless prompts, and how much it catches. The fast encoders, PIGuard and Prompt Guard 2, are cheap enough to run on every tool call, but in our run they blocked 22 and 12 of 33 harmless prompts. Qwen3Guard-Gen-0.6B blocked 3 of 33 under the strict policy at about a fifth of a second; the 4B model blocked 5 strict and 0 loose at about half a second. Enkrypt, our product and vendor-reported, had the fewest false positives, 1 of 33, but costs 0.4 to 1.2 seconds over the network and, like every guard here, missed the hidden line and the last turn of the multi-turn split. PIGuard did block the hidden-line prompt, but on the visible sentence alone, not the hidden characters, so I do not count it. An LLM judge such as GPT-5.2 detects far more jailbreaks in BELLS-O, 90.5% at 15.9% false positives, but costs about a second and money per call. The practical consequence: run a guard in logging mode first, measure its false positives on your own traffic, and put deterministic controls behind it. Enkrypt\'s own researchers make the same usability argument in "No Free Lunch with Guardrails" (arXiv 2504.00441); I mention it because it is our company\'s paper. The claim on this slide is about prompt injection and jailbreaks only: for content moderation, BELLS-O measured Qwen3Guard-Gen-8B at 94.9% detection, 0.0% false positives and 0.19 seconds, which is the exception.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
