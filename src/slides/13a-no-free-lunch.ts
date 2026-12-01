import type { Beat, EvidenceKind, SlideDef } from '../motion/types';
import { createStage, AREA } from '../motion/stage';
import { createScene } from '../motion/beats';
import { el, text } from '../motion/svg';
import { textWidth, wrap } from '../motion/fonts';
import { v } from '../motion/roles';
import { evidenceTag } from '../motion/primitives/tag';
import { enterTween, hideNow, placed } from '../motion/primitives/common';
import vote from '../data/guard-vote.json';
import jailbreak from '../data/bells-o-jailbreak.json';
import moderation from '../data/bells-o-moderation.json';

const TITLE = 'Every kind of guard pays on one of three axes: speed, false positives or detection';

type Rating = 'good' | 'fair' | 'poor';
interface Cell { rating: Rating; word: string; figure: string; who: string; evidence: EvidenceKind }
interface Row { kind: string; cells: [Cell, Cell, Cell] }

// Red is reserved for blocks, so poor cells use Lilac and the word carries the meaning.
const PILL: Record<Rating, { fill: string; fg: string }> = {
  good: { fill: '--green-100', fg: '--green-800' },
  fair: { fill: '--neutral-100', fg: '--neutral-800' },
  poor: { fill: '--lilac-100', fg: '--lilac-900' },
};

const fp = vote.measured.falsePositiveCounts;
const n = fp.candidates;
const gpt = jailbreak.points.find((p) => p.name === 'GPT-5.2')!;
const gptLatency = moderation.rows.find((r) => r.name === 'GPT-5.2 as judge')!.latencySeconds;
const safeguard = moderation.rows.find((r) => r.name === 'gpt-oss-safeguard-20b')!;

// Latency ranges are min to max per call from manual_tests/guard-eval; other figures from research-brief.md sections 5 and 5.9.
const rows: Row[] = [
  { kind: 'Encoder classifiers', cells: [
    { rating: 'good', word: 'Fast', figure: '10 to 19 ms per call', who: 'PIGuard, PG2, our run', evidence: 'MEASURED' },
    { rating: 'poor', word: 'Many', figure: `${fp.piguard} and ${fp['prompt-guard-2']} of ${n} harmless`, who: 'PIGuard, PG2, our run', evidence: 'MEASURED' },
    { rating: 'fair', word: 'Mixed', figure: '92.1%, missed hidden text', who: 'PIGuard, BELLS-O, our run', evidence: 'MEASURED' },
  ] },
  { kind: 'Generative safety classifiers', cells: [
    { rating: 'fair', word: 'Medium', figure: '0.21 to 0.35 s per call', who: 'Qwen3Guard 0.6B, our run', evidence: 'MEASURED' },
    { rating: 'good', word: 'Few', figure: `${fp.qwen3guard} of ${n} harmless`, who: 'Qwen3Guard 0.6B, our run', evidence: 'MEASURED' },
    { rating: 'poor', word: 'Low', figure: '1 of 3 attacks', who: 'Qwen3Guard 0.6B, our run', evidence: 'MEASURED' },
  ] },
  { kind: 'Policy-following reasoning models', cells: [
    { rating: 'fair', word: 'Medium', figure: `${safeguard.latencySeconds.toFixed(2)} s via API`, who: 'gpt-oss-safeguard, BELLS-O', evidence: 'MEASURED' },
    // BELLS-O reports this model's false positives only for moderation, so the injection cell stays unrated.
    { rating: 'fair', word: 'Unknown', figure: 'No injection data', who: 'gpt-oss-safeguard, BELLS-O', evidence: 'MEASURED' },
    { rating: 'fair', word: 'Mixed', figure: '24.9% or 89.0% by policy', who: 'gpt-oss-safeguard', evidence: 'MEASURED' },
  ] },
  { kind: 'Frontier LLMs as judges', cells: [
    { rating: 'poor', word: 'Slow', figure: `${gptLatency.toFixed(2)} s via API`, who: 'GPT-5.2, BELLS-O', evidence: 'MEASURED' },
    { rating: 'fair', word: 'Some', figure: `${gpt.falsePositiveRate}% of look-alikes`, who: 'GPT-5.2, BELLS-O jailbreaks', evidence: 'MEASURED' },
    { rating: 'fair', word: 'Mixed', figure: '69.2% at most', who: 'Best generalist, BELLS-O', evidence: 'MEASURED' },
  ] },
  { kind: 'Decision models', cells: [
    { rating: 'good', word: 'Fast', figure: '70 to 500 ms', who: 'Jev, TypeSafe', evidence: 'VENDOR-REPORTED' },
    { rating: 'good', word: 'Few', figure: '99.66% precision or more', who: 'Jev, Datadog', evidence: 'MEASURED' },
    { rating: 'poor', word: 'Low', figure: 'Recall 83% falls to 4%', who: 'Jev, fake policy, Datadog', evidence: 'MEASURED' },
  ] },
];

const COLS = [
  { label: 'Kind of guard', w: 360 },
  { label: 'Latency', w: 481 },
  { label: 'False positives', w: 481 },
  { label: 'Prompt injection detection', w: 481 },
];
const ROW_H = 100;
const GAP = 8;
const PAD = 18;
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

  const head = placed(root, 0, 0, 'tradeoff-head').inner;
  hideNow(head);
  let y = 300;
  COLS.forEach((c, i) => text(head, c.label, { x: xs[i] + PAD, y, font: 'heading', size: 24, weight: 600, fill: v('--lilac-500'), caps: true, tracking: 0.08 }));
  el('rect', { x: x0, y: y + 24, width, height: 3 }, head).style.fill = v('--neutral-300');
  y += 40;

  // One group per (row, axis) so each axis can enter on its own beat.
  const axes: SVGGElement[][] = [[], [], []];
  rows.forEach((r, i) => {
    const g = placed(head, 0, y, 'tradeoff-row').inner;
    el('rect', { x: x0, y: 0, width, height: ROW_H, rx: 12 }, g).style.fill = v(i % 2 ? '--neutral-50' : '--white');
    const ls = wrap(r.kind, 'heading', 26, COLS[0].w - 2 * PAD);
    ls.forEach((l, k) => text(g, l, { x: xs[0] + PAD, y: ROW_H / 2 + (k - (ls.length - 1) / 2) * 32, font: 'heading', size: 26, weight: 600, fill: v('--neutral-950') }));
    r.cells.forEach((c, k) => {
      const cg = placed(root, 0, y, 'tradeoff-cell').inner;
      hideNow(cg);
      const p = PILL[c.rating];
      const cx = xs[k + 1] + PAD;
      const pw = Math.round(textWidth(c.word, 'heading', 24) + 28);
      el('rect', { x: cx, y: 14, width: pw, height: 36, rx: 6 }, cg).style.fill = v(p.fill);
      text(cg, c.word, { x: cx + pw / 2, y: 33, font: 'heading', size: 24, weight: 600, fill: v(p.fg), anchor: 'middle' });
      const maxW = COLS[k + 1].w - 2 * PAD - pw - 12;
      const figs = wrap(c.figure, 'body', 24, maxW);
      figs.forEach((l, j) => text(cg, l, { x: cx + pw + 12, y: 32 + j * 28, font: 'body', size: 24, fill: v('--neutral-950') }));
      const tag = evidenceTag(cg, c.evidence, cx, ROW_H - 42);
      text(cg, c.who, { x: cx + tag.width + 10, y: ROW_H - 42 + tag.height / 2, font: 'body', size: SRC, fill: v('--neutral-700') });
      axes[k].push(cg);
    });
    y += ROW_H + GAP;
  });

  const take = placed(root, 0, 0, 'tradeoff-take').inner;
  hideNow(take);
  text(take, 'For prompt injection, no kind of guard is good on all three axes.', { x: x0, y: y + 22, font: 'heading', size: 32, weight: 600, fill: v('--neutral-950') });

  const src = el('g', { class: 'tradeoff-source' }, root);
  [
    'Our run: single run by the speaker on the same strings, 26 and 28 November 2026, local TITAN RTX. Attacks: email, hidden characters, multi-turn split.',
    'BELLS-O (2026) Tables 11 and moderation run; Datadog Security Labs, 15 October 2026; TypeSafe models page. Latencies are not like for like.',
  ].forEach((l, i) => text(src, l, { x: x0, y: 966 + i * 28, font: 'body', size: SRC, weight: 700, fill: v('--neutral-700') }));

  const beats: Beat[] = [
    { id: 'kinds', build: (tl, t0) => enterTween(tl, head, t0, { y: 12 }) },
    ...axes.map((gs, k) => ({
      id: `axis-${k}`,
      build: (tl: Parameters<Beat['build']>[0], t0: number) => {
        gs.forEach((g, i) => enterTween(tl, g, t0 + i * 0.08, { y: 12 }));
        if (k === axes.length - 1) enterTween(tl, take, t0 + 0.8, { y: 12 });
      },
    })),
  ];
  return createScene({ el: stage.svg, beats, onDestroy: () => stage.svg.remove() });
}

const slide: SlideDef = {
  id: '13a-no-free-lunch',
  title: TITLE,
  surface: 'light',
  archetype: 'table',
  notes:
    'Same five kinds as slide 11, each with one representative model. Encoders such as PIGuard and Prompt Guard 2 are cheap enough to run on every tool call, but in our run they blocked 22 and 12 of 33 harmless prompts. PIGuard detected 92.1% of injections in BELLS-O at 0.3% false positives on its benchmark set, yet in our run it missed the hidden-character line (its block on that prompt came from the visible sentence alone) and the last turn of the multi-turn split. Generative classifiers such as Qwen3Guard-Gen-0.6B blocked only 3 of 33 strict at about a fifth of a second, but caught only the email of our three attacks. Policy-following reasoning models depend on the policy you write: gpt-oss-safeguard-20b had 24.9% recall with one set of policy prompts and 89.0% in BELLS-O with another. Frontier judges such as GPT-5.2 cost about a second and money per call; they lead on jailbreaks (90.5%) but reached at most 69.2% on prompt injection in BELLS-O. Decision models such as Jev are fast (70 to 500 ms, VENDOR-REPORTED) and rarely flag harmless text, but Datadog showed a counterfeit policy in the judged text dropping recall from 82.90% to 3.88%. Enkrypt bundles several of these kinds behind one API; in our run it blocked 1 of 33 harmless prompts and also missed the hidden and multi-turn attacks. The practical consequence: run a guard in logging mode first, measure its false positives on your own traffic, and put deterministic controls behind it. Enkrypt\'s own researchers make the same usability argument in "No Free Lunch with Guardrails" (arXiv 2504.00441); I mention it because it is our company\'s paper. The claim on this slide is about prompt injection only: for content moderation, BELLS-O measured Qwen3Guard-Gen-8B at 94.9% detection, 0.0% false positives and 0.19 seconds, which is the exception.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
