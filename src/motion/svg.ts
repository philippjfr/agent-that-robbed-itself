const NS = 'http://www.w3.org/2000/svg';

export type Attrs = Record<string, string | number | undefined>;

export function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, parent?: Element): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag);
  for (const [k, val] of Object.entries(attrs)) if (val !== undefined) node.setAttribute(k, String(val));
  parent?.append(node);
  return node;
}

export interface TextOpts {
  x?: number;
  y?: number;
  font: 'heading' | 'body' | 'mono';
  size: number;
  weight?: number;
  fill: string; // resolved colour
  anchor?: 'start' | 'middle' | 'end';
  baseline?: 'middle' | 'alphabetic' | 'hanging' | 'central';
  tracking?: number; // em
  caps?: boolean;
}

const FAMILIES = { heading: 'var(--font-heading)', body: 'var(--font-body)', mono: 'var(--font-mono)' };

export function text(parent: Element, content: string, o: TextOpts): SVGTextElement {
  const t = el('text', {
    x: o.x ?? 0,
    y: o.y ?? 0,
    'text-anchor': o.anchor ?? 'start',
    'dominant-baseline': o.baseline ?? 'central',
  }, parent);
  t.style.fontFamily = FAMILIES[o.font];
  t.style.fontSize = `${o.size}px`;
  t.style.fontWeight = String(o.weight ?? 400);
  t.style.fill = o.fill;
  if (o.tracking) t.style.letterSpacing = `${o.tracking}em`;
  t.textContent = o.caps ? content.toUpperCase() : content;
  return t;
}
