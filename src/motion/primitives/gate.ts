import type { Timeline } from '../gsap';
import type { Pt } from '../types';
import type { Stage } from '../stage';
import { color, surfaceText, v } from '../roles';
import { el, text } from '../svg';
import { icon } from '../icons';
import { SIZE, textWidth } from '../fonts';
import { DUR, EASE } from '../timing';
import { enterTween, hideNow, placed, type Pos } from './common';

export interface GateOpts {
  at: Pt; // centre on the track
  orient?: 'v' | 'h'; // bar orientation; 'v' crosses a horizontal track
  label?: string; // e.g. 'Egress allowlist', drawn above the icon
  hidden?: boolean;
}

export type GateVerdict = 'pass' | 'block' | 'hold';

export interface GatePrim {
  g: SVGGElement;
  enter(tl: Timeline, at: Pos): void;
  /**
   * One sweep across the bar (no flashing), then the verdict: 'pass' turns the bar Green 400
   * briefly; 'block' shows a red badge with the reason; 'hold' shows a neutral Lilac badge,
   * since red is reserved for a control blocking an attack. Returns the sweep duration.
   */
  inspect(tl: Timeline, verdict: GateVerdict, at: Pos, reason?: string): number;
}

const LEN = 112;
const THICK = 16;

export function gate(stage: Stage, o: GateOpts): GatePrim {
  const tx = surfaceText(stage.surface);
  const vert = (o.orient ?? 'v') === 'v';
  const { outer, inner: g } = placed(stage.layers.overlay, o.at.x, o.at.y, 'gate');
  const bw = vert ? THICK : LEN;
  const bh = vert ? LEN : THICK;
  const bar = el('rect', { x: -bw / 2, y: -bh / 2, width: bw, height: bh, rx: THICK / 2 }, g);
  bar.style.fill = v('--white');
  const clipId = `gate-clip-${o.at.x}-${o.at.y}`;
  const clip = el('clipPath', { id: clipId }, stage.defs);
  el('rect', { x: -bw / 2, y: -bh / 2, width: bw, height: bh, rx: THICK / 2 }, clip);
  const sweep = el('rect', vert ? { x: -bw / 2, y: -bh / 2, width: bw, height: 24 } : { x: -bw / 2, y: -bh / 2, width: 24, height: bh }, g);
  sweep.setAttribute('clip-path', `url(#${clipId})`);
  sweep.style.fill = v('--lilac-300');
  sweep.style.opacity = '0';
  const ix = vert ? 0 : 0;
  const iy = vert ? -bh / 2 - 32 : -40;
  icon(g, 'shield-check', { cx: ix, cy: iy, size: 40, color: v(tx.text) });
  if (o.label) text(g, o.label, { y: iy - 40, font: 'heading', size: SIZE.nodeSub, weight: 500, fill: v(tx.muted), anchor: 'middle' });
  if (o.hidden) hideNow(g);

  return {
    g: outer,
    enter: (tl, at) => enterTween(tl, g, at, { scale: 0.8 }),
    inspect(tl, verdict, at, reason) {
      const sweepDur = 0.6;
      const travel = vert ? { y: bh - 24 } : { x: bw - 24 };
      tl.set(sweep, { opacity: 0.9, x: 0, y: 0 }, at);
      tl.to(sweep, { ...travel, duration: sweepDur, ease: 'power1.inOut' }, at);
      tl.to(sweep, { opacity: 0, duration: 0.12 }, `>-0.12`);
      const verdictAt = typeof at === 'number' ? at + sweepDur : `${at}+=${sweepDur}`;
      if (verdict === 'pass') {
        tl.to(bar, { fill: color('--green-400'), duration: DUR.state }, verdictAt);
        tl.to(bar, { fill: color('--white'), duration: DUR.state }, `>+0.4`);
      } else {
        const hold = verdict === 'hold';
        const b = placed(g, 0, (vert ? bh / 2 : THICK / 2) + 40, hold ? 'gate-hold' : 'gate-block').inner;
        b.dataset.role = hold ? 'hold' : 'blocked';
        const msg = reason ?? (hold ? 'Waiting' : 'Blocked');
        const fill = hold ? '--lilac-200' : '--role-blocked';
        const fg = hold ? '--lilac-900' : '--role-blocked-text';
        const w = textWidth(msg, 'body', SIZE.gateReason) + 32 + 40;
        const r = el('rect', { x: -w / 2, y: -24, width: w, height: 48, rx: 24 }, b);
        r.style.fill = v(fill);
        icon(b, hold ? 'hourglass' : 'shield-x', { cx: -w / 2 + 16 + 14, cy: 0, size: 28, color: v(fg) });
        text(b, msg, { x: 20, font: 'body', size: SIZE.gateReason, weight: 600, fill: v(fg), anchor: 'middle' });
        hideNow(b);
        tl.to(bar, { fill: color(fill), duration: DUR.state }, verdictAt);
        tl.fromTo(b, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: DUR.enter, ease: EASE.enter, immediateRender: false }, verdictAt);
      }
      return sweepDur;
    },
  };
}
