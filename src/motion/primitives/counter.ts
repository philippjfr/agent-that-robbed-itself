import type { Timeline } from '../gsap';
import type { Surface } from '../types';
import { v } from '../roles';
import { text } from '../svg';
import { SIZE } from '../fonts';
import { DUR, EASE } from '../timing';
import { enterTween, hideNow, placed, type Pos } from './common';

export interface CounterOpts {
  x: number;
  y: number; // text centre line
  value: number;
  decimals?: number;
  suffix?: string; // e.g. '%'
  prefix?: string;
  size?: number; // default stat size 107
  anchor?: 'start' | 'middle' | 'end';
  hidden?: boolean;
}

export interface CounterPrim {
  g: SVGGElement;
  enter(tl: Timeline, at: Pos): void;
  /** Count from 0 (or `from`) to the value. */
  count(tl: Timeline, at: Pos, opts?: { from?: number; dur?: number }): void;
}

const fmt = (n: number, d: number) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Stat number: Green 400 on dark; Neutral 950 with the unit in Green 800 on white. */
export function counter(parent: Element, surface: Surface, o: CounterOpts): CounterPrim {
  const d = o.decimals ?? 0;
  const light = surface === 'light';
  const { outer, inner } = placed(parent, o.x, o.y, 'counter');
  const t = text(inner, '', { font: 'heading', size: o.size ?? SIZE.stat, weight: 500, fill: v(light ? '--neutral-950' : '--green-400'), anchor: o.anchor ?? 'start', tracking: -0.02 });
  const num = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
  const unit = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
  if (light) unit.style.fill = v('--green-800');
  t.append(num, unit);
  num.textContent = `${o.prefix ?? ''}${fmt(o.value, d)}`;
  unit.textContent = o.suffix ?? '';
  if (o.hidden) hideNow(inner);
  return {
    g: outer,
    enter: (tl, at) => enterTween(tl, inner, at, { y: 16 }),
    count(tl, at, opts = {}) {
      const state = { n: opts.from ?? 0 };
      tl.fromTo(state, { n: opts.from ?? 0 }, {
        n: o.value,
        duration: opts.dur ?? DUR.bar,
        ease: EASE.enter,
        immediateRender: true,
        onUpdate: () => void (num.textContent = `${o.prefix ?? ''}${fmt(state.n, d)}`),
      }, at);
    },
  };
}
