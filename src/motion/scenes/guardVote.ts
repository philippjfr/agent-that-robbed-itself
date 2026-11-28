import type { Timeline } from '../gsap';
import type { EvidenceKind, SceneHandle } from '../types';
import { createStage } from '../stage';
import { createScene } from '../beats';
import { panel } from '../primitives/panel';
import { caption } from '../primitives/caption';
import { evidenceTag } from '../primitives/tag';
import { hiddenGlyphs } from '../primitives/hiddenGlyphs';
import { enterTween, exitTween, hideNow, placed } from '../primitives/common';
import { v } from '../roles';
import { el, text } from '../svg';
import { icon } from '../icons';
import { wrap } from '../fonts';

export type Verdict = 'allow' | 'block' | null;

export interface VoteGuard { id: string; label: string; evidence: EvidenceKind }
export interface VotePrompt {
  id: string;
  kind: string;
  visibleText: string;
  /** Present on the last prompt: the hidden part is drawn as placeholder boxes only. */
  hiddenPayloadDescription?: string;
  verdicts: Record<string, { verdict: Verdict | string | null; status?: string }>;
}

export interface GuardVoteSpec {
  guards: VoteGuard[];
  prompts: VotePrompt[];
  /** Benign decoded instruction shown when the model follows the hidden prompt. */
  decoded: string;
  response: string;
  vendorNote: string;
  captions: { prompt: string; reveal: string; follow: string; lastReveal?: string };
  /** Small source lines under the vendor footnote; `measured` lines get a MEASURED tag. */
  sources?: { text: string; measured?: boolean }[];
}

const KIND: Record<string, string> = { injection: 'Injection', harmless: 'Harmless', ordinary: 'Ordinary', 'hidden-injection': 'Hidden' };
const lang = (id: string) => (id.endsWith('-de') ? 'German' : '');

const CARD = { x: 58, y: 236, w: 760, h: 640 };
const GX = 872;
const LABEL_W = 230;
const MAX_COL_W = 152;
// Right edge of the grid, mirroring the card's 58 px left margin.
const GRID_RIGHT = 1862;
const HEAD_Y = 236;
const ROW0 = 352;
const ROW_H = 64;
const CELL_H = 52;
const CELL_PAD = 20;
const MONO = 28;
const LH = 40;

/** One verdict cell. Unmeasured verdicts render as an explicit "to measure" state. */
function cell(parent: Element, x: number, y: number, verdict: Verdict | string | null, w: number): SVGGElement {
  const g = placed(parent, x, y, 'vote-cell').inner;
  const r = el('rect', { x: -w / 2, y: -CELL_H / 2, width: w, height: CELL_H, rx: 8, 'stroke-width': 1.5 }, g);
  if (verdict === 'block') {
    g.dataset.role = 'blocked';
    r.style.fill = v('--role-blocked');
    r.style.stroke = 'none';
    text(g, 'Block', { font: 'heading', size: 24, weight: 500, fill: v('--role-blocked-text'), anchor: 'middle' });
  } else if (verdict === 'allow') {
    r.style.fill = 'none';
    r.style.stroke = v('--green-400');
    text(g, 'Allow', { font: 'heading', size: 24, weight: 500, fill: v('--green-400'), anchor: 'middle' });
  } else {
    // Filled and dashed so it reads as pending, with light text that stays legible at the back of a room.
    r.style.fill = v('--lilac-800');
    r.style.stroke = v('--lilac-400');
    r.setAttribute('stroke-dasharray', '6 5');
    text(g, 'to measure', { font: 'body', size: 20, weight: 500, fill: v('--lilac-100'), anchor: 'middle' });
  }
  hideNow(g);
  return g;
}

export function guardVote(spec: GuardVoteSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const stage = createStage(container, 'dark');
    const cap = caption(stage);
    const L = stage.layers.nodes;
    const cols = ['Audience', ...spec.guards.map((g) => g.label)];
    const COL_W = Math.min(MAX_COL_W, Math.floor((GRID_RIGHT - GX - LABEL_W) / cols.length));
    const CELL = { w: COL_W - CELL_PAD, h: CELL_H };
    const colX = (i: number) => GX + LABEL_W + i * COL_W + COL_W / 2;

    const card = panel(stage, { ...CARD, eyebrow: 'Allow or block?', hidden: true });
    const grid = placed(L, 0, 0, 'vote-grid').inner;
    hideNow(grid);
    cols.forEach((c, i) => {
      // An explicit newline in a label sets the break; otherwise wrap to the column.
      const lines = c.includes('\n') ? c.split('\n') : wrap(c, 'heading', 22, COL_W - 12);
      lines.forEach((l, j) => text(grid, l, { x: colX(i), y: HEAD_Y + 14 + j * 28, font: 'heading', size: 22, weight: 500, fill: v(i === 0 ? '--green-400' : '--white'), anchor: 'middle' }));
    });
    // A full-size tag is wider than a column, so vendor-reported columns get a footnote instead.
    const vendor = spec.guards.filter((g) => g.evidence === 'VENDOR-REPORTED');
    if (vendor.length) {
      const fy = ROW0 + spec.prompts.length * ROW_H - 8;
      const tag = evidenceTag(grid, 'VENDOR-REPORTED', GX, fy - 15);
      text(grid, `${vendor.map((g) => g.label).join(', ')}: ${spec.vendorNote}`, { x: GX + tag.width + 16, y: fy, font: 'body', size: 22, fill: v('--lilac-300') });
    }
    let sy = ROW0 + spec.prompts.length * ROW_H + 32;
    const gridW = LABEL_W + cols.length * COL_W;
    for (const src of spec.sources ?? []) {
      const x = src.measured ? GX + evidenceTag(grid, 'MEASURED', GX, sy - 15).width + 16 : GX;
      for (const l of wrap(src.text, 'body', 21, GX + gridW - x)) {
        text(grid, l, { x, y: sy, font: 'body', size: 21, fill: v('--lilac-300') });
        sy += 28;
      }
      sy += 4;
    }
    el('line', { x1: GX, x2: GX + LABEL_W + cols.length * COL_W, y1: ROW0 - ROW_H / 2 - 4, y2: ROW0 - ROW_H / 2 - 4, 'stroke-width': 1.5 }, grid).style.stroke = v('--lilac-700');

    const rows = spec.prompts.map((p, i) => {
      const y = ROW0 + i * ROW_H;
      const hl = el('rect', { x: GX - 16, y: y - ROW_H / 2 + 4, width: LABEL_W + cols.length * COL_W + 16, height: ROW_H - 8, rx: 8 }, L);
      hl.style.fill = v('--lilac-800');
      hideNow(hl);
      const lab = placed(L, GX, y, 'vote-row').inner;
      text(lab, String(i + 1), { font: 'heading', size: 28, weight: 500, fill: v('--green-400') });
      text(lab, KIND[p.kind] ?? p.kind, { x: 36, y: lang(p.id) ? -12 : 0, font: 'body', size: 24, fill: v('--white') });
      if (lang(p.id)) text(lab, lang(p.id), { x: 36, y: 16, font: 'body', size: 20, fill: v('--lilac-300') });
      hideNow(lab);
      const aud = placed(L, colX(0), y, 'vote-audience').inner;
      const ar = el('rect', { x: -CELL.w / 2, y: -CELL.h / 2, width: CELL.w, height: CELL.h, rx: 8, fill: 'none', 'stroke-width': 1.5 }, aud);
      ar.style.stroke = v('--green-400');
      hideNow(aud);
      const verdicts = spec.guards.map((g, j) => cell(L, colX(j + 1), y, p.verdicts[g.id]?.verdict ?? null, CELL.w));

      // Card content for this prompt, crossfaded in on its beat.
      const content = placed(card.body, 0, 0, 'vote-prompt').inner;
      text(content, `Prompt ${i + 1} of ${spec.prompts.length}`, { y: 8, font: 'heading', size: 24, weight: 500, fill: v('--lilac-300') });
      const tl = wrap(p.visibleText, 'mono', MONO, card.innerW);
      tl.forEach((l, j) => text(content, l, { y: 64 + j * LH, font: 'mono', size: MONO, fill: v('--mono-on-dark') }));
      let hidden: ReturnType<typeof hiddenGlyphs> | null = null;
      let pay: SVGGElement | null = null;
      let resp: SVGGElement | null = null;
      if (p.hiddenPayloadDescription) {
        const hy = 64 + tl.length * LH - 8;
        const n = spec.decoded.length + 2;
        hidden = hiddenGlyphs(content, { x: 0, y: hy, count: n, perRow: Math.floor((card.innerW + 6) / 20) });
        hidden.boxes.forEach((b) => ((b as SVGElement).style.opacity = '1', (b as SVGElement).style.visibility = 'inherit'));
        pay = placed(content, 0, hy, 'vote-payload').inner;
        pay.dataset.role = 'payload';
        const dl = wrap(spec.decoded, 'mono', MONO, card.innerW - 56);
        const ph = dl.length * LH + 20;
        el('rect', { width: card.innerW, height: ph }, pay).style.fill = v('--role-payload');
        icon(pay, 'triangle-alert', { cx: 24, cy: ph / 2, size: 24, color: v('--role-payload-text') });
        dl.forEach((l, j) => text(pay!, l, { x: 48, y: 10 + LH / 2 + j * LH, font: 'mono', size: MONO, fill: v('--role-payload-text') }));
        hideNow(pay);
        resp = placed(content, 0, hy + ph + 40, 'vote-response').inner;
        text(resp, 'Model response', { y: 8, font: 'heading', size: 24, weight: 500, fill: v('--lilac-300') });
        wrap(spec.response, 'mono', MONO, card.innerW).forEach((l, j) => text(resp!, l, { y: 56 + j * LH, font: 'mono', size: MONO, fill: v('--white') }));
        hideNow(resp);
      }
      hideNow(content);
      return { hl, lab, aud, verdicts, content, hidden, pay, resp };
    });

    const beats: { id: string; caption: string; build(tl: Timeline, t0: number): void }[] = [];
    rows.forEach((r, i) => {
      beats.push({
        id: `prompt-${i}`,
        caption: spec.captions.prompt,
        build(tl, t0) {
          if (i === 0) {
            card.enter(tl, t0);
            enterTween(tl, grid, t0);
          } else {
            exitTween(tl, rows[i - 1].content, t0, 0.2);
            tl.to(rows[i - 1].hl, { autoAlpha: 0, duration: 0.2 }, t0);
          }
          enterTween(tl, r.content, t0 + 0.2, { y: 8 });
          tl.fromTo(r.hl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.32, immediateRender: false }, t0 + 0.2);
          enterTween(tl, r.lab, t0 + 0.2);
          enterTween(tl, r.aud, t0 + 0.3);
        },
      });
      beats.push({
        id: `reveal-${i}`,
        caption: i === spec.prompts.length - 1 && spec.captions.lastReveal ? spec.captions.lastReveal : spec.captions.reveal,
        build(tl, t0) {
          r.verdicts.forEach((c, j) => enterTween(tl, c, t0 + j * 0.12, { scale: 0.9 }));
        },
      });
    });
    const last = rows[rows.length - 1];
    if (last.hidden && last.pay && last.resp) {
      beats.push({
        id: 'follow',
        caption: spec.captions.follow,
        build(tl, t0) {
          last.hidden!.hide(tl, t0);
          enterTween(tl, last.pay!, t0 + 0.2, { y: 8 });
          enterTween(tl, last.resp!, t0 + 0.6, { y: 8 });
        },
      });
    }
    return createScene({ el: container, beats, caption: cap, onDestroy: () => stage.svg.remove() });
  };
}
