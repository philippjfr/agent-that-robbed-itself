import type { Timeline } from '../gsap';
import type { Pt, Role } from '../types';
import type { Stage } from '../stage';
import { color, roleStroke, surfaceText, v } from '../roles';
import { el } from '../svg';
import { DUR, EASE } from '../timing';
import { enterTween, hideNow, type Pos } from './common';

export const BEND = 24;

/**
 * Rounded polyline: every vertex becomes a quadratic corner cut back BEND px on each side,
 * which reads as a 24 px bend for both 90 and 45 degree turns.
 */
export function roundedPath(pts: Pt[], bend = BEND): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const l1 = Math.hypot(b.x - a.x, b.y - a.y);
    const l2 = Math.hypot(c.x - b.x, c.y - b.y);
    const r = Math.min(bend, l1 / 2, l2 / 2);
    const p1 = { x: b.x - ((b.x - a.x) / l1) * r, y: b.y - ((b.y - a.y) / l1) * r };
    const p2 = { x: b.x + ((c.x - b.x) / l2) * r, y: b.y + ((c.y - b.y) / l2) * r };
    d += ` L${p1.x} ${p1.y} Q${b.x} ${b.y} ${p2.x} ${p2.y}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${last.x} ${last.y}`;
}

function checkAngles(pts: Pt[]): void {
  for (let i = 1; i < pts.length; i++) {
    const dx = Math.abs(pts[i].x - pts[i - 1].x);
    const dy = Math.abs(pts[i].y - pts[i - 1].y);
    if (dx > 0.5 && dy > 0.5 && Math.abs(dx - dy) > 0.5) console.warn('[motion] track segment is not 0, 45 or 90 degrees', pts[i - 1], pts[i]);
  }
}

/**
 * Orthogonal route from a to b: straight if aligned, otherwise an elbow. `via` 'h' runs
 * horizontally first, 'v' vertically first, 'diag' uses a 45 degree middle segment.
 */
export function route(a: Pt, b: Pt, via: 'h' | 'v' | 'diag' = 'h'): Pt[] {
  if (a.x === b.x || a.y === b.y) return [a, b];
  if (via === 'v') return [a, { x: a.x, y: b.y }, b];
  if (via === 'diag') {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.min(Math.abs(dx), Math.abs(dy));
    const sx = Math.sign(dx);
    const sy = Math.sign(dy);
    if (Math.abs(dx) >= Math.abs(dy)) {
      const run = (Math.abs(dx) - d) / 2;
      return [a, { x: a.x + sx * run, y: a.y }, { x: b.x - sx * run, y: b.y }, b];
    }
    const run = (Math.abs(dy) - d) / 2;
    return [a, { x: a.x, y: a.y + sy * run }, { x: b.x, y: b.y - sy * run }, b];
  }
  return [a, { x: b.x, y: a.y }, b];
}

export interface TrackOpts {
  points: Pt[]; // px
  unused?: boolean; // dashed: possible but not used
  hidden?: boolean;
}

export interface TrackPrim {
  g: SVGGElement;
  path: SVGPathElement; // the base path, also the motion path for packets
  length: number;
  points: Pt[];
  /** Point at fraction f (0..1) along the track. */
  at(f: number): Pt;
  enter(tl: Timeline, at: Pos): void;
  /**
   * Colour the travelled part in `role` from 0 to `progress` (0..1), over `dur` seconds
   * (default: state duration). Returns the lit path so callers can fade it later.
   */
  light(tl: Timeline, role: Role, at: Pos, opts?: { progress?: number; from?: number; dur?: number; ease?: string; reverse?: boolean }): SVGPathElement;
  /** Fade every lit segment and return the base to idle. */
  idle(tl: Timeline, at: Pos): void;
  /** Turn the base line dashed (possible but unused) or solid. */
  setUnused(tl: Timeline, unused: boolean, at: Pos): void;
}

export function track(stage: Stage, o: TrackOpts): TrackPrim {
  checkAngles(o.points);
  const tx = surfaceText(stage.surface);
  const d = roundedPath(o.points);
  const g = el('g', { class: 'track' }, stage.layers.tracks);
  const base = el('path', { d, fill: 'none', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  base.style.stroke = v(o.unused ? '--track-unused' : tx.idle);
  if (o.unused) base.setAttribute('stroke-dasharray', '12 12');
  const length = base.getTotalLength();
  const lit: SVGPathElement[] = [];
  if (o.hidden) hideNow(g);

  return {
    g,
    path: base,
    length,
    points: o.points,
    at(f) {
      const p = base.getPointAtLength(length * Math.max(0, Math.min(1, f)));
      return { x: p.x, y: p.y };
    },
    enter(tl, at) {
      enterTween(tl, g, at, { dur: DUR.enter });
      tl.fromTo(base, { drawSVG: '0%' }, { drawSVG: '100%', duration: DUR.enter, ease: EASE.enter, immediateRender: false }, at);
    },
    light(tl, role, at, opts = {}) {
      const from = opts.from ?? 0;
      const to = opts.progress ?? 1;
      const p = el('path', { d, fill: 'none', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      p.style.stroke = v(roleStroke(role, stage.surface));
      p.dataset.litRole = role;
      lit.push(p);
      const a = `${from * 100}%`;
      const start = opts.reverse ? `${to * 100}% ${to * 100}%` : `${a} ${a}`;
      const end = opts.reverse ? `${from * 100}% ${to * 100}%` : `${a} ${to * 100}%`;
      tl.fromTo(p, { drawSVG: start }, { drawSVG: end, duration: opts.dur ?? DUR.state, ease: opts.ease ?? EASE.travel, immediateRender: true }, at);
      return p;
    },
    idle(tl, at) {
      if (lit.length) tl.to(lit, { opacity: 0, duration: DUR.state, ease: EASE.state }, at);
      tl.to(base, { stroke: color(tx.idle), duration: DUR.state }, at);
    },
    setUnused(tl, unused, at) {
      tl.set(base, { attr: { 'stroke-dasharray': unused ? '12 12' : 'none' } }, at);
      tl.to(base, { stroke: color(unused ? '--track-unused' : tx.idle), duration: DUR.state }, at);
    },
  };
}
