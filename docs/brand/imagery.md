# Anaconda Imagery: Photography, Illustration, Icons

Guidelines: https://www.figma.com/deck/rDldGZEWJSKAyQf6mgRK9f (Photography, Illustration, Icons sections). Several example panels there are still marked "Examples to come" — the rules below are current; check Figma for newer visual examples.

---

## Photography

The brand doesn't need much photography. When it's used, it should feel intentional and authentic.

**Go abstract.** Skip staged stock photos of people at computers. Prefer architecture, long shots, close-ups, objects, and conceptual photos. People can appear, but ideally unrecognizable — from behind or far away.

**Use what's real.** Real photos from a person or event are always the better choice. Use them whenever you have them.

**Add brand color (sometimes).** When an image doesn't already carry Green or Lilac, add it — as selective color or a full wash. That is what makes photography read as ours rather than stock. Not every image needs it, but it ties a set together.

### Heroes
- Pick images with a **quiet half**: subject to one side, headline in the space it leaves.
- Dark image → white text; light image → dark text (Neutral 950).
- If contrast is tight, add a gradient wash (same-family gradient rules apply — Lilac 900→950 works well) rather than hunting for a new photo.
- Eyebrow above the headline in Space Mono Bold caps (e.g. `MANUFACTURING`, `HEALTHCARE`).

### Case studies
- Real customer photography first. When the customer can't supply images or the story is anonymous, go abstract.
- In a grid, alternate customer photos and abstract stock so the set feels varied but consistent.

### Headshots
- In a group, **match the sizing and crop** across every headshot as closely as possible. Blank and environmental backgrounds can sit side by side.
- Or cut the background out and drop the subject on white or a brand color.
- **Mask headshots into the rounded Pathway node shape** where you can — a small move that adds brand cohesion (rounded square, radius 25–30% of side; see motifs.md).
- Staff, speakers, and anyone who appears more than once belong in the Headshots Library (Drive). Add new ones as you get them.

### Misuse — never
- Staged / inauthentic stock; people-at-laptops clichés.
- Photos overlaid with "tech" graphics (circuit lines, floating UI, glowing networks).
- Overused or cheesy concepts (handshakes, lightbulbs, rocket ships).
- Vintage or retro treatments.

---

## Illustration

Universal attributes:

| ✓ Do | ✗ Don't |
|---|---|
| Minimalist | Cluttered |
| Flat vector | 3-dimensional |
| Simple linework | Overly detailed |
| Brand colors | Photo-realistic |

### Conceptual illustration
- Represents abstract ideas (AI, disruption, control, cooperation, automation, industry) **through metaphor.**
- Shapes use **simple shadows and edges** to create depth — flat, not rendered.
- Use brand colors as much as possible (Green and Lilac ramps, Neutrals; Yellow as a rare single accent).
- Simple human figures may be used for **scale and narrative framing**, not as portraits.
- If you feel the need to add labels to explain the concept, it isn't a strong enough illustration.

### Misuse — never
Skeuomorphic · Retro · Watercolor · Cartoonish · Collage style · Photo-realistic · 3D renders · Unoriginal / overused concepts (brains made of circuits, robots shaking hands).

### Generating illustrations with code (SVG / canvas)
- Palette: fills from the Green and Lilac ramps plus Neutral 50–300 for grounds; Neutral 950 for line details on light, White on dark.
- Depth: one flat offset shadow per shape in a darker step of the same family (e.g. Lilac 500 shape with a Lilac 700 shadow), offset 4–8% of the shape size. No blur, no gradients on illustration shapes.
- Linework: 2px strokes, `stroke-linecap: round`, `stroke-linejoin: round`.
- Reuse the Pathway node (rounded square) and Block (square) vocabulary so illustrations feel related to the motif system.

---

## Icons

**Lucide is the official icon set** (https://lucide.dev) — the one the Product and Marketing teams use most. Line style, consistent 2px stroke, rounded joins.

- Filter to the size you need before downloading; download as SVG.
- Default stroke width 2 (Lucide's default); use 1.5 for icons above ~48px.
- Color: Neutral 950 on light, White on dark; accent icons in Green 500 or Lilac 500 (Green 800 on light if the icon is small and must pass contrast).
- Icons are **different from the Code Block motifs** and are not used in the same capacity. Don't substitute one for the other.

**If Lucide doesn't have it**, use one of these, matching Lucide's weight and line style:

| Source | Notes |
|---|---|
| **Iconify** (https://icon-sets.iconify.design) | Largest selection. Find *line* icons around the same weight as Lucide. Some filtering available; use judgement. |
| **The Noun Project** (https://thenounproject.com) | Free account required (no paid subscription needed) for PNG/SVG. Set filter to **"Line"** and about halfway through the thickness scale. |

Never mix filled and line icons in one layout; never mix stroke weights; never recolor icons outside the palette.

### Web usage
```html
<!-- Lucide via CDN (UMD build) -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/lucide/0.460.0/umd/lucide.min.js"></script>
<i data-lucide="shield-check" style="color:#08CA4A"></i>
<script>lucide.createIcons();</script>
```
React: `import { ShieldCheck } from "lucide-react"` — `<ShieldCheck size={24} strokeWidth={2} color="#6D5BF6" />`.
