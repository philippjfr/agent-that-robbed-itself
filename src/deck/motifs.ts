// Generated geometry comes from scripts/extract-motifs.py (template layouts 13, 18, 24).
// SVGs contain only the motif shapes on a transparent 1920x1080 canvas; draw the background separately.

export interface Rect { x: number; y: number; w: number; h: number }
export interface MotifLayout {
  url: string;
  layout: number;
  /** CSS background for the slide surface. */
  background: string;
  /** Region kept clear of motif shapes, from the template placeholders (px at 1920x1080). */
  safe: Rect;
  /** Template placeholder or fixed-element boxes, for exact placement. */
  slots: Record<string, Rect>;
}

const base = import.meta.env.BASE_URL;

// OOXML lin ang 315 (clockwise from +x) equals CSS 45deg: Lilac 950 bottom-left to Lilac 800 top-right.
export const darkGradient = 'linear-gradient(45deg, #171236 0%, #2E2667 100%)';

export const cover: MotifLayout = {
  url: `${base}motifs/cover.svg`,
  layout: 13,
  background: darkGradient,
  safe: { x: 58, y: 221, w: 956, h: 674 },
  slots: {
    title: { x: 58, y: 221, w: 956, h: 402 },
    subtitle: { x: 58, y: 637, w: 956, h: 258 },
    logo: { x: 77, y: 96, w: 315, h: 53 },
  },
};

export const section: MotifLayout = {
  url: `${base}motifs/section.svg`,
  layout: 18,
  background: darkGradient,
  safe: { x: 96, y: 524, w: 1728, h: 251 },
  slots: {
    logomark: { x: 892, y: 351, w: 136, h: 136 },
    title: { x: 98, y: 524, w: 1726, h: 132 },
    subtitle: { x: 96, y: 663, w: 1728, h: 112 },
  },
};

export const closer: MotifLayout = {
  url: `${base}motifs/closer.svg`,
  layout: 24,
  background: '#1F1945',
  safe: { x: 484, y: 284, w: 953, h: 674 },
  slots: {
    headline: { x: 484, y: 284, w: 953, h: 226 },
    logo: { x: 779, y: 741, w: 362, h: 61 },
    url: { x: 484, y: 832, w: 953, h: 123 },
  },
};

export const motifs = { cover, section, closer };
