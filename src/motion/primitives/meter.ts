import type { Timeline } from '../gsap';
import type { Surface } from '../types';
import { v } from '../roles';
import { el, text } from '../svg';
import { SIZE } from '../fonts';
import { DUR, EASE } from '../timing';
import { hideNow, placed, type Pos } from './common';

export interface MeterOpts {
  x: number; // top-left
  y: number;
  w: number;
  h?: number; // default 32
  value: number; // 0..100
  label?: string; // value label drawn right of the bar; default `${value}%`
  fill?: string; // token; default highlight colour for the surface
  hidden?: boolean;
}

export interface MeterPrim {
  g: SVGGElement;
  fill(tl: Timeline, at: Pos, dur?: number): void;
}

export function meter(parent: Element, surface: Surface, o: MeterOpts): MeterPrim {
  const h = o.h ?? 32;
  const light = surface === 'light';
  const { outer, inner } = placed(parent, o.x, o.y, 'meter');
  const track = el('rect', { width: o.w, height: h, rx: 4 }, inner);
  track.style.fill = v(light ? '--neutral-200' : '--lilac-800');
  const bar = el('rect', { width: (o.w * o.value) / 100, height: h, rx: 4 }, inner);
  bar.style.fill = v(o.fill ?? (light ? '--green-500' : '--green-400'));
  const lbl = text(inner, o.label ?? `${o.value}%`, { x: o.w + 24, y: h / 2, font: 'body', size: SIZE.bodyMin, weight: 600, fill: v(light ? '--neutral-950' : '--white') });
  if (o.hidden) hideNow(inner);
  return {
    g: outer,
    fill(tl, at, dur = DUR.bar) {
      tl.fromTo(inner, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, immediateRender: true }, at);
      tl.fromTo(bar, { attr: { width: 0 } }, { attr: { width: (o.w * o.value) / 100 }, duration: dur, ease: EASE.enter, immediateRender: true }, at);
      tl.fromTo(lbl, { opacity: 0 }, { opacity: 1, duration: DUR.state, immediateRender: true }, typeof at === 'number' ? at + dur * 0.6 : `${at}+=${dur * 0.6}`);
    },
  };
}
