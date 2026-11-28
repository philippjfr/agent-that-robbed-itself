import type { Timeline } from '../gsap';
import type { EvidenceKind, SceneHandle, Surface } from '../types';
import { createScene } from '../beats';
import { createStage, AREA } from '../stage';
import { el, text } from '../svg';
import { wrap } from '../fonts';
import { color, surfaceText, v } from '../roles';
import { DUR, EASE } from '../timing';
import { counter } from '../primitives/counter';
import { meter } from '../primitives/meter';
import { evidenceTag } from '../primitives/tag';
import { enterTween, hideNow, placed } from '../primitives/common';

/** Visual under a stat number: a row of nodes that light in sequence, or a meter that fills. */
export type StatVisual = { type: 'nodes'; count: number; lit?: number } | { type: 'meter'; value: number };

export interface StatItem {
  kind?: 'stat';
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** false shows the final number at once, e.g. when a node row already does the counting. */
  count?: boolean;
  visual?: StatVisual;
  /** When the measurement was made, shown above the number so old results are not read as current. */
  date?: string;
  caption: string;
  source: string;
  evidence: EvidenceKind;
}

export interface ListItem {
  kind: 'list';
  heading: string;
  rows: string[];
  source: string;
  evidence: EvidenceKind;
}

export interface StatSpec {
  surface: Surface;
  /** One column and one beat per item, laid out left to right. */
  items: (StatItem | ListItem)[];
  top?: number;
}

const GAP = 64;
const CAP = 28;
const CAP_LH = 38;
const SRC = 22;

export function stat(spec: StatSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const stage = createStage(container, spec.surface);
    const st = surfaceText(spec.surface);
    const light = spec.surface === 'light';
    const n = spec.items.length;
    const colW = (AREA.x1 - AREA.x0 - GAP * (n - 1)) / n;
    const top = spec.top ?? 400;

    const beats = spec.items.map((item, i) => {
      const { outer, inner } = placed(stage.layers.nodes, AREA.x0 + i * (colW + GAP), top, 'stat-col');
      outer.dataset.stat = String(i);
      hideNow(inner);
      const tail = el('g', {}, inner);
      hideNow(tail);
      let y: number;
      let build: (tl: Timeline, t0: number) => void;

      if (item.kind === 'list') {
        text(inner, item.heading, { y: 20, font: 'heading', size: 45, weight: 600, fill: v(st.text) });
        const rows = item.rows.map((r, j) => {
          const g = el('g', {}, inner);
          const ry = 100 + j * 64;
          el('rect', { x: 0, y: ry - 4, width: 8, height: 8, rx: 2 }, g).style.fill = v(light ? '--green-800' : '--green-400');
          text(g, r, { x: 28, y: ry, font: 'body', size: CAP, fill: v(st.text) });
          hideNow(g);
          return g;
        });
        y = 100 + item.rows.length * 64;
        build = (tl, t0) => {
          enterTween(tl, inner, t0, { y: 16 });
          rows.forEach((g, j) => enterTween(tl, g, t0 + DUR.state + j * DUR.stagger, { y: 8 }));
          enterTween(tl, tail, t0 + DUR.state + rows.length * DUR.stagger + DUR.state);
        };
      } else {
        if (item.date) text(inner, item.date, { y: -96, font: 'heading', size: 30, weight: 600, fill: v(light ? '--eyebrow-on-light' : '--eyebrow-on-dark') });
        const num = counter(inner, spec.surface, { x: 0, y: 0, value: item.value, decimals: item.decimals, prefix: item.prefix, suffix: item.suffix });
        y = 90;
        let visual: ((tl: Timeline, at: number) => number) | null = null;
        const vis = item.visual;
        if (vis?.type === 'nodes') {
          const size = 32;
          const gap = Math.min(16, (colW - vis.count * size) / Math.max(1, vis.count - 1));
          const off = light ? '--neutral-200' : '--lilac-800';
          const on = light ? '--role-agent-light' : '--lilac-400';
          const cells = Array.from({ length: vis.count }, (_, k) => {
            const r = el('rect', { x: k * (size + gap), y, width: size, height: size, rx: 8 }, inner);
            r.style.fill = v(off);
            return r;
          });
          const lit = vis.lit ?? vis.count;
          visual = (tl, at) => {
            const step = Math.min(DUR.stagger * 1.25, 1.4 / lit);
            cells.slice(0, lit).forEach((r, k) => {
              tl.fromTo(r, { fill: color(off) }, { fill: color(on), duration: DUR.state, ease: EASE.state, immediateRender: false }, at + k * step);
            });
            return step * (lit - 1) + DUR.state;
          };
          y += size + 48;
        } else if (vis?.type === 'meter') {
          const m = meter(inner, spec.surface, { x: 0, y, w: colW, h: 24, value: vis.value, label: '' });
          visual = (tl, at) => (m.fill(tl, at, DUR.bar * 1.3), DUR.bar * 1.3);
          y += 24 + 48;
        } else {
          y += 8;
        }
        const countDur = 1.3;
        build = (tl, t0) => {
          enterTween(tl, inner, t0, { y: 16 });
          let end = t0 + DUR.enter;
          if (item.count !== false) {
            num.count(tl, t0, { dur: countDur });
            end = t0 + countDur;
          }
          if (visual) end = Math.max(end, t0 + DUR.state + visual(tl, t0 + DUR.state));
          enterTween(tl, tail, Math.min(end, t0 + 1.6), { y: 8 });
        };
      }

      const lines = item.kind === 'list' ? [] : wrap(item.caption, 'body', CAP, colW);
      lines.forEach((l, k) => text(tail, l, { y: y + k * CAP_LH, font: 'body', size: CAP, fill: v(st.text) }));
      y += lines.length * CAP_LH + (lines.length ? 24 : 0);
      const srcLines = wrap(item.source, 'body', SRC, colW);
      srcLines.forEach((l, k) => text(tail, l, { y: y + k * 30, font: 'body', size: SRC, fill: v(st.muted) }));
      y += (srcLines.length - 1) * 30;
      evidenceTag(tail, item.evidence, 0, y + 30);
      return { id: `stat-${i}`, build };
    });

    return createScene({ el: stage.svg, beats, onDestroy: () => stage.svg.remove() });
  };
}
