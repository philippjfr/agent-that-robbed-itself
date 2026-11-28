import type { SceneHandle } from '../types';
import { createScene } from '../beats';
import { createStage } from '../stage';
import { caption } from '../primitives/caption';
import { codeBlock } from '../primitives/codeBlock';

export interface CodeRevealSpec {
  code: string;
  /** First beat shows the whole block; each step then emphasises its lines (0-based). */
  intro: string;
  steps: { lines: number[]; caption: string }[];
  y?: number;
  size?: number;
}

export function codeReveal(spec: CodeRevealSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const stage = createStage(container, 'dark');
    const cap = caption(stage);
    const cb = codeBlock(container, { x: 58, y: spec.y ?? 236, w: 1804, code: spec.code, size: spec.size, hidden: true });
    const beats = [
      { id: 'code', caption: spec.intro, build: (tl: gsap.core.Timeline, t0: number) => cb.enter(tl, t0) },
      ...spec.steps.map((s, i) => ({ id: `step-${i}`, caption: s.caption, build: (tl: gsap.core.Timeline, t0: number) => cb.highlight(tl, s.lines, t0) })),
    ];
    return createScene({ el: container, beats, caption: cap, onDestroy: () => { stage.svg.remove(); cb.el.remove(); } });
  };
}
