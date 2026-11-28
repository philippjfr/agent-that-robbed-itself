import type { Timeline } from '../gsap';
import type { EvidenceKind } from '../types';
import { v } from '../roles';
import { el, text } from '../svg';
import { textWidth } from '../fonts';
import { evidenceTag } from './tag';
import type { Pos } from './common';

/** Chart type sizes from DESIGN.md "Charts" and section 3. */
export const CHART = { label: 24, data: 24, source: 21, legend: 24, swatch: 20 } as const;

/**
 * Types `full` into `t` one character at a time. Driven by tween progress rather than a
 * text plugin so any seek position renders the same substring.
 */
export function typeIn(tl: Timeline, t: SVGTextElement, full: string, at: Pos, dur = 0.36): void {
  const state = { n: 0 };
  t.textContent = '';
  tl.fromTo(
    state,
    { n: 0 },
    {
      n: full.length,
      duration: dur,
      ease: 'none',
      immediateRender: true,
      onUpdate: () => {
        t.textContent = full.slice(0, Math.round(state.n));
      },
    },
    at,
  );
}

/** Source line in Caption style with the evidence tag after it, on one baseline. */
/** Multi-line sources stack upwards from `y`, so the last line (with the tag) keeps the baseline. */
export function sourceLine(parent: Element, x: number, y: number, source: string | string[], kind: EvidenceKind): SVGGElement {
  const g = el('g', { class: 'chart-source' }, parent);
  const lines = typeof source === 'string' ? [source] : source;
  // Tag first: text widths are estimates, so a tag placed after the text drifts.
  const tag = evidenceTag(g, kind, x, y - 16);
  const tx = x + tag.width + 16;
  lines.forEach((line, i) => {
    text(g, line, { x: tx, y: y - (lines.length - 1 - i) * 30, font: 'body', size: CHART.source, weight: 700, fill: v('--neutral-700') });
  });
  return g;
}

export interface LegendItem { label: string; fill: string; shape?: 'rect' | 'circle' }

/** Horizontal legend; returns its width so callers can right-align it. */
export function legend(parent: Element, x: number, y: number, items: LegendItem[], opts: { vertical?: boolean } = {}): { g: SVGGElement; width: number } {
  const g = el('g', { class: 'chart-legend', transform: `translate(${x} ${y})` }, parent);
  let cx = 0;
  let cy = 0;
  let width = 0;
  for (const it of items) {
    const s = CHART.swatch;
    const sw = it.shape === 'circle'
      ? el('circle', { cx: cx + s / 2, cy, r: s / 2 }, g)
      : el('rect', { x: cx, y: cy - s / 2, width: s, height: s, rx: 4 }, g);
    sw.style.fill = v(it.fill);
    text(g, it.label, { x: cx + s + 12, y: cy, font: 'body', size: CHART.legend, fill: v('--neutral-950') });
    const w = s + 12 + textWidth(it.label, 'body', CHART.legend);
    width = Math.max(width, opts.vertical ? w : cx + w);
    if (opts.vertical) cy += 40;
    else cx += w + 40;
  }
  return { g, width };
}
