import type { Beat, EvidenceKind, SceneHandle, Surface } from '../types';
import { createScene } from '../beats';
import { createStage, AREA } from '../stage';
import { el, text } from '../svg';
import { textWidth, wrap } from '../fonts';
import { icon } from '../icons';
import { surfaceText, v } from '../roles';
import { DUR } from '../timing';
import { evidenceTag } from '../primitives/tag';
import { enterTween, hideNow, placed } from '../primitives/common';

export interface ToolKind {
  label: string;
  /** Fill and text tokens for the chip. */
  fill: string;
  ink: string;
  icon?: string;
}

export interface StackTool {
  name: string;
  kind: string;
  /** Beat the chip attaches on, counted from the first tools beat (0). */
  wave?: number;
  evidence?: EvidenceKind;
}

export interface StackLayer {
  name: string;
  example: string;
  doesNot: string;
  tools?: StackTool[];
}

export interface StackSpec {
  surface?: Surface;
  /** Listed bottom to top: the first layer is drawn at the bottom. */
  layers: StackLayer[];
  kinds: Record<string, ToolKind>;
  /** Footer line per tools wave, shown when that wave attaches. */
  notes?: { text: string; evidence?: EvidenceKind; wave: number }[];
  top?: number;
  split?: number;
}

const CHIP_H = 40;
const CHIP_GAP = 8;
const CHIP_FS = 24;
const BAND_GAP = 8;
const NAME_W = 330;

/** Stack archetype: layers build bottom-up in one beat, then tool chips attach in waves. */
export function stack(spec: StackSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const surface = spec.surface ?? 'light';
    const stage = createStage(container, surface);
    const st = surfaceText(surface);
    const light = surface === 'light';
    const split = spec.split ?? 1110;
    const chipX0 = split + 24;
    const chipW = AREA.x1 - chipX0;
    const top = spec.top ?? 260;

    // Lay chips out first so each band is tall enough for its tools.
    const chipLayout = spec.layers.map((layer) => {
      let x = 0;
      let row = 0;
      let prevKind = 0;
      const out = (layer.tools ?? []).map((t) => {
        const tagW = t.evidence ? textWidth(t.evidence, 'heading', 18, { caps: true, tracking: 0.15 }) + 24 + 10 : 0;
        const w = Math.round(textWidth(t.name, 'body', CHIP_FS) * 1.06 + 32 + tagW);
        if (x > 0 && (x + w > chipW || (t.wave ?? 0) !== prevKind)) {
          row++;
          x = 0;
        }
        const pos = { tool: t, x, row, w, tagW };
        x += w + CHIP_GAP;
        prevKind = t.wave ?? 0;
        return pos;
      });
      const rows = out.length ? Math.max(...out.map((c) => c.row)) + 1 : 0;
      return { chips: out, rows };
    });
    const bandH = chipLayout.map((c) => Math.max(68, c.rows * CHIP_H + (c.rows - 1) * CHIP_GAP + 16));

    // Top to bottom positions; layers[0] is the bottom band.
    const ys: number[] = [];
    let y = top;
    for (let i = spec.layers.length - 1; i >= 0; i--) {
      ys[i] = y;
      y += bandH[i] + BAND_GAP;
    }
    const bottom = y - BAND_GAP;
    if (import.meta.env.DEV && bottom + 80 + (spec.notes?.length ?? 0) * 40 > 1000) console.warn(`[stack] layers end at ${bottom}px`);

    const bands = spec.layers.map((layer, i) => {
      const { inner } = placed(stage.layers.nodes, AREA.x0, ys[i], 'stack-layer');
      hideNow(inner);
      const h = bandH[i];
      el('rect', { width: split - AREA.x0, height: h, rx: 12 }, inner).style.fill = v(light ? '--neutral-50' : '--panel-dark');
      el('rect', { width: 8, height: h, rx: 4 }, inner).style.fill = v(light ? '--lilac-500' : '--lilac-400');
      const nameLines = wrap(layer.name, 'heading', 28, NAME_W - 40);
      nameLines.forEach((l, k) => text(inner, l, { x: 32, y: h / 2 + (k - (nameLines.length - 1) / 2) * 32, font: 'heading', size: 28, weight: 600, fill: v(st.text) }));
      const tx = NAME_W;
      const maxW = split - AREA.x0 - tx - 24;
      const ex = `Example: ${layer.example}`;
      const dn = `Does not: ${layer.doesNot}`;
      if (import.meta.env.DEV) for (const s of [ex, dn]) if (textWidth(s, 'body', 24) > maxW) console.warn(`[stack] line may overflow: ${s}`);
      text(inner, ex, { x: tx, y: h / 2 - 16, font: 'body', size: 24, fill: v(st.text) });
      text(inner, dn, { x: tx, y: h / 2 + 16, font: 'body', size: 24, fill: v(st.muted) });
      return inner;
    });

    const waves = new Map<number, Element[]>();
    const add = (w: number, e: Element) => waves.set(w, [...(waves.get(w) ?? []), e]);
    chipLayout.forEach((c, i) => {
      const rows = c.rows;
      const y0 = ys[i] + (bandH[i] - (rows * CHIP_H + (rows - 1) * CHIP_GAP)) / 2;
      for (const chip of c.chips) {
        const kind = spec.kinds[chip.tool.kind];
        const { inner } = placed(stage.layers.nodes, chipX0 + chip.x, y0 + chip.row * (CHIP_H + CHIP_GAP), 'stack-chip');
        hideNow(inner);
        el('rect', { width: chip.w, height: CHIP_H, rx: 20 }, inner).style.fill = v(kind.fill);
        text(inner, chip.tool.name, { x: 16, y: CHIP_H / 2 + 1, font: 'body', size: CHIP_FS, weight: 500, fill: v(kind.ink) });
        if (chip.tool.evidence) {
          const t = evidenceTag(inner, chip.tool.evidence, chip.w - chip.tagW - 6, 6);
          t.g.querySelector('rect')?.setAttribute('rx', '14');
        }
        add(chip.tool.wave ?? 0, inner);
      }
    });

    // Connector: a short tick from each band to its chips, so the attachment reads.
    const ticks = spec.layers.map((_, i) => {
      if (!chipLayout[i].rows) return null;
      const g = el('line', { x1: split, x2: chipX0 - 4, y1: ys[i] + bandH[i] / 2, y2: ys[i] + bandH[i] / 2, 'stroke-width': 3 }, stage.layers.tracks);
      g.style.stroke = v(light ? '--neutral-300' : '--lilac-700');
      hideNow(g);
      return { g, wave: Math.min(...chipLayout[i].chips.map((c) => c.tool.wave ?? 0)) };
    });
    ticks.forEach((t) => t && add(t.wave, t.g));

    // Legend and notes along the bottom.
    const legend = placed(stage.layers.nodes, AREA.x0, bottom + 36, 'stack-legend').inner;
    hideNow(legend);
    let lx = 0;
    for (const k of Object.values(spec.kinds)) {
      el('rect', { x: lx, y: -12, width: 24, height: 24, rx: 12 }, legend).style.fill = v(k.fill);
      if (k.icon) icon(legend, k.icon, { cx: lx + 12, cy: 0, size: 16, color: v(k.ink) });
      text(legend, k.label, { x: lx + 34, y: 0, font: 'body', size: 24, fill: v(st.muted) });
      lx += 34 + textWidth(k.label, 'body', 24) + 32;
    }
    add(0, legend);
    (spec.notes ?? []).forEach((n, k) => {
      const g = placed(stage.layers.nodes, AREA.x0, bottom + 80 + k * 40, 'stack-note').inner;
      hideNow(g);
      let x = 0;
      if (n.evidence) x = evidenceTag(g, n.evidence, 0, -16).width + 16;
      // Caption style, like chart source lines, so the note reads as a qualifier rather than a claim.
      text(g, n.text, { x, y: 0, font: 'body', size: 21, weight: 700, fill: v(st.muted) });
      add(n.wave, g);
    });

    const beats: Beat[] = [
      {
        id: 'layers',
        build(tl, t0) {
          bands.forEach((b, i) => enterTween(tl, b, t0 + i * 0.12, { y: 24 }));
        },
      },
    ];
    [...waves.keys()].sort().forEach((w) => {
      const els = waves.get(w) ?? [];
      beats.push({
        id: `tools-${w}`,
        build(tl, t0) {
          els.forEach((e, k) => enterTween(tl, e, t0 + Math.min(k * DUR.stagger * 0.5, 1.2), { y: 0, scale: 0.92 }));
        },
      });
    });

    return createScene({ el: stage.svg, beats, onDestroy: () => stage.svg.remove() });
  };
}
