import { gsap, type Timeline } from './gsap';
import type { Beat, SceneHandle, SceneTimes } from './types';
import type { CaptionPrim } from './primitives/caption';
import { assertSingleYellow } from './assert';

export interface SceneOpts {
  el: Element;
  beats: Beat[];
  /** When given, each beat's `caption` is set on it at the start of the beat, numbered from 1. */
  caption?: CaptionPrim;
  /** Called by destroy(), e.g. to remove the stage. */
  onDestroy?: () => void;
}

export interface Scene extends SceneHandle, SceneTimes {
  timeline: Timeline;
  beats: Beat[];
  seek(t: number): void;
  duration(): number;
  destroy(): void;
  beatTimes(): number[];
}

/**
 * Builds the whole timeline once, paused. Label `beat-n` sits at the END of beat n, so
 * goTo(n) shows the frame the presenter holds on. Time 0 is the empty pre-beat-0 state.
 */
export function createScene({ el, beats, caption, onDestroy }: SceneOpts): Scene {
  const tl = gsap.timeline({ paused: true });
  let t = 0;
  beats.forEach((beat, i) => {
    if (caption && beat.caption) caption.set(tl, i + 1, beat.caption, t);
    beat.build(tl, t);
    // An empty beat still gets a distinct label so beat indices stay stable.
    const end = Math.max(tl.duration(), t + 0.001);
    if (import.meta.env.DEV && end - t > 2.5 + 1e-6) {
      console.warn(`beat ${i} (${beat.id ?? ''}) has ${(end - t).toFixed(2)} s of motion; the limit is 2.5 s`);
    }
    tl.addLabel(`beat-${i}`, end);
    t = end;
  });

  let current = -1;
  let tween: gsap.core.Tween | null = null;
  const check = (n: number) => {
    if (import.meta.env.DEV) assertSingleYellow(el, `beat ${n}`);
  };

  const scene: Scene = {
    el,
    timeline: tl,
    beats,
    beatCount: beats.length,
    goTo(n, opts) {
      const b = Math.max(0, Math.min(beats.length - 1, n));
      tween?.kill();
      tween = null;
      const label = `beat-${b}`;
      if (opts?.instant || b < current || b === current) {
        tl.pause().seek(label, false);
        check(b);
      } else {
        // Advancing more than one beat jumps to the previous label so only one beat plays.
        if (b > current + 1) tl.seek(`beat-${b - 1}`, false);
        tween = tl.tweenTo(label, { onComplete: () => check(b) });
      }
      current = b;
    },
    finalState() {
      tween?.kill();
      tl.pause().seek(tl.duration(), false);
      current = beats.length - 1;
      check(current);
    },
    seek(time) {
      tween?.kill();
      tl.pause().seek(time, false);
    },
    duration: () => tl.duration(),
    beatTimes: () => beats.map((_, i) => tl.labels[`beat-${i}`]),
    destroy() {
      tween?.kill();
      tl.kill();
      onDestroy?.();
    },
  };
  return scene;
}
