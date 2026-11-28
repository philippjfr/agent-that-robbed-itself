import type { SlideDef } from '../motion/types';
import { FOOTER_TEXT } from './config';

const base = import.meta.env.BASE_URL;

export function renderChrome(slide: HTMLElement, def: SlideDef, index: number, total: number): void {
  if (def.chrome === false) return;
  const logo = document.createElement('img');
  logo.className = 'chrome-logo';
  logo.alt = 'Anaconda';
  logo.src = `${base}brand/anaconda-logo-on-${def.surface === 'light' ? 'light' : 'dark'}.svg`;
  const footer = document.createElement('div');
  footer.className = 'chrome-footer';
  footer.textContent = FOOTER_TEXT;
  const num = document.createElement('div');
  num.className = 'chrome-number';
  num.textContent = String(index + 1);
  num.title = `of ${total}`;
  slide.append(logo, footer, num);
}
