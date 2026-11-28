import type { Pt, Surface } from './types';
import { el } from './svg';

export const W = 1920;
export const H = 1080;
export const GRID = 48;
/** Animation stage and caption band on dark slides (DESIGN.md section 4). */
export const AREA = { x0: 58, x1: 1862, y0: 300, y1: 900, captionY0: 920, captionY1: 998 } as const;

export type LayerName = 'tracks' | 'nodes' | 'packets' | 'overlay' | 'caption';

export interface Stage {
  svg: SVGSVGElement;
  defs: SVGDefsElement;
  layers: Record<LayerName, SVGGElement>;
  surface: Surface;
}

/** Full-bleed 1920x1080 SVG inside the slide container, with ordered layers. */
export function createStage(container: HTMLElement, surface: Surface = 'dark'): Stage {
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'motion-stage' });
  svg.style.position = 'absolute';
  svg.style.inset = '0';
  svg.style.overflow = 'visible';
  container.append(svg);
  const defs = el('defs', {}, svg);
  const names: LayerName[] = ['tracks', 'nodes', 'packets', 'overlay', 'caption'];
  const layers = Object.fromEntries(names.map((n) => [n, el('g', { class: `layer-${n}` }, svg)])) as Record<LayerName, SVGGElement>;
  return { svg, defs, layers, surface };
}

/** Grid units to px. Grid intersections are where node centres and track runs sit. */
export function gridToPx(col: number, row: number): Pt {
  return { x: col * GRID, y: row * GRID };
}

export const snap = (px: number, unit = GRID): number => Math.round(px / unit) * unit;
export const snapPt = (p: Pt): Pt => ({ x: snap(p.x), y: snap(p.y) });
