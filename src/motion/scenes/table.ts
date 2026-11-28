import type { Beat, EvidenceKind, SceneHandle, Surface } from '../types';
import { createScene } from '../beats';
import { createStage, AREA } from '../stage';
import { el, text } from '../svg';
import { textWidth, wrap } from '../fonts';
import { surfaceText, v } from '../roles';
import { evidenceTag } from '../primitives/tag';
import { enterTween, hideNow, placed } from '../primitives/common';

export interface TableRow {
  cells: string[];
  source: string;
  evidence: EvidenceKind;
}

export interface TableSpec {
  surface?: Surface;
  /** Optional sentence above the table, shown with the header row. */
  lead?: string;
  columns: { label: string; width: number }[];
  rows: TableRow[];
  /** Closing line on its own beat after the last row. */
  footer?: { text: string; source: string; evidence?: EvidenceKind };
  top?: number;
}

const FS = 26;
const LH = 34;
const SRC = 24;
const PAD = 18;
const GAP = 12;

/** Table archetype: header first, then one row per beat, then an optional footer line. */
export function table(spec: TableSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const surface = spec.surface ?? 'light';
    const stage = createStage(container, surface);
    const st = surfaceText(surface);
    const x0 = AREA.x0;
    const xs: number[] = [];
    let acc = x0;
    for (const c of spec.columns) {
      xs.push(acc);
      acc += c.width;
    }
    let y = spec.top ?? 200;

    const head = placed(stage.layers.nodes, 0, 0, 'table-head').inner;
    hideNow(head);
    if (spec.lead) {
      text(head, spec.lead, { x: x0, y: y + 18, font: 'body', size: FS, fill: v(st.muted) });
      y += 48;
    }
    spec.columns.forEach((c, i) => text(head, c.label, { x: xs[i] + PAD, y: y + 16, font: 'heading', size: 24, weight: 600, fill: v(st.eyebrow), caps: true, tracking: 0.1 }));
    y += 40;
    const rule = el('rect', { x: x0, y, width: acc - x0, height: 3 }, head);
    rule.style.fill = v(st.idle);
    y += GAP;

    const rows = spec.rows.map((r, i) => {
      const lines = r.cells.map((c, k) => wrap(c, k === 0 ? 'heading' : 'body', FS, spec.columns[k].width - 2 * PAD));
      const n = Math.max(...lines.map((l) => l.length));
      const h = PAD + n * LH + 14 + 28 + PAD;
      const g = placed(stage.layers.nodes, 0, y, 'table-row').inner;
      hideNow(g);
      const bg = el('rect', { x: x0, y: 0, width: acc - x0, height: h, rx: 12 }, g);
      // On dark, a lighter stripe matches the REPORTED tag fill and hides it; the row gaps suffice.
      bg.style.fill = v(i % 2 && surface === 'light' ? '--neutral-50' : st.panel);
      lines.forEach((ls, k) => ls.forEach((l, j) => text(g, l, { x: xs[k] + PAD, y: PAD + LH / 2 + j * LH, font: k === 0 ? 'heading' : 'body', size: FS, weight: k === 0 ? 600 : 400, fill: v(st.text) })));
      const sy = PAD + n * LH + 14;
      const tag = evidenceTag(g, r.evidence, xs[1] + PAD, sy);
      const sx = xs[1] + PAD + tag.width + 12;
      if (import.meta.env.DEV && sx + textWidth(r.source, 'body', SRC) > acc) console.warn(`[table] source may overflow: ${r.source}`);
      text(g, r.source, { x: sx, y: sy + tag.height / 2, font: 'body', size: SRC, fill: v(st.muted) });
      y += h + GAP;
      return g;
    });

    let foot: SVGGElement | null = null;
    if (spec.footer) {
      foot = placed(stage.layers.nodes, 0, y + 8, 'table-foot').inner;
      hideNow(foot);
      text(foot, spec.footer.text, { x: x0, y: 18, font: 'heading', size: 32, weight: 600, fill: v(st.text) });
      let fx = x0;
      if (spec.footer.evidence) fx += evidenceTag(foot, spec.footer.evidence, x0, 40).width + 12;
      text(foot, spec.footer.source, { x: fx, y: 56, font: 'body', size: SRC, fill: v(st.muted) });
      // Footer chrome starts at y 1029.
      if (import.meta.env.DEV && y + 8 + 68 > 1010) console.warn(`[table] footer ends at ${y + 76}px`);
    }

    const beats: Beat[] = [
      { id: 'head', build: (tl, t0) => enterTween(tl, head, t0, { y: 12 }) },
      ...rows.map((g, i) => ({ id: `row-${i}`, build: (tl: Parameters<Beat['build']>[0], t0: number) => enterTween(tl, g, t0, { y: 24 }) })),
    ];
    if (foot) beats.push({ id: 'footer', build: (tl, t0) => enterTween(tl, foot!, t0, { y: 12 }) });
    return createScene({ el: stage.svg, beats, onDestroy: () => stage.svg.remove() });
  };
}
