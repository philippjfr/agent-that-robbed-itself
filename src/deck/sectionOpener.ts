import type { SlideDef } from '../motion/types';
import { section } from './motifs';
import { entranceScene, inlineMotif } from '../motion/scenes/cover';
import sectionSvg from '../../public/motifs/section.svg?raw';
import '../slides/cover.css';

const base = import.meta.env.BASE_URL;

/** Section opener on template layout 18: logomark, act title and one subtitle line. */
export function sectionOpener(o: { id: string; title: string; subtitle: string; notes: string }): SlideDef {
  return {
    id: o.id,
    title: o.title,
    surface: 'gradient',
    archetype: 'section',
    notes: o.notes,
    chrome: false,
    mount(container) {
      const { logomark, title, subtitle } = section.slots;
      container.style.background = section.background;
      const pieces = inlineMotif(container, sectionSvg);
      const mark = document.createElement('img');
      mark.className = 'section-mark';
      mark.alt = 'Anaconda';
      mark.src = `${base}brand/anaconda-mark.svg`;
      Object.assign(mark.style, { left: `${logomark.x}px`, top: `${logomark.y}px`, width: `${logomark.w}px`, height: `${logomark.h}px` });
      const h1 = document.createElement('h1');
      h1.className = 'section-title';
      h1.textContent = o.title;
      Object.assign(h1.style, { left: `${title.x}px`, top: `${title.y}px`, width: `${title.w}px`, height: `${title.h}px` });
      const sub = document.createElement('p');
      sub.className = 'section-subtitle';
      sub.textContent = o.subtitle;
      Object.assign(sub.style, { left: `${subtitle.x}px`, top: `${subtitle.y}px`, width: `${subtitle.w}px` });
      container.append(mark, h1, sub);
      return entranceScene(container, pieces, [mark, h1, sub]);
    },
  };
}
