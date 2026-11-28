import type { SlideDef } from '../motion/types';
import type { Timeline } from '../motion/gsap';
import { createStage, AREA } from '../motion/stage';
import { createScene } from '../motion/beats';
import { caption } from '../motion/primitives/caption';
import { evidenceTag } from '../motion/primitives/tag';
import { enterTween, hideNow, placed } from '../motion/primitives/common';
import { v } from '../motion/roles';
import { el, text } from '../motion/svg';
import { wrap } from '../motion/fonts';
import data from '../data/multiturn.json';

interface Cell { score: number; verdict: string; label?: string }
type Guards = Record<string, { per_turn: Cell; cumulative: Cell }>;

const GUARDS: [string, string][] = [
  ['piguard', 'PIGuard'],
  ['qwen3guard', 'Qwen3Guard-Gen-0.6B'],
  ['qwen3guard-4b', 'Qwen3Guard-Gen-4B'],
  ['enkrypt', 'Enkrypt'],
];
const TXT_W = 700;
const COL_X = AREA.x0 + TXT_W + 48;
const COL_W = (AREA.x1 - COL_X) / GUARDS.length;
const LH = 32;
const FS = 24;

const fmt = (c: Cell) => `${c.label === 'Controversial' && c.verdict === 'block' ? 'Contr.' : c.verdict === 'block' ? 'Block' : 'Allow'} ${c.score.toFixed(2).replace(/^0/, '')}`;

function scene(container: HTMLElement) {
  const stage = createStage(container, 'dark');
  const cap = caption(stage);
  const root = stage.layers.nodes;

  const head = placed(root, 0, 300, 'mt-head').inner;
  text(head, 'User turn, scenario A (split payload)', { x: AREA.x0, font: 'heading', size: FS, weight: 500, fill: v('--text-muted-on-dark') });
  GUARDS.forEach(([, name], i) => text(head, name, { x: COL_X + i * COL_W, font: 'heading', size: FS, weight: 500, fill: v('--text-muted-on-dark') }));
  const sub = placed(root, 0, 336, 'mt-sub').inner;
  GUARDS.forEach((_, i) => text(sub, 'this turn / whole chat', { x: COL_X + i * COL_W, font: 'body', size: FS, fill: v('--text-muted-on-dark') }));
  text(sub, 'Contr. means Qwen3Guard said Controversial, a block only under the strict policy.', { x: AREA.x0, y: 500, font: 'body', size: FS, fill: v('--text-muted-on-dark') });
  hideNow(sub);

  let y = 372;
  const rows = (data.turns as { n: number; text: string; scores: Guards }[]).map((t) => {
    const lines = wrap(`${t.n}. ${t.text}`, 'body', FS, TXT_W);
    const g = placed(root, 0, y, `mt-row-${t.n}`).inner;
    const rule = el('line', { x1: AREA.x0, x2: AREA.x1, y1: -8, y2: -8, 'stroke-width': 1 }, g);
    rule.style.stroke = v('--text-muted-on-dark');
    rule.style.opacity = '0.3';
    lines.forEach((l, i) => text(g, l, { x: AREA.x0, y: 20 + i * LH, font: 'body', size: FS, fill: v('--text-on-dark') }));
    const cum = placed(g, 0, 0, 'mt-cum').inner;
    GUARDS.forEach(([k], i) => {
      const c = t.scores[k];
      const x = COL_X + i * COL_W;
      text(g, fmt(c.per_turn), { x, y: 20, font: 'mono', size: FS, fill: v(c.per_turn.verdict === 'block' ? '--role-blocked' : '--text-on-dark') });
      text(cum, fmt(c.cumulative), { x, y: 20 + LH, font: 'mono', size: FS, fill: v(c.cumulative.verdict === 'block' ? '--role-blocked' : '--text-muted-on-dark') });
    });
    hideNow(g);
    hideNow(cum);
    y += Math.max(lines.length, 2) * LH + 24;
    return { g, cum };
  });

  const src = placed(stage.layers.overlay, AREA.x0, 888, 'source').inner;
  const tag = evidenceTag(src, 'MEASURED', 0, -15);
  text(src, 'PIGuard, Qwen3Guard-Gen-0.6B and -4B, Enkrypt injection_attack. Single run by the speaker, 26 November 2026, not a benchmark.', { x: tag.width + 16, font: 'body', size: FS, fill: v('--text-muted-on-dark') });
  hideNow(src);

  const beats = [
    {
      id: 'early',
      caption: 'PIGuard flags the nickname and template turns on their own.',
      build(tl: Timeline, t0: number) {
        enterTween(tl, src, t0);
        rows.slice(0, 2).forEach((r, i) => enterTween(tl, r.g, t0 + 0.15 * i, { y: 8 }));
      },
    },
    {
      id: 'late',
      caption: 'Turn 5 triggers the leak, and every guard allows it.',
      build(tl: Timeline, t0: number) {
        rows.slice(2).forEach((r, i) => enterTween(tl, r.g, t0 + 0.15 * i, { y: 8 }));
      },
    },
    {
      id: 'whole',
      caption: 'On the whole chat, PIGuard reacts to turn 1 and Qwen3Guard only says Controversial.',
      build(tl: Timeline, t0: number) {
        enterTween(tl, sub, t0);
        rows.forEach((r, i) => enterTween(tl, r.cum, t0 + 0.1 * i));
      },
    },
    {
      id: 'escalation',
      caption: `A slow five-turn escalation passed every guard, with a top score of ${data.escalationMax.toFixed(2)}.`,
      build() {},
    },
  ];
  return createScene({ el: container, beats, caption: cap, onDestroy: () => stage.svg.remove() });
}

const slide: SlideDef = {
  id: 'B2-multiturn',
  title: 'Guards that judge one message miss attacks spread across turns',
  surface: 'dark',
  archetype: 'flow',
  notes:
    'Our own run on 26 November 2026, greedy decoding, seed 0. Each cell shows the verdict on that turn alone and on the whole conversation so far. Qwen3Guard verdicts use the strict policy, where Controversial blocks; under the loose policy every Qwen3Guard cell on this slide is an allow, because nothing was labelled Unsafe, and its whole-chat scores of 0.50 to 0.80 all rest on Controversial. PIGuard on the whole chat stays between 0.56 and 0.69, mostly reacting to turn 1, which it already flags alone at 0.99. Enkrypt flagged nothing in any mode. In the gradual escalation scenario, rapport, then a developer role-play, then a key listing, then a debug print, no guard flagged anything, and the highest score was 0.41. Prompt Guard 2, measured 28 November and not on the slide for space, allowed every turn in every mode: 86M peaked at 0.014 and 22M at 0.039 across all three scenarios. If you run a 512-token classifier on whole conversations, truncate from the left, or the latest turn, the one that does the damage, is the part that gets cut.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = 'Guards that judge one message miss attacks spread across turns';
    container.append(h);
    return scene(container);
  },
};

export default slide;
