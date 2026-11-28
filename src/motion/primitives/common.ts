import type { Timeline } from '../gsap';
import type { Role } from '../types';
import { DUR, EASE } from '../timing';

export type Pos = number | string;

/**
 * Positioned outer group plus an inner group for animation. GSAP tweens of x, y and scale
 * replace an element's transform attribute, so motion must never target the positioned one.
 */
export function placed(parent: Element, x: number, y: number, cls: string): { outer: SVGGElement; inner: SVGGElement } {
  const outer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  outer.setAttribute('transform', `translate(${x} ${y})`);
  outer.setAttribute('class', cls);
  const inner = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  outer.append(inner);
  parent.append(outer);
  return { outer, inner };
}

/** Fade and lift an element in. Uses fromTo so the hidden state renders at time 0. */
export function enterTween(tl: Timeline, target: Element, at: Pos, opts: { y?: number; scale?: number; dur?: number } = {}): void {
  tl.fromTo(
    target,
    { autoAlpha: 0, y: opts.y ?? 0, scale: opts.scale ?? 1, transformOrigin: '50% 50%' },
    { autoAlpha: 1, y: 0, scale: 1, duration: opts.dur ?? DUR.enter, ease: EASE.enter, immediateRender: true },
    at,
  );
}

export function exitTween(tl: Timeline, target: Element, at: Pos, dur: number = DUR.state): void {
  tl.to(target, { autoAlpha: 0, duration: dur, ease: EASE.exit }, at);
}

/** Record the role on the element so the single-yellow assertion and CSS can see it. */
export function setRoleAttr(tl: Timeline, target: Element, role: Role, at: Pos): void {
  tl.set(target, { attr: { 'data-role': role } }, at);
}

/** Hide initially without a tween, so a primitive created for a later beat is invisible at t=0. */
export function hideNow(target: Element): void {
  (target as SVGElement).style.opacity = '0';
  (target as SVGElement).style.visibility = 'hidden';
}
