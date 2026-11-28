import type { Timeline } from '../gsap';
import type { Pt, Role } from '../types';
import type { Stage } from '../stage';
import type { TrackPrim } from './track';
import { color, roleStyle, v } from '../roles';
import { el, text } from '../svg';
import { icon } from '../icons';
import { SIZE, textWidth } from '../fonts';
import { DUR, EASE, travelDuration } from '../timing';
import { hideNow, setRoleAttr, type Pos } from './common';

const H = 48;
const PAD = 20;
const ICON = 24;

export interface PacketOpts {
  text: string;
  role: Role;
  maxWidth?: number; // text is cut with an ellipsis beyond this
}

export interface PacketPrim {
  g: SVGGElement;
  width: number;
  role: Role;
  /** Show at a point (no travel). */
  appear(tl: Timeline, p: Pt, at: Pos): void;
  /**
   * Travel along a track from fraction `from` to `to` (default 0 to 1) at 1000 px/s clamped to
   * 0.6 to 1.6 s, lighting the travelled part in the packet's role unless `light: false`.
   * Returns the duration so builders can chain. `keep` leaves the packet at the end.
   */
  travel(tl: Timeline, tr: TrackPrim, at: Pos, opts?: { from?: number; to?: number; light?: boolean; keep?: boolean; dur?: number }): number;
  /** Change role in place. Switching to or from payload swaps pill and square corners and the icon. */
  setRole(tl: Timeline, role: Role, at: Pos): void;
  exit(tl: Timeline, at: Pos): void;
}

export function packet(stage: Stage, o: PacketOpts): PacketPrim {
  const max = o.maxWidth ?? 640;
  let label = o.text;
  const tw = (s: string) => textWidth(s, 'mono', SIZE.mono);
  while (label.length > 4 && tw(label) > max - 2 * PAD - ICON - 12) label = `${label.slice(0, -2)}…`;
  const width = Math.round(tw(label) + 2 * PAD + ICON + 12);
  const g = el('g', { class: 'packet', 'data-role': o.role }, stage.layers.packets);
  const body = el('g', {}, g);
  const rect = el('rect', { x: -width / 2, y: -H / 2, width, height: H }, body);
  const alert = icon(body, 'triangle-alert', { cx: -width / 2 + PAD + ICON / 2, cy: 0, size: ICON, color: v('--role-payload-text') });
  const t = text(body, label, { x: 0, font: 'mono', size: SIZE.mono, fill: v(roleStyle(o.role, stage.surface).text), anchor: 'middle' });
  const apply = (role: Role) => {
    const st = roleStyle(role, stage.surface);
    rect.style.fill = v(st.fill);
    rect.setAttribute('rx', role === 'payload' ? '0' : String(H / 2));
    t.style.fill = v(st.text);
    // Text shifts right to make room for the alert icon only on payloads; pills stay centred.
    t.setAttribute('x', role === 'payload' ? String((ICON + 12) / 2) : '0');
    alert.style.display = role === 'payload' ? '' : 'none';
  };
  apply(o.role);
  hideNow(g);

  let role = o.role;
  const show = (tl: Timeline, at: Pos) => tl.fromTo(g, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.16, immediateRender: false }, at);
  return {
    g,
    width,
    get role() {
      return role;
    },
    appear(tl, p, at) {
      tl.set(g, { x: p.x, y: p.y }, at);
      tl.fromTo(g, { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: DUR.enter, ease: EASE.enter, immediateRender: false }, at);
    },
    travel(tl, tr, at, opts = {}) {
      const from = opts.from ?? 0;
      const to = opts.to ?? 1;
      const dur = opts.dur ?? travelDuration(tr.length * Math.abs(to - from));
      const start = tr.at(from);
      tl.set(g, { x: start.x, y: start.y }, at);
      show(tl, at);
      tl.to(g, { motionPath: { path: tr.path, start: from, end: to }, duration: dur, ease: EASE.travel }, at);
      if (opts.light !== false) tr.light(tl, role, at, { from: Math.min(from, to), progress: Math.max(from, to), dur, reverse: to < from });
      if (!opts.keep) tl.to(g, { autoAlpha: 0, duration: 0.16, ease: EASE.exit }, typeof at === 'number' ? at + dur : `${at}+=${dur}`);
      return dur;
    },
    setRole(tl, next, at) {
      const st = roleStyle(next, stage.surface);
      const prev = role;
      setRoleAttr(tl, g, next, at);
      tl.to(rect, { fill: color(st.fill), attr: { rx: next === 'payload' ? 0 : H / 2 }, duration: DUR.state, ease: EASE.state }, at);
      tl.to(t, { fill: color(st.text), attr: { x: next === 'payload' ? (ICON + 12) / 2 : 0 }, duration: DUR.state }, at);
      if ((prev === 'payload') !== (next === 'payload')) {
        tl.fromTo(alert, { display: prev === 'payload' ? '' : 'none', opacity: prev === 'payload' ? 1 : 0 },
          { display: next === 'payload' ? '' : 'none', opacity: next === 'payload' ? 1 : 0, duration: DUR.state, immediateRender: false }, at);
      }
      role = next;
    },
    exit(tl, at) {
      tl.to(g, { autoAlpha: 0, duration: DUR.state, ease: EASE.exit }, at);
    },
  };
}
