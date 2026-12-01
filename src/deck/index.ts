import './deck.css';
import type { SceneHandle, SceneKeys, SlideDef } from '../motion/types';
import { slides } from '../slides/index';
import { createStage, fitStage, mountSlide, unmount, type Mounted } from './stage';
import { CHANNEL, DEMOS_ORIGIN, LOOP_HOLD_END_MS, LOOP_HOLD_MS, MAX_BEAT_MOTION_MS } from './config';
import { startPresenter, type DeckMessage } from './presenter';

export interface DeckApi {
  slideCount: number;
  beatCount(i: number): number;
  goTo(slide: number, beat?: number, instant?: boolean): void;
  ready: Promise<void>;
  seek(t: number): void;
  duration(): number | undefined;
  current(): { slide: number; beat: number };
  slides: SlideDef[];
}

declare global {
  interface Window {
    __deck: DeckApi;
  }
}

const params = new URLSearchParams(location.search);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const forceInstant = params.has('instant') || params.has('embed') || reducedMotion;

/** Hash is #/slide/beat with a 1-based slide and a 0-based beat. */
function parseHash(): { slide: number; beat: number } {
  const m = location.hash.match(/^#\/(\d+)(?:\/(\d+))?/);
  if (!m) return { slide: 0, beat: 0 };
  return { slide: Number(m[1]) - 1, beat: Number(m[2] ?? 0) };
}

export function start(): void {
  if (params.has('presenter')) {
    startPresenter(slides);
    return;
  }
  const host = document.getElementById('deck')!;
  if (params.has('print')) {
    startPrint(host);
    return;
  }
  startDeck(host);
}

function startPrint(host: HTMLElement): void {
  document.body.classList.add('print');
  const mounted = slides.map((def, i) => {
    const stage = createStage(host);
    const m = mountSlide(stage, def, i, slides.length);
    m.handle.finalState();
    return m;
  });
  const ready = document.fonts.ready.then(() => undefined);
  window.__deck = {
    slideCount: slides.length,
    beatCount: (i) => mounted[i]?.handle.beatCount ?? 1,
    goTo: () => {},
    ready,
    seek: () => {},
    duration: () => undefined,
    current: () => ({ slide: 0, beat: 0 }),
    slides,
  };
}

function startDeck(host: HTMLElement): void {
  const stage = createStage(host);
  const fit = () => fitStage(stage);
  window.addEventListener('resize', fit);
  fit();

  const embedded = params.has('embed');
  const channel = embedded ? null : new BroadcastChannel(CHANNEL);
  let cur: Mounted | null = null;
  let slide = -1;
  let beat = 0;
  const beatCounts = new Map<number, number>();

  const clampSlide = (i: number) => Math.max(0, Math.min(slides.length - 1, i));

  function broadcast(): void {
    const h = cur?.handle as (SceneHandle & SceneKeys) | undefined;
    channel?.postMessage({
      type: 'state', slide, beat, beatCount: h?.beatCount ?? 1,
      variant: h?.variant?.(), keys: Object.keys(h?.keys ?? {}),
    } satisfies DeckMessage);
  }

  /** Slide-local keys run only here, in the audience window; previews and print never route keys. */
  function slideKey(k: string): boolean {
    const fn = (cur?.handle as (SceneHandle & SceneKeys) | undefined)?.keys?.[k.toLowerCase()];
    if (!fn) return false;
    fn();
    beat = Math.min(beat, cur!.handle.beatCount - 1);
    broadcast();
    return true;
  }

  function goTo(s: number, b = 0, instant = false): void {
    s = clampSlide(s);
    instant = instant || forceInstant;
    if (s !== slide || !cur) {
      if (cur) unmount(cur);
      cur = mountSlide(stage, slides[s], s, slides.length);
      slide = s;
      beatCounts.set(s, cur.handle.beatCount);
    }
    const n = cur.handle.beatCount;
    beat = Math.max(0, Math.min(n - 1, b));
    if (instant && beat === n - 1) cur.handle.finalState();
    cur.handle.goTo(beat, { instant });
    const hash = `#/${slide + 1}/${beat}`;
    if (location.hash !== hash) history.replaceState(null, '', hash);
    broadcast();
  }

  function next(): void {
    if (cur && beat < cur.handle.beatCount - 1) goTo(slide, beat + 1);
    else if (slide < slides.length - 1) goTo(slide + 1, 0);
  }
  function prev(): void {
    if (beat > 0) goTo(slide, beat - 1, true);
    else if (slide > 0) goTo(slide - 1, Number.MAX_SAFE_INTEGER, true);
  }

  function command(cmd: string): void {
    switch (cmd) {
      case 'next': return next();
      case 'prev': return prev();
      case 'nextSlide': return goTo(slide + 1, 0);
      case 'prevSlide': return goTo(slide - 1, 0, true);
      case 'first': return goTo(0, 0, true);
      case 'last': return goTo(slides.length - 1, Number.MAX_SAFE_INTEGER, true);
    }
  }

  if (!embedded) {
    const navCommand = (k: string, shift: boolean): string | null => {
      if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'ArrowDown') return shift ? 'nextSlide' : 'next';
      if (k === 'ArrowLeft' || k === 'PageUp' || k === 'ArrowUp') return shift ? 'prevSlide' : 'prev';
      if (k === 'Home') return 'first';
      if (k === 'End') return 'last';
      return null;
    };
    // The demo app forwards clicker keys once its iframe has focus (demos/apps/deck_keys.js).
    window.addEventListener('message', (e: MessageEvent<{ type?: string; key?: string; shiftKey?: boolean }>) => {
      if (e.origin !== DEMOS_ORIGIN || e.data?.type !== 'deck-key' || typeof e.data.key !== 'string') return;
      const cmd = navCommand(e.data.key, !!e.data.shiftKey);
      if (cmd) command(cmd);
    });
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      const cmd = navCommand(k, e.shiftKey);
      if (cmd) {
        e.preventDefault();
        command(cmd);
      } else if (k === 'p' || k === 'P') {
        window.open(`${location.pathname}?presenter${location.hash}`, 'deck-presenter', 'width=1400,height=900');
      } else if (k === 'f' || k === 'F') {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen();
      } else if (!e.shiftKey && slideKey(k)) e.preventDefault();
    });
    channel!.onmessage = (e: MessageEvent<DeckMessage>) => {
      const m = e.data;
      if (m.type === 'command') command(m.cmd);
      else if (m.type === 'key') slideKey(m.key);
      else if (m.type === 'hello') broadcast();
    };
  }

  window.addEventListener('hashchange', () => {
    const h = parseHash();
    if (h.slide !== slide || h.beat !== beat) goTo(h.slide, h.beat, true);
  });

  const initial = parseHash();
  goTo(initial.slide, initial.beat, true);

  const ready = document.fonts.ready.then(() => new Promise<void>((r) => requestAnimationFrame(() => r())));

  window.__deck = {
    slideCount: slides.length,
    beatCount: (i) => {
      if (beatCounts.has(i)) return beatCounts.get(i)!;
      // Mount offscreen once to learn the count without disturbing the current slide.
      const tmp = document.createElement('div');
      tmp.style.cssText = 'position:absolute;left:-99999px;width:1920px;height:1080px';
      document.body.append(tmp);
      const h = slides[i].mount(tmp);
      const n = h.beatCount;
      h.destroy?.();
      tmp.remove();
      beatCounts.set(i, n);
      return n;
    },
    goTo,
    ready,
    seek: (t) => cur?.handle.seek?.(t),
    duration: () => cur?.handle.duration?.(),
    current: () => ({ slide, beat }),
    slides,
  };

  if (params.has('loop')) void runLoop(ready, goTo, () => ({ slide, beat, count: cur?.handle.beatCount ?? 1 }));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** DESIGN.md 7.8: auto-play beats with 1.5 s holds and a 2 s hold at the end of each slide. */
async function runLoop(
  ready: Promise<void>,
  goTo: (s: number, b?: number, instant?: boolean) => void,
  state: () => { slide: number; beat: number; count: number },
): Promise<void> {
  await ready;
  const only = params.get('loop');
  const slideFilter = only ? Number(only) - 1 : null;
  if (slideFilter !== null) goTo(slideFilter, 0);
  for (;;) {
    await sleep(MAX_BEAT_MOTION_MS);
    const { slide, beat, count } = state();
    if (beat < count - 1) {
      await sleep(LOOP_HOLD_MS);
      goTo(slide, beat + 1);
    } else {
      await sleep(LOOP_HOLD_END_MS);
      const nextSlide = slideFilter ?? (slide + 1) % slides.length;
      goTo(nextSlide, 0, nextSlide === slide);
    }
  }
}
