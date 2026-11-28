import type { SlideDef } from '../motion/types';
import { placeholders } from './placeholders';

/*
  Slide order comes from the placeholders (the outline). A real slide is any module in
  src/slides/ whose default export is a SlideDef; its id (e.g. '05-lethal-trifecta')
  replaces the placeholder with the same id. Unknown ids are appended and warned about.
*/
const modules = import.meta.glob<{ default?: SlideDef }>('./*.ts', { eager: true });

const overrides = new Map<string, SlideDef>();
for (const [path, mod] of Object.entries(modules)) {
  if (path === './index.ts' || path === './placeholders.ts') continue;
  if (mod.default?.id) overrides.set(mod.default.id, mod.default);
}

// Hidden placeholders (Demo C) stay out of the clicker order. Backup slides cut from the main path
// stay reachable after the B slides, so they can still be shown if someone asks.
const shown = placeholders.filter((p) => !p.hidden);
export const slides: SlideDef[] = [...shown.filter((p) => !p.backup), ...shown.filter((p) => p.backup)].map((p) => overrides.get(p.id) ?? p);
for (const [id, def] of overrides) {
  if (!placeholders.some((p) => p.id === id)) {
    console.warn(`slide ${id} has no placeholder id; appended at the end`);
    slides.push(def);
  }
}
