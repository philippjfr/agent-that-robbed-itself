/** Type styles from DESIGN.md sections 3 and 6, as SVG text attributes. */
export type FontKey = 'heading' | 'body' | 'mono';

export const FAMILY: Record<FontKey, string> = {
  heading: 'var(--font-heading)',
  body: 'var(--font-body)',
  mono: 'var(--font-mono)',
};

export const SIZE = {
  nodeLabel: 30,
  nodeSub: 22,
  mono: 24,
  caption: 35,
  captionStep: 35,
  tag: 18,
  badge: 22,
  eyebrow: 22,
  gateReason: 24,
  body: 35,
  bodyMin: 24,
  stat: 107,
} as const;

// Average advance per em. Estimates keep layout independent of font load timing, so a
// scene built before fonts arrive lays out the same as one built after.
const ADVANCE: Record<FontKey, number> = { heading: 0.56, body: 0.55, mono: 0.6 };

export function textWidth(text: string, font: FontKey, size: number, opts: { caps?: boolean; tracking?: number } = {}): number {
  const adv = ADVANCE[font] + (opts.caps ? 0.1 : 0) + (opts.tracking ?? 0);
  return text.length * size * adv;
}

/** Greedy word wrap by estimated width. */
export function wrap(text: string, font: FontKey, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && textWidth(next, font, size) > maxWidth) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
