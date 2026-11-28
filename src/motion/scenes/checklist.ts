import type { Beat, SceneHandle, Surface } from '../types';
import { createStage } from '../stage';
import { createScene } from '../beats';
import { v } from '../roles';
import { el, text } from '../svg';
import { wrap } from '../fonts';
import { DUR, EASE } from '../timing';

export interface ChecklistSpec {
  surface?: Surface;
  items: string[];
  /** Small line under the list, shown with the last item. */
  footer?: string;
  y0?: number;
  size?: number;
  rowGap?: number;
}

/** Numbered checklist: one item per beat, each drawing its check mark as it lands. */
export function checklist(spec: ChecklistSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const surface = spec.surface ?? 'light';
    const stage = createStage(container, surface);
    const size = spec.size ?? 40;
    const gap = spec.rowGap ?? 100;
    const y0 = spec.y0 ?? 300;
    const ink = surface === 'light' ? '--text-on-light' : '--text-on-dark';
    const accent = surface === 'light' ? '--green-500' : '--green-400';
    const numCol = surface === 'light' ? '--green-800' : '--green-400';
    const X = 58;
    const textX = X + 150;

    const rows = spec.items.map((item, i) => {
      const y = y0 + i * gap;
      const g = el('g', { class: 'check-item' }, stage.layers.nodes);
      text(g, String(i + 1), { x: X, y, font: 'heading', size, weight: 500, fill: v(numCol) });
      const box = el('rect', { x: X + 54, y: y - 26, width: 52, height: 52, rx: 10, fill: 'none', stroke: v(accent), 'stroke-width': 3 }, g);
      const fill = el('rect', { x: X + 54, y: y - 26, width: 52, height: 52, rx: 10, fill: v(accent) }, g);
      const mark = el('path', { d: `M${X + 66} ${y} l9 9 l19 -19`, fill: 'none', stroke: v('--neutral-950'), 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      const lines = wrap(item, 'body', size, 1862 - textX);
      const label = el('g', {}, g);
      lines.forEach((l, k) => text(label, l, { x: textX, y: y + k * size * 1.2, font: 'body', size, fill: v(ink) }));
      g.style.opacity = '0';
      g.style.visibility = 'hidden';
      return { g, box, fill, mark, label };
    });

    let footer: SVGGElement | null = null;
    if (spec.footer) {
      footer = el('g', {}, stage.layers.caption);
      const fy = y0 + spec.items.length * gap + 10;
      wrap(spec.footer, 'body', 26, 1800).forEach((l, k) => text(footer!, l, { x: X, y: fy + k * 34, font: 'body', size: 26, fill: v(surface === 'light' ? '--text-muted-on-light' : '--text-muted-on-dark') }));
      footer.style.opacity = '0';
      footer.style.visibility = 'hidden';
    }

    const beats: Beat[] = rows.map((r, i) => ({
      id: `item-${i}`,
      build(tl, t0) {
        tl.fromTo(r.g, { autoAlpha: 0, x: -24 }, { autoAlpha: 1, x: 0, duration: DUR.enter, ease: EASE.enter, immediateRender: false }, t0);
        tl.fromTo(r.fill, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: DUR.state, ease: 'back.out(2)', immediateRender: true }, t0 + 0.3);
        tl.fromTo(r.mark, { drawSVG: '0%' }, { drawSVG: '100%', duration: DUR.state, ease: EASE.enter, immediateRender: true }, t0 + 0.45);
        if (footer && i === rows.length - 1) tl.to(footer, { autoAlpha: 1, duration: DUR.enter, ease: EASE.enter }, t0 + 0.6);
      },
    }));
    return createScene({ el: stage.svg, beats, onDestroy: () => stage.svg.remove() });
  };
}
