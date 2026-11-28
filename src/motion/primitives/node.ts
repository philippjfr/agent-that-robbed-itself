import type { Timeline } from '../gsap';
import type { Role } from '../types';
import type { Stage } from '../stage';
import { color, roleStyle, surfaceText, v } from '../roles';
import { el, text } from '../svg';
import { icon as drawIcon } from '../icons';
import { SIZE } from '../fonts';
import { DUR, EASE } from '../timing';
import { enterTween, hideNow, placed, setRoleAttr, type Pos } from './common';

export const NODE = 144;

export interface NodeOpts {
  x: number; // centre, px
  y: number;
  role: Role;
  icon?: string; // defaults to the role icon
  label?: string;
  sub?: string;
  size?: number;
  hidden?: boolean; // start invisible, to be shown with enter()
}

export interface NodePrim {
  g: SVGGElement;
  x: number;
  y: number;
  size: number;
  role: Role;
  /** Point on the node's edge facing (tx, ty) along the dominant axis or a 45 degree diagonal. */
  port(side: 'left' | 'right' | 'top' | 'bottom'): { x: number; y: number };
  enter(tl: Timeline, at: Pos): void;
  exit(tl: Timeline, at: Pos): void;
  /** Animate a role change: fill, corner radius and icon colour; optional icon swap. */
  setRole(tl: Timeline, role: Role, at: Pos, opts?: { icon?: string }): void;
  /** Dim to a ghost (e.g. a removed leg) without changing role. */
  dim(tl: Timeline, at: Pos, opacity?: number): void;
}

export function node(stage: Stage, o: NodeOpts): NodePrim {
  const size = o.size ?? NODE;
  const surface = stage.surface;
  const st = roleStyle(o.role, surface);
  const { outer: pos, inner: outer } = placed(stage.layers.nodes, o.x, o.y, 'node');
  const g = el('g', { 'data-role': o.role }, outer);
  const r = (role: Role) => (roleStyle(role, surface).radius * size) / NODE;
  const rect = el('rect', { x: -size / 2, y: -size / 2, width: size, height: size, rx: r(o.role) }, g);
  rect.style.fill = v(st.fill);
  const iconSize = (64 * size) / NODE;
  const icons = new Map<string, SVGGElement>();
  const mkIcon = (name: string, role: Role) => {
    const i = drawIcon(g, name, { size: iconSize, color: v(roleStyle(role, surface).text) });
    icons.set(name, i);
    return i;
  };
  let currentIcon = o.icon ?? st.icon ?? 'circle';
  mkIcon(currentIcon, o.role);
  const tx = surfaceText(surface);
  if (o.label) {
    text(outer, o.label, { y: size / 2 + 32, font: 'heading', size: SIZE.nodeLabel, weight: 500, fill: v(tx.text), anchor: 'middle' });
  }
  if (o.sub) {
    text(outer, o.sub, { y: size / 2 + (o.label ? 68 : 32), font: 'body', size: SIZE.nodeSub, fill: v(tx.muted), anchor: 'middle' });
  }
  if (o.hidden) hideNow(outer);

  let role = o.role;
  const prim: NodePrim = {
    g: pos,
    x: o.x,
    y: o.y,
    size,
    get role() {
      return role;
    },
    port(side) {
      const h = size / 2;
      return { left: { x: o.x - h, y: o.y }, right: { x: o.x + h, y: o.y }, top: { x: o.x, y: o.y - h }, bottom: { x: o.x, y: o.y + h } }[side];
    },
    enter(tl, at) {
      enterTween(tl, outer, at, { scale: 0.9 });
    },
    exit(tl, at) {
      tl.to(outer, { autoAlpha: 0, duration: DUR.state, ease: EASE.exit }, at);
    },
    setRole(tl, next, at, opts) {
      const ns = roleStyle(next, surface);
      tl.to(rect, { fill: color(ns.fill), attr: { rx: r(next) }, duration: DUR.state, ease: EASE.state }, at);
      setRoleAttr(tl, g, next, at);
      const want = opts?.icon ?? currentIcon;
      if (want !== currentIcon) {
        const old = icons.get(currentIcon)!;
        const neu = icons.get(want) ?? mkIcon(want, next);
        hideNow(neu);
        tl.to(old, { autoAlpha: 0, duration: DUR.state / 2 }, at);
        tl.to(neu, { autoAlpha: 1, duration: DUR.state / 2 }, `>`);
        currentIcon = want;
      }
      tl.to(icons.get(want)!, { stroke: color(ns.text), duration: DUR.state }, at);
      role = next;
    },
    dim(tl, at, opacity = 0.3) {
      tl.to(outer, { opacity, duration: DUR.state, ease: EASE.state }, at);
    },
  };
  return prim;
}
