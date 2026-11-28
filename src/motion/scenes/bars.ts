import { scaleLinear } from 'd3-scale';
import type { EvidenceKind, SceneHandle } from '../types';
import { createStage } from '../stage';
import { createScene } from '../beats';
import { v } from '../roles';
import { el, text } from '../svg';
import { textWidth } from '../fonts';
import { DUR, EASE } from '../timing';
import { CHART, legend, sourceLine, typeIn, type LegendItem } from '../primitives/chartParts';

/** One bar. `fill` is a token name; `note` is typed in after the value label. */
export interface BarValue { value: number; fill: string; note?: string }
export interface BarRow { label: string; values: BarValue[] }

export interface BarsSpec {
  rows: BarRow[];
  /** Domain of the value axis, in data units. */
  max?: number;
  ticks?: number[];
  format?: (v: number) => string;
  /** Series indices (into each row's `values`) to grow on each presenter beat. Default: all at once. */
  beats?: { series: number[] }[];
  legend?: LegendItem[];
  source: string | string[];
  evidence: EvidenceKind;
  /** Chart box; defaults fit below a two-line slide title. */
  box?: { x: number; y: number; w: number; h: number };
  labelWidth?: number;
}

const BAR_RADIUS = 4;
const fmtPct = (n: number) => `${n.toFixed(1)}%`;

/**
 * Horizontal bar chart, one row per item, optionally several series per row (paired bars).
 * D3 only computes geometry; every bar grows from width 0 under GSAP.
 */
export function bars(spec: BarsSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const stage = createStage(container, 'light');
    const root = stage.layers.nodes;
    const box = spec.box ?? { x: 58, y: 352, w: 1804, h: 560 };
    const labelW = spec.labelWidth ?? 400;
    const fmt = spec.format ?? fmtPct;
    const nSeries = Math.max(...spec.rows.map((r) => r.values.length));
    const x0 = box.x + labelW;
    // Room at the right for the value label and the typed note.
    const x = scaleLinear().domain([0, spec.max ?? 100]).range([x0, box.x + box.w - 420]);
    const axisH = 40;
    const rowH = (box.h - axisH) / spec.rows.length;
    const barGap = 6;
    const barH = Math.min(40, (rowH * 0.72 - barGap * (nSeries - 1)) / nSeries);
    const plotBottom = box.y + spec.rows.length * rowH;

    const grid = el('g', { class: 'bars-grid' }, root);
    for (const t of spec.ticks ?? [0, 25, 50, 75, 100]) {
      const gx = Math.round(x(t)) + 0.5;
      const line = el('line', { x1: gx, x2: gx, y1: box.y - 8, y2: plotBottom }, grid);
      line.style.stroke = v(t === 0 ? '--chart-axis-light' : '--chart-grid-light');
      line.style.strokeWidth = '1';
      text(grid, fmt(t).replace('.0', ''), { x: gx, y: plotBottom + 24, font: 'body', size: CHART.label, fill: v('--chart-label-light'), anchor: 'middle' });
    }

    type Built = { rect: SVGRectElement; w: number; labels: { t: SVGTextElement; full: string }[] };
    const built: Built[][] = Array.from({ length: nSeries }, () => []);
    spec.rows.forEach((row, i) => {
      const cy = box.y + i * rowH + rowH / 2;
      text(root, row.label, { x: x0 - 20, y: cy, font: 'body', size: CHART.label, fill: v('--neutral-950'), anchor: 'end' });
      const top = cy - (nSeries * barH + (nSeries - 1) * barGap) / 2;
      row.values.forEach((val, s) => {
        const y = top + s * (barH + barGap);
        const w = Math.max(0, x(val.value) - x0);
        const rect = el('rect', { x: x0, y, width: 0, height: barH, rx: BAR_RADIUS }, root);
        rect.style.fill = v(val.fill);
        // Labels sit outside the bar, so text never lands on Green 500.
        const lx = x0 + w + 12;
        const value = text(root, fmt(val.value), { x: lx, y: y + barH / 2, font: 'body', size: CHART.data, weight: 600, fill: v('--neutral-950') });
        const labels = [{ t: value, full: fmt(val.value) }];
        if (val.note) {
          const note = text(root, val.note, { x: lx + textWidth(fmt(val.value), 'body', CHART.data) + 16, y: y + barH / 2, font: 'body', size: CHART.data, fill: v('--chart-label-light') });
          labels.push({ t: note, full: val.note });
        }
        built[s].push({ rect, w, labels });
      });
    });

    if (spec.legend) {
      const probe = legend(root, 0, 0, spec.legend);
      probe.g.remove();
      legend(root, box.x + box.w - probe.width, box.y - 40, spec.legend);
    }
    sourceLine(root, box.x, 984, spec.source, spec.evidence);

    const groups = spec.beats ?? [{ series: Array.from({ length: nSeries }, (_, i) => i) }];
    return createScene({
      el: stage.svg,
      beats: groups.map((g, bi) => ({
        id: `bars-${bi}`,
        build(tl, t0) {
          const items = g.series.flatMap((s) => built[s]);
          items.forEach((b, k) => {
            const at = t0 + k * DUR.barStagger;
            tl.fromTo(b.rect, { attr: { width: 0 } }, { attr: { width: b.w }, duration: DUR.bar, ease: EASE.enter, immediateRender: true }, at);
            const lt = at + DUR.bar * 0.7;
            b.labels.forEach((l, j) => typeIn(tl, l.t, l.full, lt + j * 0.12, 0.3));
          });
        },
      })),
      onDestroy: () => stage.svg.remove(),
    });
  };
}
