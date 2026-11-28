import { scaleLinear } from 'd3-scale';
import type { EvidenceKind, SceneHandle } from '../types';
import { createStage } from '../stage';
import { createScene } from '../beats';
import { v } from '../roles';
import { el, text } from '../svg';
import { textWidth } from '../fonts';
import { DUR, EASE } from '../timing';
import { CHART, legend, sourceLine, type LegendItem } from '../primitives/chartParts';
import { enterTween } from '../primitives/common';

export interface ScatterPoint {
  x: number;
  y: number;
  fill: string;
  label?: string;
  /** Label offset from the point centre in px, and anchor. Default: right of the point. */
  dx?: number;
  dy?: number;
  anchor?: 'start' | 'end' | 'middle';
  /** Presenter beat (1-based, after the axes beat) and order inside it. */
  beat: number;
}

export interface ScatterSpec {
  x: { domain: [number, number]; ticks: number[]; title: string; format?: (n: number) => string };
  y: { domain: [number, number]; ticks: number[]; title: string; format?: (n: number) => string };
  zone?: { x: [number, number]; y: [number, number]; label: string; fill: string; text: string };
  points: ScatterPoint[];
  /** Free labels for groups of points, shown with the given beat. */
  notes?: { x: number; y: number; text: string; beat: number; fill: string; anchor?: 'start' | 'end' | 'middle' }[];
  legend?: LegendItem[];
  source: string | string[];
  evidence: EvidenceKind;
  box?: { x: number; y: number; w: number; h: number };
  beatCount: number;
}

const R = 12;
const pct = (n: number) => `${n}%`;

/** Scatter chart. Beat 0 draws axes and the zone; point beats drop points in with a stagger. */
export function scatter(spec: ScatterSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const stage = createStage(container, 'light');
    const root = stage.layers.nodes;
    const box = spec.box ?? { x: 210, y: 360, w: 1600, h: 480 };
    const sx = scaleLinear().domain(spec.x.domain).range([box.x, box.x + box.w]);
    const sy = scaleLinear().domain(spec.y.domain).range([box.y + box.h, box.y]);
    const fx = spec.x.format ?? pct;
    const fy = spec.y.format ?? pct;

    const axes = el('g', { class: 'scatter-axes' }, root);
    const line = (x1: number, y1: number, x2: number, y2: number, token: string) => {
      const l = el('line', { x1, y1, x2, y2 }, axes);
      l.style.stroke = v(token);
      l.style.strokeWidth = '1';
    };
    for (const t of spec.y.ticks) {
      const y = Math.round(sy(t)) + 0.5;
      line(box.x, y, box.x + box.w, y, t === spec.y.domain[0] ? '--chart-axis-light' : '--chart-grid-light');
      text(axes, fy(t), { x: box.x - 16, y, font: 'body', size: CHART.label, fill: v('--chart-label-light'), anchor: 'end' });
    }
    for (const t of spec.x.ticks) {
      const x = Math.round(sx(t)) + 0.5;
      line(x, box.y, x, box.y + box.h, t === spec.x.domain[0] ? '--chart-axis-light' : '--chart-grid-light');
      text(axes, fx(t), { x, y: box.y + box.h + 24, font: 'body', size: CHART.label, fill: v('--chart-label-light'), anchor: 'middle' });
    }
    text(axes, spec.x.title, { x: box.x + box.w, y: box.y + box.h + 60, font: 'body', size: CHART.label, weight: 600, fill: v('--neutral-950'), anchor: 'end' });
    const yt = text(axes, spec.y.title, { x: 0, y: 0, font: 'body', size: CHART.label, weight: 600, fill: v('--neutral-950'), anchor: 'middle' });
    yt.setAttribute('transform', `translate(${box.x - 124} ${box.y + box.h / 2}) rotate(-90)`);

    let zone: SVGGElement | undefined;
    if (spec.zone) {
      const z = spec.zone;
      zone = el('g', { class: 'scatter-zone' }, root);
      // The zone sits under the gridlines' labels but above the plot background.
      root.insertBefore(zone, axes.nextSibling);
      const zx = sx(z.x[0]);
      const zy = sy(z.y[1]);
      const r = el('rect', { x: zx, y: zy, width: sx(z.x[1]) - zx, height: sy(z.y[0]) - zy, rx: 4 }, zone);
      r.style.fill = v(z.fill);
      text(zone, z.label, { x: sx(z.x[1]) + 16, y: zy + 22, font: 'body', size: CHART.label, weight: 600, fill: v(z.text) });
    }

    const pts = spec.points.map((p) => {
      const g = el('g', { class: 'scatter-point' }, root);
      const cx = sx(p.x);
      const cy = sy(p.y);
      const c = el('circle', { cx, cy, r: R }, g);
      c.style.fill = v(p.fill);
      if (p.label) {
        const anchor = p.anchor ?? 'start';
        text(g, p.label, { x: cx + (p.dx ?? R + 10), y: cy + (p.dy ?? 0), font: 'body', size: CHART.data, weight: 600, fill: v('--neutral-950'), anchor });
      }
      return { p, g };
    });
    const notes = (spec.notes ?? []).map((n) => ({
      n,
      t: text(root, n.text, { x: n.x, y: n.y, font: 'body', size: CHART.label, weight: 600, fill: v(n.fill), anchor: n.anchor ?? 'start' }),
    }));

    if (spec.legend) {
      const probe = legend(root, 0, 0, spec.legend);
      probe.g.remove();
      legend(root, box.x + box.w - probe.width, box.y - 40, spec.legend);
    }
    sourceLine(root, 58, 984, spec.source, spec.evidence);
    void textWidth;

    const beats = Array.from({ length: spec.beatCount }, (_, b) => ({
      id: `scatter-${b}`,
      build(tl: gsap.core.Timeline, t0: number) {
        if (b === 0) {
          enterTween(tl, axes, t0);
          if (zone) enterTween(tl, zone, t0 + 0.3, { scale: 0.9 });
          return;
        }
        pts.filter((x) => x.p.beat === b).forEach((x, k) => {
          tl.fromTo(x.g, { autoAlpha: 0, y: -24 }, { autoAlpha: 1, y: 0, duration: DUR.enter, ease: EASE.arrive, immediateRender: true }, t0 + k * 0.1);
        });
        notes.filter((x) => x.n.beat === b).forEach((x) => enterTween(tl, x.t, t0 + 0.4));
      },
    }));
    return createScene({ el: stage.svg, beats, onDestroy: () => stage.svg.remove() });
  };
}
