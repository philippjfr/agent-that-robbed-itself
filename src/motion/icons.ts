import { icons } from 'lucide';
import { el } from './svg';

type IconNode = [string, Record<string, string | number>][];

const pascal = (name: string) => name.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());

export function hasIcon(name: string): boolean {
  return pascal(name) in icons;
}

/**
 * Render a Lucide icon centred on (cx, cy). Stroke width 2 on the 24 grid scales with size,
 * as DESIGN.md section 6 specifies for node icons.
 */
export function icon(parent: Element, name: string, o: { cx?: number; cy?: number; size?: number; color: string }): SVGGElement {
  const node = (icons as unknown as Record<string, IconNode>)[pascal(name)];
  const size = o.size ?? 24;
  const s = size / 24;
  const g = el('g', {
    transform: `translate(${(o.cx ?? 0) - size / 2} ${(o.cy ?? 0) - size / 2}) scale(${s})`,
    fill: 'none',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  }, parent);
  g.style.stroke = o.color;
  g.dataset.icon = name;
  if (!node) {
    console.warn(`unknown lucide icon: ${name}`);
    return g;
  }
  for (const [tag, attrs] of node) el(tag as keyof SVGElementTagNameMap, attrs, g);
  return g;
}
