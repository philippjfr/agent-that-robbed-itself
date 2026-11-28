import type { SlideDef } from '../motion/types';
import data from './placeholders-data.json';

// Generated from docs/content/slide-outline.md. Real slide modules override these by id.
interface PlaceholderData {
  n: number;
  id: string;
  title: string;
  surface: SlideDef['surface'];
  archetype: string;
  notes: string;
  body: string;
  hidden?: boolean;
  backup?: boolean;
}

function placeholder(d: PlaceholderData): SlideDef & { hidden?: boolean; backup?: boolean } {
  return {
    id: d.id,
    hidden: d.hidden,
    backup: d.backup,
    title: d.title,
    surface: d.surface,
    archetype: d.archetype,
    notes: d.notes,
    mount(container) {
      const el = document.createElement('div');
      el.className = `placeholder placeholder--${d.archetype}`;
      const h = document.createElement('h1');
      h.className = d.archetype === 'cover' ? 'slide-title slide-title--cover' : 'slide-title';
      h.textContent = d.title;
      const p = document.createElement('p');
      p.className = 'slide-body';
      p.textContent = d.body;
      const tag = document.createElement('div');
      tag.className = 'placeholder-tag';
      tag.textContent = `placeholder: ${d.archetype}`;
      el.append(h, p, tag);
      container.append(el);
      return {
        el,
        beatCount: 1,
        goTo() {},
        finalState() {},
        destroy: () => el.remove(),
      };
    },
  };
}

export const placeholders: (SlideDef & { hidden?: boolean; backup?: boolean })[] = (data as PlaceholderData[]).map(placeholder);
