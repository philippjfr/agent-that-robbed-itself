import { gsap, type Timeline } from '../gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import type { Role, Surface } from '../types';
import { color, roleStyle, v } from '../roles';
import { el, text } from '../svg';
import { SIZE, textWidth } from '../fonts';
import { DUR, EASE } from '../timing';
import { enterTween, hideNow, placed, setRoleAttr, type Pos } from './common';

gsap.registerPlugin(ScrambleTextPlugin);

const H = 40;
const PX = 20;

export interface BadgeOpts {
  x: number; // centre
  y: number;
  text: string;
  role?: Role; // default: idle-styled neutral badge
  minWidth?: number;
  hidden?: boolean;
}

export interface BadgePrim {
  g: SVGGElement;
  enter(tl: Timeline, at: Pos): void;
  exit(tl: Timeline, at: Pos): void;
  /** Change the text; `scramble` runs a deterministic scramble (fixed charset, seeded by GSAP's tween progress). */
  swap(tl: Timeline, next: string, at: Pos, opts?: { scramble?: boolean; dur?: number }): void;
  setRole(tl: Timeline, role: Role, at: Pos): void;
}

/**
 * Pill for versions, hashes and counts. The width is fixed at creation from the longest text
 * you pass in `minWidth` or the initial text, so swaps do not reflow.
 */
export function badge(parent: Element, surface: Surface, o: BadgeOpts): BadgePrim {
  const role = o.role ?? 'idle';
  const st = roleStyle(role, surface);
  const w = Math.max(o.minWidth ?? 0, Math.round(textWidth(o.text, 'body', SIZE.badge) + 2 * PX));
  const { outer, inner: g } = placed(parent, o.x, o.y, 'badge');
  g.dataset.role = role;
  const r = el('rect', { x: -w / 2, y: -H / 2, width: w, height: H, rx: role === 'payload' ? 0 : H / 2 }, g);
  r.style.fill = v(st.fill);
  const t = text(g, o.text, { font: 'body', size: SIZE.badge, weight: 600, fill: v(st.text), anchor: 'middle' });
  if (o.hidden) hideNow(g);
  return {
    g: outer,
    enter: (tl, at) => enterTween(tl, g, at, { scale: 0.9 }),
    exit: (tl, at) => void tl.to(g, { autoAlpha: 0, duration: DUR.state, ease: EASE.exit }, at),
    swap(tl, next, at, opts = {}) {
      if (opts.scramble) {
        // ScrambleText uses Math.random internally; frames mid-scramble can differ between
        // renders, but every beat boundary lands on the final text.
        tl.to(t, { scrambleText: { text: next, chars: '0123456789abcdef', speed: 0.6 }, duration: opts.dur ?? 0.8, ease: 'none' }, at);
      } else {
        tl.to(t, { opacity: 0, duration: DUR.state / 2 }, at);
        tl.set(t, { textContent: next }, `>`);
        tl.to(t, { opacity: 1, duration: DUR.state / 2 }, `>`);
      }
    },
    setRole(tl, next, at) {
      const ns = roleStyle(next, surface);
      setRoleAttr(tl, g, next, at);
      tl.to(r, { fill: color(ns.fill), attr: { rx: next === 'payload' ? 0 : H / 2 }, duration: DUR.state }, at);
      tl.to(t, { fill: color(ns.text), duration: DUR.state }, at);
    },
  };
}
