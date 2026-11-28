import type { Timeline } from '../gsap';
import type { Stage } from '../stage';
import { AREA } from '../stage';
import { surfaceText, v } from '../roles';
import { el, text } from '../svg';
import { SIZE, textWidth } from '../fonts';
import { DUR, EASE } from '../timing';
import type { Pos } from './common';

export interface CaptionPrim {
  g: SVGGElement;
  /** Replace the caption with step `n` and one sentence. Crossfades if a caption is showing. */
  set(tl: Timeline, n: number, sentence: string, at: Pos): void;
  clear(tl: Timeline, at: Pos): void;
}

/** Bottom band y 920 to 998: step number in Space Grotesk 35 px Green 400, then the sentence in Inter 35 px. */
export function caption(stage: Stage): CaptionPrim {
  const tx = surfaceText(stage.surface);
  const g = el('g', { class: 'caption' }, stage.layers.caption);
  const y = (AREA.captionY0 + AREA.captionY1) / 2;
  const items: SVGGElement[] = [];
  let current: SVGGElement | null = null;
  return {
    g,
    set(tl, n, sentence, at) {
      const item = el('g', {}, g);
      item.style.opacity = '0';
      item.style.visibility = 'hidden';
      const step = String(n);
      text(item, step, { x: AREA.x0, y, font: 'heading', size: SIZE.captionStep, weight: 500, fill: v(stage.surface === 'light' ? '--green-800' : '--green-400') });
      const sx = AREA.x0 + textWidth(step, 'heading', SIZE.captionStep) + 24;
      text(item, sentence, { x: sx, y, font: 'body', size: SIZE.caption, fill: v(tx.text) });
      if (import.meta.env.DEV && sx + textWidth(sentence, 'body', SIZE.caption) > AREA.x1) console.warn(`[motion] caption may overflow: ${sentence}`);
      if (current) tl.to(current, { autoAlpha: 0, duration: DUR.state / 2, ease: EASE.exit }, at);
      tl.fromTo(item, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: DUR.state, ease: EASE.enter, immediateRender: false }, at);
      items.push(item);
      current = item;
    },
    clear(tl, at) {
      if (current) tl.to(current, { autoAlpha: 0, duration: DUR.state, ease: EASE.exit }, at);
      current = null;
    },
  };
}
