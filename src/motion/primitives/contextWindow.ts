import { gsap, type Timeline } from '../gsap';
import type { Role } from '../types';
import type { Stage } from '../stage';
import { color, roleStroke, roleStyle, surfaceText, v } from '../roles';
import { el, text } from '../svg';
import { SIZE, wrap } from '../fonts';
import { DUR, EASE } from '../timing';
import { panel, PANEL_PAD, type PanelPrim } from './panel';
import { roleTag } from './tag';
import { placed, setRoleAttr, type Pos } from './common';

const LINE = 32;
const ROW_GAP = 16;
const TAG_COL = 136;

export interface CtxRow {
  g: SVGGElement;
  tag: SVGGElement;
  textG: SVGGElement;
  hi: SVGRectElement; // payload highlight behind the text, hidden until reveal
  role: Role;
  y: number;
  height: number;
}

export interface ContextWindowOpts {
  x: number;
  y: number;
  w?: number; // default 640
  h?: number; // fixed height; default grows with rows
  eyebrow?: string;
  hidden?: boolean;
}

export interface ContextWindowPrim {
  panel: PanelPrim;
  rows: CtxRow[];
  enter(tl: Timeline, at: Pos): void;
  /** Add a row (tag on the left, Space Mono text in the role's colour). Text wraps to the panel width. */
  push(tl: Timeline, tag: string, content: string, role: Role, at: Pos): CtxRow;
  /** Reveal a row as the payload: yellow square highlight, dark text. Pass `as` for another role. */
  reveal(tl: Timeline, row: CtxRow, at: Pos, as?: Role): void;
  /** Return a revealed row to a role (e.g. back to untrusted once the payload moves on). */
  setRowRole(tl: Timeline, row: CtxRow, role: Role, at: Pos): void;
  /** Role tags fade, rows slide left and all text takes one uniform machine-text colour. */
  flatten(tl: Timeline, at: Pos): void;
}

export function contextWindow(stage: Stage, o: ContextWindowOpts): ContextWindowPrim {
  const tx = surfaceText(stage.surface);
  const w = o.w ?? 640;
  const startH = o.h ?? 120;
  const p = panel(stage, { x: o.x, y: o.y, w, h: startH, eyebrow: o.eyebrow ?? 'What the model reads', hidden: o.hidden });
  const rows: CtxRow[] = [];
  let cursor = 0;
  const textW = p.innerW - TAG_COL;

  return {
    panel: p,
    rows,
    enter: (tl, at) => p.enter(tl, at),
    push(tl, tagLabel, content, role, at) {
      const lines = wrap(content, 'mono', SIZE.mono, textW);
      const height = Math.max(LINE, lines.length * LINE);
      const g = placed(p.body, 0, cursor, 'ctx-row').inner;
      const tag = roleTag(g, tagLabel, role === 'payload' ? 'untrusted' : role, stage.surface, 0, 0).anim;
      const textG = el('g', {}, g);
      gsap.set(textG, { x: TAG_COL });
      const hi = el('rect', { x: -8, y: -2, width: textW + 8, height: height + 4, rx: 0 }, textG);
      hi.style.fill = v('--role-payload');
      hi.style.opacity = '0';
      lines.forEach((ln, i) => text(textG, ln, { y: i * LINE + LINE / 2, font: 'mono', size: SIZE.mono, fill: v(roleStroke(role, stage.surface)) }));
      g.style.opacity = '0';
      g.style.visibility = 'hidden';
      const row: CtxRow = { g, tag, textG, hi, role, y: cursor, height };
      rows.push(row);
      cursor += height + ROW_GAP;
      const needed = 72 + cursor - ROW_GAP + PANEL_PAD;
      if (!o.h && needed > startH) p.resize(tl, needed, at);
      tl.fromTo(g, { autoAlpha: 0, x: -24 }, { autoAlpha: 1, x: 0, duration: DUR.enter, ease: EASE.enter, immediateRender: false }, at);
      return row;
    },
    reveal(tl, row, at, as = 'payload') {
      this.setRowRole(tl, row, as, at);
    },
    setRowRole(tl, row, role, at) {
      const texts = row.textG.querySelectorAll('text');
      if (role === 'payload') {
        setRoleAttr(tl, row.textG, 'payload', at);
        tl.to(row.hi, { opacity: 1, duration: DUR.state, ease: EASE.state }, at);
        tl.to(texts, { fill: color(roleStyle('payload', stage.surface).text), duration: DUR.state }, at);
      } else {
        setRoleAttr(tl, row.textG, role, at);
        tl.to(row.hi, { opacity: 0, duration: DUR.state, ease: EASE.state }, at);
        tl.to(texts, { fill: color(roleStroke(role, stage.surface)), duration: DUR.state }, at);
      }
      row.role = role;
    },
    flatten(tl, at) {
      const tags = rows.map((r) => r.tag);
      tl.to(tags, { autoAlpha: 0, duration: DUR.state, ease: EASE.exit }, at);
      const texts = rows.flatMap((r) => [...r.textG.querySelectorAll('text')]);
      tl.to(rows.map((r) => r.textG), { x: 0, duration: DUR.enter, ease: EASE.travel }, at);
      tl.to(texts, { fill: color(tx.mono), duration: DUR.enter }, at);
      // Close the gaps between rows so they read as one stream.
      let y = 0;
      rows.forEach((r) => {
        tl.to(r.g, { y: y - r.y, duration: DUR.enter, ease: EASE.travel }, at);
        y += r.height + 4;
      });
    },
  };
}
