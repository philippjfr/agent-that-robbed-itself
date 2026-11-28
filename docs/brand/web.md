# Anaconda Brand: Web / HTML / React / Dashboards (2026)

Website design system reference: the "Website Design System: Typography" link in the Figma brand deck. For charts and SVG see `svg.md`; for motifs see `motifs.md`.

## CSS tokens (always inject)

```css
:root {
  /* Primary */
  --ac-green-500: #08CA4A;
  --ac-lilac-500: #6D5BF6;
  --ac-lilac-900: #1F1945;   /* dark surface — never #000 */
  --ac-white:     #FFFFFF;
  --ac-yellow:    #FFDD00;   /* ≤5%, never UI */

  /* Green ramp */
  --ac-green-50: #F3FFE0; --ac-green-100: #DEFFAA; --ac-green-200: #C1FF60;
  --ac-green-300: #9CF215; --ac-green-400: #5FE419; --ac-green-600: #07AB41;
  --ac-green-700: #068F35; --ac-green-800: #056B29; --ac-green-900: #035420; --ac-green-950: #023E18;

  /* Lilac ramp */
  --ac-lilac-50: #E5E1FF; --ac-lilac-100: #CCC6FF; --ac-lilac-200: #B1A6FF;
  --ac-lilac-300: #A296FE; --ac-lilac-400: #9183FF; --ac-lilac-600: #594AC8;
  --ac-lilac-700: #443998; --ac-lilac-800: #2E2667; --ac-lilac-950: #171236;

  /* Neutral ramp */
  --ac-neutral-50: #F7F8F9; --ac-neutral-100: #E4E6EB; --ac-neutral-200: #D5D8DF;
  --ac-neutral-300: #C9CCD5; --ac-neutral-400: #B8BDC8; --ac-neutral-500: #A6ABB7;
  --ac-neutral-600: #898D96; --ac-neutral-700: #6A6D74; --ac-neutral-800: #4B4D52;
  --ac-neutral-900: #2C2D30; --ac-neutral-950: #0C0C0C;

  /* Semantic (light theme) */
  --bg: var(--ac-white);
  --bg-alt: var(--ac-neutral-50);
  --text: var(--ac-neutral-950);
  --text-muted: var(--ac-neutral-700);
  --border: var(--ac-neutral-300);
  --link: var(--ac-lilac-500);
  --code: var(--ac-green-800);
  --accent: var(--ac-green-500);

  /* Type */
  --font-heading: "Space Grotesk", Arial, sans-serif;
  --font-body: "Inter", Arial, sans-serif;
  --font-mono: "Space Mono", "Courier New", monospace;
}

/* Dark theme: Lilac 900 surfaces */
.theme-dark, [data-theme="dark"] {
  --bg: var(--ac-lilac-900);
  --bg-alt: var(--ac-lilac-950);
  --text: var(--ac-white);
  --text-muted: var(--ac-lilac-200);
  --border: var(--ac-lilac-700);
  --link: var(--ac-lilac-400);
  --code: var(--ac-green-500);
  --accent: var(--ac-green-400);
}
```

Retired — must not appear: `#000000` as a background, `#383838`, `#7C8089`, `#E6E8EC`, `#E6FAED`, `#C9CDD5`, `#3DAE2B`, `#FFBA06`, `#068C35`.

## Fonts

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
```

```css
h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-heading);
  font-weight: 500;            /* Medium; 600–700 for subheads */
  line-height: 1.35;
  letter-spacing: -0.02em;
  color: var(--text);
  text-transform: none;        /* Title Case in the copy itself */
}
h1 { font-size: 64px; } h2 { font-size: 48px; } h3 { font-size: 40px; }
h4 { font-size: 32px; } h5 { font-size: 24px; } h6 { font-size: 20px; }

body, p, li, td {
  font-family: var(--font-body);
  font-size: 16px;             /* never below 14px */
  line-height: 1.7;
  color: var(--text);
}
p + p { margin-top: 20px; }    /* generous paragraph spacing */

.subheading { font-family: var(--font-body); font-weight: 400; font-size: 24px; line-height: 1.7; }

.eyebrow {
  font-family: var(--font-mono); font-weight: 700; font-size: 14px;
  letter-spacing: 0.15em; line-height: 1.35; text-transform: uppercase;
  color: var(--link);          /* Lilac 500 light / Lilac 400 dark */
}

code, pre, kbd { font-family: var(--font-mono); color: var(--code); }
a { color: var(--link); text-decoration: underline; }   /* underline is for links only */
```

Ratios from the design system: subheading ≈ ½ heading size; body ≈ ⅔ subheading (48 / 24 / 16). Headings Title Case, everything else sentence case. Avoid centering more than three lines.

## Contrast rules (WCAG AA — enforced)

| On | Allowed text |
|---|---|
| White / Neutral 50 | Neutral 950 · Green 800+ · Lilac 500+ |
| Lilac 900 / 950 | White · Green 500 and lighter · Lilac 400 and lighter |
| Green 500 fill | Neutral 950 **only** (white fails, 2.2:1) |
| Lilac 500 fill | White only |
| Yellow fill | Neutral 950 only |

## Buttons

```css
.btn { font-family: var(--font-body); font-weight: 600; font-size: 16px;
       padding: 12px 24px; border-radius: 8px; border: 2px solid transparent; cursor: pointer; }

/* Primary — Green with dark text */
.btn-primary   { background: var(--ac-green-500); color: var(--ac-neutral-950); }
.btn-primary:hover { background: var(--ac-green-400); }

/* Secondary — Lilac */
.btn-secondary { background: var(--ac-lilac-500); color: var(--ac-white); }
.btn-secondary:hover { background: var(--ac-lilac-600); }

/* Outline (light bg) */
.btn-outline   { background: transparent; color: var(--ac-lilac-500); border-color: var(--ac-lilac-500); }

/* Outline (dark bg) */
.theme-dark .btn-outline { color: var(--ac-white); border-color: var(--ac-white); }
```
Never use Yellow for buttons or any UI control.

## Backgrounds & sections

- Default: White. Alternate sections: Neutral 50, or `linear-gradient(180deg, #FFFFFF, #F7F8F9)`.
- Dark sections: Lilac 900, or `linear-gradient(135deg, #2E2667, #171236)` (Lilac 800→950).
- Gradients stay in one family and within four ramp steps. Never Green→Lilac. Never Yellow.
- Proportion across a page: ~40% white, 20% Green, 20% Lilac, 15% Lilac 900, ≤5% Yellow.

## Components

**Card (light)**
```html
<div style="background:#FFF; border:1px solid #C9CCD5; border-radius:12px; padding:24px;">
  <i data-lucide="shield-check" style="color:#08CA4A; width:28px; height:28px;"></i>
  <h5 style="font-family:'Space Grotesk',Arial,sans-serif; font-weight:500; margin:12px 0 8px;">Feature Title</h5>
  <p style="font-family:Inter,Arial,sans-serif; color:#6A6D74; margin:0;">Description text.</p>
</div>
```

**Panel / callout**
```html
<aside style="background:#E5E1FF; border:1px solid #6D5BF6; border-radius:12px; padding:20px 24px;">
  <div class="eyebrow">Note</div>
  <p style="margin:8px 0 0;">Body copy with <strong>bolded lead-in</strong>.</p>
</aside>
```
Lighter callout: `background:#F7F8F9; border-left:3px solid #6D5BF6;`.

**Hero (dark, with motif)**
```html
<section class="theme-dark" style="background:var(--bg); color:var(--text); padding:96px 64px; position:relative; overflow:hidden;">
  <div style="max-width:560px; position:relative; z-index:1;">
    <p class="eyebrow">Manufacturing</p>
    <h1 style="margin:16px 0;">Get AI Working, Right On the Factory Floor</h1>
    <p style="font-size:20px; color:var(--text-muted);">Supporting text in sentence case.</p>
    <a class="btn btn-primary" href="#">Get a Demo</a>
    <a class="btn btn-outline" href="#" style="margin-left:12px;">Download Overview</a>
  </div>
  <!-- One Pathway group, 25–75% of section width, on the "quiet half"; ≤2 small Blocks. See motifs.md -->
  <svg style="position:absolute; right:-5%; top:-10%; width:55%;" viewBox="0 0 400 300">…</svg>
</section>
```

**Tables**
- Header row Green 500 with Neutral 950 bold text; borders Neutral 300 1px; key column Neutral 50.
- Zebra rows (White / Neutral 50) only on tables longer than ~8 rows.

## Dashboards

- Page background Neutral 50; cards White with Neutral 300 border, radius 12px.
- KPI numbers in Space Grotesk Medium 40–64px, Neutral 950; labels Inter 14px Neutral 700; deltas Green 800 (up) / Neutral 700 (flat). Do not use red for negatives unless it's an error state — use Lilac 700 or Neutral 800 instead.
- Chart palette order: see `svg.md`.
- Dark dashboards: Lilac 900 page, Lilac 950 cards, Lilac 700 borders, White text, Green 400/Lilac 300 accents.

## React / Tailwind

Brand colors aren't in Tailwind's defaults. Extend the theme or use a constant:

```jsx
export const brand = {
  green: { 300:'#9CF215', 400:'#5FE419', 500:'#08CA4A', 800:'#056B29' },
  lilac: { 50:'#E5E1FF', 300:'#A296FE', 400:'#9183FF', 500:'#6D5BF6', 700:'#443998', 900:'#1F1945', 950:'#171236' },
  neutral: { 50:'#F7F8F9', 300:'#C9CCD5', 700:'#6A6D74', 950:'#0C0C0C' },
  yellow: '#FFDD00',
  white: '#FFFFFF',
};
```
Icons: `lucide-react` (official set). Fonts via Google Fonts link above.

## HTML slide decks (1920×1080)

When a deck must be HTML rather than .pptx, mirror the 2026 template (`pptx.md`):

```css
.slide { width:1920px; height:1080px; position:relative; overflow:hidden; background:#FFF; font-family:var(--font-body); }
.slide--dark { background:#1F1945; color:#FFF; }
```

| Template element | HTML |
|---|---|
| Logo | top-left, `left:58px; top:58px;` height ~34px (white variant on dark) |
| Footer | `bottom:40px; left:58px;` Inter 14px Neutral 700 (light) / Lilac 200 (dark): "Confidential & Proprietary © 2026 Anaconda"; slide number bottom-right |
| Title | Space Grotesk 500, 56–64px, at `left:58px; top:96px;` width 1780px |
| Subtitle | Inter 400, 28px, below title |
| Body | Inter 400, 25px (≈13pt), line-height 1.25 in columns; grid `padding:0 58px`, gap 48px |
| Columns | 2: `repeat(2,1fr)` · 3: `repeat(3,1fr)` · 4: `repeat(4,1fr)` |
| Split screen | left 50% Lilac 900 text panel, right 50% white content panel, caption bottom-right 14px |
| Cover / section / closer | reproduce the motif clusters with SVG per `motifs.md` — one angle, one node size, Green gradient or solid Lilac |

Never scroll inside a slide; cut content or add a slide.
