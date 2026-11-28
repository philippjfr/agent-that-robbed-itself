import type { Timeline } from '../gsap';
import type { Beat, EvidenceKind, SceneHandle, Surface } from '../types';
import { createScene } from '../beats';
import { createStage, AREA } from '../stage';
import { el, text } from '../svg';
import { textWidth, wrap } from '../fonts';
import { icon } from '../icons';
import { surfaceText, v } from '../roles';
import { DUR, EASE } from '../timing';
import { evidenceTag } from '../primitives/tag';
import { enterTween, hideNow, placed } from '../primitives/common';

export interface CardLine {
  /** Small label above the text, e.g. "Weakness". */
  label?: string;
  text: string;
  mono?: boolean;
}

export interface Card {
  /** Lucide icon name. */
  icon: string;
  eyebrow?: string;
  heading: string;
  lines?: CardLine[];
  source?: string;
  evidence?: EvidenceKind;
  /** Columns this card spans; a card that does not fit the current row starts a new one. */
  span?: number;
  /** Low-key card: no icon, caption-sized muted text, short height (slide 2 disclosure). */
  quiet?: boolean;
}

/** A labelled stretch of a horizontal line above the cards, in column units (slide 2). */
export interface CardSegment {
  label: string;
  span: number;
  color: string;
  icon?: string;
}

export interface CardsSpec {
  surface?: Surface;
  cols: number;
  cards: Card[];
  segments?: CardSegment[];
  /** Line under the cards, shown with the last card. */
  footer?: { text: string; source?: string; evidence?: EvidenceKind; /** Second, untagged line below. */ note?: string };
  /** Final beat: the cards dim and this sentence takes the centre of the slide. */
  closing?: string;
  top?: number;
  gap?: number;
  headingSize?: number;
  bodySize?: number;
}

const PAD = 32;
const ICON = 40;
const SEG_H = 96;

interface Laid { card: Card; row: number; col: number; span: number }

function layout(cards: Card[], cols: number): Laid[] {
  let row = 0;
  let col = 0;
  return cards.map((card) => {
    const span = Math.min(cols, card.span ?? 1);
    if (col + span > cols) {
      row++;
      col = 0;
    }
    const out = { card, row, col, span };
    col += span;
    return out;
  });
}

/** Statement and columns archetype: Lilac 950 cards (Neutral 50 on white) that enter one per beat. */
export function cards(spec: CardsSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const surface = spec.surface ?? 'dark';
    const stage = createStage(container, surface);
    const st = surfaceText(surface);
    const light = surface === 'light';
    const gap = spec.gap ?? 24;
    const hs = spec.headingSize ?? 32;
    const bs = spec.bodySize ?? 26;
    const hLH = Math.round(hs * 1.25);
    const bLH = Math.round(bs * 1.3);
    const colW = (AREA.x1 - AREA.x0 - gap * (spec.cols - 1)) / spec.cols;
    const spanW = (n: number) => n * colW + (n - 1) * gap;
    const accent = light ? '--green-800' : '--green-400';
    let top = spec.top ?? 300;
    const beats: Beat[] = [];

    if (spec.segments?.length) {
      const g = el('g', { class: 'card-segments' }, stage.layers.tracks);
      hideNow(g);
      const y = top + SEG_H - 20;
      let col = 0;
      const parts = spec.segments.map((s, i) => {
        const x0 = AREA.x0 + col * (colW + gap);
        const x1 = x0 + spanW(s.span);
        col += s.span;
        const bar = el('line', { x1: x0 + (i ? 12 : 6), x2: x1 - 6, y1: y, y2: y, 'stroke-width': 12, 'stroke-linecap': 'round' }, g);
        bar.style.stroke = v(s.color);
        const lbl = el('g', {}, g);
        let lx = x0;
        if (s.icon) {
          icon(lbl, s.icon, { cx: x0 + 16, cy: y - 40, size: 32, color: v(s.color) });
          lx += 44;
        }
        text(lbl, s.label, { x: lx, y: y - 40, font: 'heading', size: 30, weight: 500, fill: v(st.text) });
        return { bar, lbl };
      });
      beats.push({
        id: 'segments',
        build(tl, t0) {
          tl.set(g, { autoAlpha: 1 }, t0);
          parts.forEach((p, i) => {
            const at = t0 + i * 0.5;
            tl.fromTo(p.bar, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.6, ease: EASE.travel, immediateRender: true }, at);
            tl.fromTo(p.lbl, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: DUR.state, ease: EASE.enter, immediateRender: true }, at + 0.2);
          });
        },
      });
      top += SEG_H + 24;
    }

    const laid = layout(spec.cards, spec.cols);
    // Measure first so every card in a row shares the tallest card's height.
    const contents = laid.map(({ card, span }) => {
      const inner = spanW(span) - 2 * PAD;
      const blocks: { kind: 'eyebrow' | 'heading' | 'label' | 'body' | 'mono' | 'source'; text: string; y: number }[] = [];
      if (card.quiet) {
        const ls = wrap(card.heading, 'body', 28, inner);
        ls.forEach((l, i) => blocks.push({ kind: 'source', text: l, y: 24 + i * 38 + 16 }));
        return { blocks, h: 48 + ls.length * 38 - 6, inner };
      }
      let y = PAD + ICON + 24;
      wrap(card.heading, 'heading', hs, inner).forEach((l, i) => blocks.push({ kind: 'heading', text: l, y: y + i * hLH + hs / 2 }));
      y += wrap(card.heading, 'heading', hs, inner).length * hLH;
      for (const line of card.lines ?? []) {
        y += 20;
        if (line.label) {
          blocks.push({ kind: 'label', text: line.label, y: y + 12 });
          y += 36;
        }
        const font = line.mono ? 'mono' : 'body';
        const ls = wrap(line.text, font, bs, inner);
        ls.forEach((l, i) => blocks.push({ kind: line.mono ? 'mono' : 'body', text: l, y: y + i * bLH + bs / 2 }));
        y += ls.length * bLH;
      }
      if (card.source) {
        y += 24;
        const ls = wrap(card.source, 'body', 24, inner);
        ls.forEach((l, i) => blocks.push({ kind: 'source', text: l, y: y + i * 32 + 12 }));
        y += ls.length * 32;
      }
      if (card.evidence) y += 8 + 34;
      return { blocks, h: y + PAD, inner };
    });
    const rows = Math.max(...laid.map((l) => l.row)) + 1;
    const rowH = Array.from({ length: rows }, (_, r) => Math.max(...contents.filter((_, i) => laid[i].row === r).map((c) => c.h)));
    const rowY = rowH.map((_, r) => top + rowH.slice(0, r).reduce((a, b) => a + b + gap, 0));

    laid.forEach(({ card, row, col, span }, i) => {
      const c = contents[i];
      const x = AREA.x0 + col * (colW + gap);
      const w = spanW(span);
      const h = rowH[row];
      const { inner } = placed(stage.layers.nodes, x, rowY[row], 'card');
      hideNow(inner);
      el('rect', { width: w, height: h, rx: 12 }, inner).style.fill = v(st.panel);
      if (!card.quiet) icon(inner, card.icon, { cx: PAD + ICON / 2, cy: PAD + ICON / 2, size: ICON, color: v(accent) });
      if (card.eyebrow) {
        text(inner, card.eyebrow, { x: PAD + ICON + 16, y: PAD + ICON / 2, font: 'heading', size: 24, weight: 500, fill: v(st.eyebrow), caps: true, tracking: 0.1 });
      }
      for (const b of c.blocks) {
        const style = {
          heading: { font: 'heading', size: hs, weight: 500, fill: st.text },
          label: { font: 'heading', size: 24, weight: 600, fill: accent },
          body: { font: 'body', size: bs, weight: 400, fill: st.text },
          mono: { font: 'mono', size: bs, weight: 400, fill: st.mono },
          source: { font: 'body', size: card.quiet ? 28 : 24, weight: 400, fill: st.muted },
          eyebrow: { font: 'heading', size: 24, weight: 500, fill: st.eyebrow },
        }[b.kind] as { font: 'heading' | 'body' | 'mono'; size: number; weight: number; fill: string };
        text(inner, b.text, { x: PAD, y: b.y, font: style.font, size: style.size, weight: style.weight, fill: v(style.fill) });
      }
      if (card.evidence) evidenceTag(inner, card.evidence, PAD, c.h - PAD - 34);
      if (import.meta.env.DEV && c.h > h + 1) console.warn(`[cards] card ${i} overflows`);
      beats.push({ id: `card-${i}`, build: (tl: Timeline, t0: number) => enterTween(tl, inner, t0, { y: 24 }) });
    });

    const bottom = rowY[rows - 1] + rowH[rows - 1];
    if (import.meta.env.DEV && bottom > AREA.captionY1) console.warn(`[cards] cards end at ${bottom}px`);

    if (spec.footer) {
      const { inner } = placed(stage.layers.nodes, AREA.x0, bottom + (spec.footer.note ? 36 : 48), 'card-footer');
      hideNow(inner);
      let x = 0;
      if (spec.footer.evidence) x = evidenceTag(inner, spec.footer.evidence, 0, -17).width + 16;
      text(inner, spec.footer.text, { x, y: 0, font: 'body', size: 24, fill: v(st.muted) });
      if (spec.footer.source) {
        const sx = x + textWidth(spec.footer.text, 'body', 24) + 12;
        text(inner, spec.footer.source, { x: sx, y: 0, font: 'body', size: 24, fill: v(st.muted) });
      }
      if (spec.footer.note) text(inner, spec.footer.note, { x: 0, y: 34, font: 'body', size: 21, fill: v(st.muted) });
      const last = beats[beats.length - 1];
      const build = last.build;
      last.build = (tl, t0) => {
        build(tl, t0);
        enterTween(tl, inner, t0 + DUR.enter, { y: 8 });
      };
    }

    if (spec.closing) {
      const { inner } = placed(stage.layers.overlay, AREA.x0, 0, 'card-closing');
      hideNow(inner);
      const w = AREA.x1 - AREA.x0;
      const lines = wrap(spec.closing, 'heading', 56, w - 160);
      const lh = 72;
      const y0 = 600 - (lines.length * lh) / 2;
      const bg = el('rect', { x: 0, y: y0 - lh / 2 - 40, width: w, height: (lines.length - 1) * lh + lh + 80, rx: 16 }, inner);
      bg.style.fill = v(spec.surface === 'light' ? '--white' : '--panel-dark');
      bg.style.stroke = v(spec.surface === 'light' ? '--neutral-200' : '--panel-dark-stroke');
      lines.forEach((l, k) => text(inner, l, { x: w / 2, y: y0 + k * lh, font: 'heading', size: 56, weight: 600, fill: v(st.text), anchor: 'middle' }));
      const nodes = stage.layers.nodes;
      beats.push({
        id: 'closing',
        build: (tl, t0) => {
          tl.to(nodes, { opacity: 0.2, duration: DUR.state, ease: EASE.state }, t0);
          enterTween(tl, inner, t0 + DUR.state / 2, { y: 16 });
        },
      });
    }

    return createScene({ el: stage.svg, beats, onDestroy: () => stage.svg.remove() });
  };
}
