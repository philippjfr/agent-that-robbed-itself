# Anaconda Motifs: Pathways & Abstract Code Blocks

Source files (SVG/PNG, flat and 3D sets): https://drive.google.com/drive/folders/1-LphbkpdcnN_Kyoh2RoQIEOSW1Yt_McA
Guidelines: https://www.figma.com/deck/rDldGZEWJSKAyQf6mgRK9f (Motifs section)

Anaconda has two primary graphic elements. **Pathways** are the soft, flowing element — connected rounded nodes heading off in different directions, a visual shorthand for workflows and orchestration. There is a quiet nod to a snake, but only a quiet one; we are not a snake-themed company. **Abstract Code Blocks** are the counterweight — hard corners and sharp offsets, deliberately imperfect geometric patterns that echo the patterns in code, data, and nature. Where Pathways suggest movement, Blocks suggest structure.

Each motif can stand alone when a design needs to stay simple; together they add depth. Prefer the Drive source files over drawing your own. When you must construct one (SVG, HTML, generated graphics), follow the anatomy below exactly.

---

## Pathways

### Anatomy
- Built from **connected nodes**: a single node, a pair, a triple, or four or more.
- Nodes travel at **0° or 45° only** — straight runs, zig-zags, or a mix.
- Within one layout, **all Pathways use the same angle and the same node size.**
- **Rounded corners** on every node. Radius = **25–30% of a node's side length**, never more than 45% (nodes start reading as circles). Same radius on every node in a layout.
- The nodes and their connecting segments form one continuous filled shape — not separate squares with lines between them.

SVG tip: set the radius as an absolute value inside the viewBox and it scales correctly. In Figma, resize with the Scale tool (K); dragging corner handles leaves the radius fixed and breaks the proportion.

### Color
- **Green:** solid from Green 100–500, or a gradient built only from those values (`#DEFFAA`, `#C1FF60`, `#9CF215`, `#5FE419`, `#08CA4A`).
- **Lilac:** solid Lilac 500, 600, or 700 only (`#6D5BF6`, `#594AC8`, `#443998`). **No Lilac gradients.**
- **White:** solid, on dark backgrounds.
- **Yellow `#FFDD00`:** allowed but sparingly — no more than **one node per layout**.
- **Never** add a stroke or outline.
- Single nodes on their own do not use gradients.

### Grid & spacing
- Pathways sit on a shared grid derived from the shapes themselves: the **gap between two connected nodes is the unit**. Everything in one layout follows that grid.
- Pathways need not sit side by side, but they must all align to the same grid.

### Scale
- Landscape layouts: size against **width**. Portrait: against **height**. Keep Pathways between **25% and 75%** of that dimension.
- Within one layout or one web section, **all Pathways are the same size.**

### 3D
- 3D Pathways exist and follow every flat rule (anatomy, color, sizing, grid). Never mix flat and 3D in one layout. (Figma examples still "to come".)

### Misuse — never
- Cross connected Pathways over each other or overlap shapes.
- Mix sizes, angles, or grids in one layout; use any angle other than 0°/45°.
- Use colors outside the list above; outline or stroke the shapes.
- Crowd headlines or body copy — Pathways always leave clear space around type.

### Reference SVG construction

A 3-node 45° zig-zag Pathway with a Green gradient, side 100, radius 28, gap 40:

```svg
<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="pw" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#C1FF60"/>
      <stop offset="1" stop-color="#08CA4A"/>
    </linearGradient>
  </defs>
  <!-- rotate the whole group 45°; nodes are squares of side 100 joined by 40-wide bridges -->
  <g transform="translate(200 150) rotate(45) translate(-210 -50)" fill="url(#pw)">
    <rect x="0"   y="0" width="100" height="100" rx="28"/>
    <rect x="160" y="0" width="100" height="100" rx="28"/>
    <rect x="320" y="0" width="100" height="100" rx="28"/>
    <!-- bridges: the gap (40) is the grid unit; bridge is narrower than the node -->
    <rect x="90"  y="30" width="80" height="40"/>
    <rect x="250" y="30" width="80" height="40"/>
  </g>
</svg>
```

Rules encoded: radius 28/100 = 28% ✓; one angle ✓; one node size ✓; Green-family gradient only ✓; no stroke ✓.

---

## Abstract Code Blocks

### Anatomy
- Every Block is built inside a **perfect square** (1:1). No rectangles, ever.
- Inside the square: irregular geometric patterns (bars, steps, offset tiles). The irregularity is the point — it reads as deliberately abstract, not as an icon or image.
- **Corners stay square.** Blocks never take a radius; that is what separates them from Pathways.
- Construct the full square first, then position — even when it bleeds off the edge and gets cropped.

### Color
- Any color in the brand library, tints and shades included, **as solid fills only.**
- One Block = one color. No gradients (gradients belong to Pathways). No outlines.
- Yellow: single accent only, never a full Block set.
- Paired with Pathways, Blocks should contrast the node color without clashing.

### Scale & placement
- **With Pathways:** Blocks are supporting texture. Hold each to roughly **half the size of a single Pathway node**, align to the same grid (on top of a node or in the space between nodes), and use **one or two** (a pair on opposing corners works well). Let the Pathways lead.
- **Alone:** Blocks can go large — anchor to an edge or corner and let them crop. Still **one or two at most.**
- **Never more than three Blocks in any layout.** All Blocks in a layout are the same size.
- Blocks are texture. If one starts looking like the subject of the layout, it is too big or there are too many.

### Misuse — never
- Rectangles, tall or wide variants; rounded corners; gradients; outlines.
- Different sizes in one layout; more than two in a Blocks-only layout; more than three anywhere.
- Off the grid when Pathways are present; large enough to compete with Pathways.
- Crowding headlines or copy.

---

## Putting them together

- Place Blocks on the same background grid as the Pathways — on a node or in the open space between nodes.
- Blocks ≈ 50% of a single node; Pathways carry the layout.
- The completed group may bleed off the edges or sit fully inside.
- Limit Blocks to three or fewer per layout. Don't overload — a clean, minimal layout is what represents the brand.

## Where motifs already exist
- The 2026 slide template has Pathway + Block clusters baked into the cover, agenda, section-opener, and closing layouts. Use those; don't add more motifs to those slides.
- Web hero sections: one Pathway group (25–75% of section width) plus ≤2 small Blocks, positioned so the headline keeps a "quiet half".
- Headshots may be masked into the rounded Pathway node shape (see imagery.md).
