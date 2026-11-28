import { createScene, type Scene } from '../beats';
import { DUR, EASE } from '../timing';

const params = new URLSearchParams(location.search);
const noAutoplay =
  params.has('instant') || params.has('print') || params.has('embed') ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Inline a motif SVG and return its animatable pieces: each embedded raster and each vector group. */
export function inlineMotif(container: HTMLElement, raw: string): Element[] {
  const host = document.createElement('div');
  host.className = 'motif';
  host.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  host.innerHTML = raw;
  container.append(host);
  let root = host.querySelector('svg > g');
  // Descend through wrapper groups that only hold a transform.
  while (root && root.children.length === 1 && root.firstElementChild?.tagName === 'g') root = root.firstElementChild;
  if (!root) return [];
  // Nested <svg> elements ignore transforms, so wrap each piece in a <g> for GSAP.
  return Array.from(root.children).map((child) => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    child.replaceWith(g);
    g.append(child);
    return g;
  });
}

/**
 * One-beat entrance: motif pieces slide in along the 45deg Pathway direction, then text fades up.
 * The shell enters slides instantly on load and on hash jumps, so the first instant goTo(0)
 * plays the entrance instead, unless motion is disabled.
 */
export function entranceScene(el: HTMLElement, pieces: Element[], text: Element[]): Scene {
  const scene = createScene({
    el,
    beats: [{
      build(tl, t0) {
        // Pieces live inside a scale(0.00021) group, so offsets are in EMU (1px = 4762.5).
        const d = 36 * 4762.5;
        tl.fromTo(pieces, { opacity: 0, x: -d, y: d }, {
          opacity: 1, x: 0, y: 0, duration: DUR.enter, ease: EASE.enter, stagger: DUR.stagger,
        }, t0);
        const textAt = t0 + Math.min(0.5, pieces.length * DUR.stagger);
        tl.fromTo(text, { opacity: 0, y: 24 }, {
          opacity: 1, y: 0, duration: DUR.enter, ease: EASE.enter, stagger: DUR.stagger,
        }, textAt);
      },
    }],
  });
  let first = true;
  const goTo = scene.goTo;
  scene.goTo = (n, opts) => {
    if (first && n === 0 && opts?.instant && !noAutoplay) {
      first = false;
      scene.seek(0);
      goTo(0);
      return;
    }
    first = false;
    goTo(n, opts);
  };
  const finalState = scene.finalState;
  // The shell calls finalState() before goTo(last, instant); skip it so autoplay starts from 0.
  scene.finalState = () => { if (!first || noAutoplay) finalState(); };
  return scene;
}
