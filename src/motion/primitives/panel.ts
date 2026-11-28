import type { Timeline } from '../gsap';
import type { Stage, LayerName } from '../stage';
import { surfaceText, v } from '../roles';
import { el, text } from '../svg';
import { SIZE } from '../fonts';
import { enterTween, exitTween, hideNow, placed, type Pos } from './common';

export interface PanelOpts {
  x: number; // top-left, px
  y: number;
  w: number;
  h: number;
  eyebrow?: string;
  layer?: LayerName;
  hidden?: boolean;
}

export interface PanelPrim {
  g: SVGGElement; // positioned group; animation targets its child
  bg: SVGRectElement;
  /** Content group, origin at the inner top-left (below the eyebrow, 32 px padding). */
  body: SVGGElement;
  x: number;
  y: number;
  w: number;
  h: number;
  innerW: number;
  enter(tl: Timeline, at: Pos): void;
  exit(tl: Timeline, at: Pos): void;
  /** Resize height (e.g. as rows are pushed). */
  resize(tl: Timeline, h: number, at: Pos, dur?: number): void;
}

export const PANEL_PAD = 32;

export function panel(stage: Stage, o: PanelOpts): PanelPrim {
  const tx = surfaceText(stage.surface);
  const { outer, inner: g } = placed(stage.layers[o.layer ?? 'nodes'], o.x, o.y, 'panel');
  const bg = el('rect', { width: o.w, height: o.h, rx: 12, 'stroke-width': 1.5 }, g);
  bg.style.fill = v(tx.panel);
  bg.style.stroke = v(tx.panelStroke);
  let top = PANEL_PAD;
  if (o.eyebrow) {
    text(g, o.eyebrow, { x: PANEL_PAD, y: PANEL_PAD + 8, font: 'heading', size: SIZE.eyebrow, weight: 500, fill: v(tx.eyebrow), caps: true, tracking: 0.15 });
    top = PANEL_PAD + 40;
  }
  const body = el('g', { transform: `translate(${PANEL_PAD} ${top})` }, g);
  if (o.hidden) hideNow(g);
  return {
    g: outer, bg, body, x: o.x, y: o.y, w: o.w, h: o.h, innerW: o.w - 2 * PANEL_PAD,
    enter: (tl, at) => enterTween(tl, g, at, { y: 16 }),
    exit: (tl, at) => exitTween(tl, g, at),
    resize: (tl, h, at, dur = 0.32) => void tl.to(bg, { attr: { height: h }, duration: dur, ease: 'power2.inOut' }, at),
  };
}
