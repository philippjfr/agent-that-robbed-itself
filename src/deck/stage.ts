import type { SceneHandle, SlideDef } from '../motion/types';
import { renderChrome } from './chrome';

export interface Mounted {
  root: HTMLElement;
  handle: SceneHandle;
}

export function createStage(parent: HTMLElement): HTMLElement {
  const stage = document.createElement('div');
  stage.className = 'stage';
  parent.append(stage);
  return stage;
}

export function mountSlide(stage: HTMLElement, def: SlideDef, index: number, total: number): Mounted {
  const root = document.createElement('section');
  root.className = `slide slide--${def.surface}`;
  root.dataset.slideId = def.id;
  const content = document.createElement('div');
  content.className = 'slide-content';
  root.append(content);
  renderChrome(root, def, index, total);
  stage.append(root);
  const handle = def.mount(content);
  return { root, handle };
}

export function unmount(m: Mounted): void {
  m.handle.destroy?.();
  m.root.remove();
}

/** Scale the 1920x1080 stage to fit the viewport, letterboxed. */
export function fitStage(stage: HTMLElement, w = window.innerWidth, h = window.innerHeight): void {
  const s = Math.min(w / 1920, h / 1080);
  stage.style.transform = `translate(-50%, -50%) scale(${s})`;
}
