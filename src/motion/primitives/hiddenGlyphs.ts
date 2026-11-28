import type { Timeline } from '../gsap';
import { v } from '../roles';
import { el } from '../svg';
import { hideNow, placed, type Pos } from './common';

export interface HiddenGlyphsPrim {
  g: SVGGElement;
  boxes: SVGRectElement[];
  width: number;
  height: number;
  /** Show every box with a short stagger; returns the duration. */
  enter(tl: Timeline, at: number, stagger?: number): number;
  /** Remove boxes one by one from the end; returns the duration. */
  drop(tl: Timeline, at: number, stagger?: number): number;
  hide(tl: Timeline, at: Pos): void;
}

const BW = 14;
const BH = 26;
const GAP = 6;
const ROW = 36;

/**
 * Dashed boxes that stand in for invisible characters. The deck never carries the encoded
 * characters, only this drawing of them.
 */
export function hiddenGlyphs(parent: Element, o: { x: number; y: number; count: number; perRow?: number }): HiddenGlyphsPrim {
  const per = o.perRow ?? o.count;
  const { outer, inner } = placed(parent, o.x, o.y, 'hidden-glyphs');
  const boxes = Array.from({ length: o.count }, (_, i) => {
    const r = el('rect', { x: (i % per) * (BW + GAP), y: Math.floor(i / per) * ROW, width: BW, height: BH, rx: 2, fill: 'none', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, inner);
    r.style.stroke = v('--lilac-300');
    hideNow(r);
    return r;
  });
  return {
    g: outer,
    boxes,
    width: per * (BW + GAP) - GAP,
    height: Math.ceil(o.count / per) * ROW - (ROW - BH),
    enter(tl, at, stagger = 0.01) {
      boxes.forEach((b, i) => tl.fromTo(b, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.16, immediateRender: false }, at + i * stagger));
      return 0.16 + boxes.length * stagger;
    },
    drop(tl, at, stagger = 0.025) {
      [...boxes].reverse().forEach((b, i) => tl.to(b, { autoAlpha: 0, y: 10, duration: 0.16, ease: 'power2.in' }, at + i * stagger));
      return 0.16 + boxes.length * stagger;
    },
    hide(tl, at) {
      tl.to(boxes, { autoAlpha: 0, duration: 0.32 }, at);
    },
  };
}
