import type { Timeline } from '../gsap';
import type { EvidenceKind, Role, Surface } from '../types';
import { EVIDENCE, roleStyle, v } from '../roles';
import { el, text } from '../svg';
import { SIZE, textWidth } from '../fonts';
import { enterTween, hideNow, placed, type Pos } from './common';

export interface TagPrim {
  g: SVGGElement;
  anim: SVGGElement;
  width: number;
  height: number;
  enter(tl: Timeline, at: Pos): void;
}

const PX = 12;
const PY = 6;

function draw(parent: Element, label: string, fill: string, fg: string, x: number, y: number, size: number, role?: Role): TagPrim {
  const { outer, inner: g } = placed(parent, x, y, 'tag');
  if (role === 'payload') g.dataset.role = 'payload';
  const w = Math.round(textWidth(label, 'heading', size, { caps: true, tracking: 0.15 }) + 2 * PX);
  const h = Math.round(size + 2 * PY + 4);
  const r = el('rect', { width: w, height: h, rx: role === 'payload' ? 0 : 6 }, g);
  r.style.fill = v(fill);
  text(g, label, { x: PX, y: h / 2 + 1, font: 'heading', size, weight: 500, fill: v(fg), caps: true, tracking: 0.15 });
  return { g: outer, anim: g, width: w, height: h, enter: (tl, at) => enterTween(tl, g, at) };
}

/** Evidence tag (MEASURED, SURVEY, VENDOR-REPORTED, REPORTED), top-left at (x, y). Only REPORTED changes fill on dark slides. */
export function evidenceTag(parent: Element, kind: EvidenceKind, x = 0, y = 0, opts: { hidden?: boolean } = {}): TagPrim {
  const s = EVIDENCE[kind];
  const t = draw(parent, kind, s.fill, s.text, x, y, SIZE.tag);
  if (opts.hidden) hideNow(t.anim);
  return t;
}

/** Role tag (SYSTEM, USER, DOC, TOOL, TOOL SPEC) in the role's fill. */
export function roleTag(parent: Element, label: string, role: Role, surface: Surface, x = 0, y = 0, opts: { hidden?: boolean; size?: number } = {}): TagPrim {
  const s = roleStyle(role, surface);
  const t = draw(parent, label, s.fill, s.text, x, y, opts.size ?? SIZE.tag, role);
  if (opts.hidden) hideNow(t.anim);
  return t;
}
