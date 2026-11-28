---
name: anaconda-brand
description: "Applies Anaconda's 2026 brand system — Space Grotesk / Inter / Space Mono typography, the Green + Lilac palette, Pathway and Block motifs, logo rules, photography, illustration, and Lucide icons — to ALL Anaconda content. ALWAYS trigger for: presentations, decks, slides, Word documents, Google Docs, PDFs, reports, briefs, memos, one-pagers, landing pages, dashboards, emails, social graphics, SVG/charts/diagrams, web copy, blog posts, sales copy, messaging work, and brand reviews — even if the user doesn't say 'brand'. Ships the single 2026 slide template (25 layouts) and the 2026 document template. Approved language lives in the GTM Messaging House on Confluence, not in this skill."
---

# Anaconda Brand Guidelines

**Quick Links:**
- 🎯 [Presentations](#-presentations) — one 2026 template, 25 layouts, mix light and dark freely
- 📄 [Documents](#-documents) — 2026 Word template (header label + logo, red confidentiality footer)
- 💬 [Messaging & Copy](#-messaging--copy) — brand voice; all approved language lives in the GTM Messaging House
- 🎨 [Design Standards](#design-standards) — colors, typography, logo, motifs, imagery, icons
- 🔗 [Canonical Sources](#canonical-sources) — Figma guide, Slides template, Drive assets
- 📋 [References](#references) → pptx.md, docx.md, motifs.md, imagery.md, web.md, svg.md, email.md

---

## Retired

These must not appear in anything Anaconda ships.

**Hexes:** `#383838`, `#3DAE2B`, `#FFBA06`, `#068C35`, `#C9CDD5`, `#7C8089`, `#E6FAED`, `#E6E8EC`, and `#000000` as a background.

**Typefaces:** Poppins, Roboto Mono, Montserrat, Google Sans.

Replace on sight. Dark surfaces are Lilac 900 `#1F1945`.

---

## 🚨 Critical Workflow

**For presentations:**
1. ✅ Copy `assets/Anaconda_Company_Template_2026.pptx` to your working directory. Never edit the original.
2. ✅ Read `references/pptx.md` — all 25 layouts by index, with when-to-use guidance.
3. ✅ Ask: "Mostly dark (Lilac 900), mostly white, or mixed?" — the template supports all three; mixing is encouraged.
4. ✅ Build every slide from a master layout. Never build from a blank slide unless the content truly needs it (layouts 4/5/10/11).
5. ✅ Delete the 21 example slides from the template before adding yours (they are documentation, not content).
6. ✅ Save output to the outputs folder.

**For documents, reports, memos, briefs, one-pagers, PDFs, Google Docs:**
1. ✅ Copy `assets/Anaconda_Document_Template.docx` to your working directory. Never edit the original, never start from a blank `Document()`.
2. ✅ Read `references/docx.md` — styles, header/footer, tables, clause matrix, workflow.
3. ✅ Set the header label and footer confidentiality clause, then replace the sample body.
4. ✅ Render to PDF and inspect header/footer on first, middle, last pages.
5. ✅ Save output to the outputs folder. For Google Docs, upload the .docx to Drive.

**For web, HTML, React, dashboards, email, SVG, charts:**
→ Read the matching reference (`web.md`, `email.md`, `svg.md`) and inject the design tokens from it.

**For messaging & copy:**
1. ✅ Ask: "Who is the audience?" (buyer personas are Product Marketing's, user personas UX Research's)
2. ✅ Ask: "What specific problem are we solving?"
3. ✅ Ask: "What action do we want them to take?"
4. ✅ Open the GTM Messaging House for positioning, pillars, proof points and approved language. Apply the voice and writing rules below.

**For brand reviews / audits:**
→ Check against the retired-hex and retired-font lists above, the contrast table, the motif rules, and the logo rules. Report violations with the fix.

---

## 🎯 Presentations

One template: `assets/Anaconda_Company_Template_2026.pptx` (16:9, 10 × 5.625 in, one master, 25 layouts, 21 example slides).

The canonical, live version is the Google Slides deck (see [Canonical Sources](#canonical-sources)). If the bundled copy and the live deck disagree, the live deck wins — tell the user and offer to re-export.

### Layout index (summary — full detail in `references/pptx.md`)

| # | Use for | Background |
|---|---|---|
| 13 | **Title / cover** (title + subtitle, motif cluster right) | Lilac 900 |
| 15 | Title / cover | White |
| 12 | Title / cover **with headshot** (presenter photo + name/title) | Lilac 900 |
| 14 | Title / cover with headshot | White |
| 19 | Title / cover, alt (single large motif, title low-left) | Lilac 900 |
| 21 | Title / cover, alt | White |
| 16 | **Agenda** (title left, numbered list right, Pathway motif bottom-left) | Lilac 900 |
| 17 | Agenda | White |
| 18 | **Section opener** (centered logomark + title + subtitle) | Lilac 900 |
| 20 | Section opener | White |
| 9 | **Single column** body (title, optional subtitle, one text block) | Lilac 900 |
| 3 | Single column body | White |
| 8 | **Two columns** | Lilac 900 |
| 2 | Two columns | White |
| 7 | **Three columns** | Lilac 900 |
| 1 | Three columns | White |
| 6 | **Four columns** | Lilac 900 |
| 0 | Four columns | White |
| 22 | **Split screen** — dark text panel left, white image/content panel right, caption | Lilac 900 / White |
| 23 | Split screen — white text panel left, dark image/content panel right, caption | White / Lilac 900 |
| 10 | Blank, with logo header + footer | Lilac 900 |
| 4 | Blank, with logo header + footer | White |
| 11 | Blank, nothing on it | Lilac 900 |
| 5 | Blank, nothing on it | White |
| 24 | **Thank you / closing** (logo + www.anaconda.com) | Lilac 900 |

### Slide design rules

✅ **DO:**
- Titles and headings: Space Grotesk Medium, Title Case. Subheadings: Space Grotesk Semibold or Bold.
- Paragraphs: Inter Regular, 13pt default, never below 9pt. Captions: Inter Bold, 7–8pt.
- Line spacing: body 1.25; titles single. Match these when adding a text box.
- Mix white and Lilac 900 slides in one deck — the template is designed for it.
- Use "Paste without formatting" when bringing text in from elsewhere.
- Keep the text column no wider than the placeholder; go to multiple columns instead of shrinking type.
- Use one motif family consistently across a deck (the template's Pathways are already placed for you).

❌ **DON'T:**
- Use black backgrounds, Poppins, or any retired hex.
- Put white text on Green 500 (2.2:1, fails). Use Neutral 950 on Green.
- Add Yellow to more than one element per slide, and never to buttons/UI.
- Move, recolor, or resize the template's motif clusters or the logo header/footer.
- Exceed 5–6 bullets per slide, or shrink type to fit — cut words or add a slide.
- Use decorative gradients across color families (Green→Lilac is not allowed).

---

## 📄 Documents

One template: `assets/Anaconda_Document_Template.docx` (US Letter, 1" margins). **Always start from it.**

| Element | Setting |
|---|---|
| Header, every page | Document label left — Space Grotesk Medium 10pt, Lilac 500, CAPS, 16% tracking; full-color logo right (~1.13") |
| Footer, every page | Confidentiality clause left in `#D00100` caps (`INTERNAL` · `CONFIDENTIAL` · `DRAFT` · `CONFIDENTIAL DRAFT - INTERNAL ONLY` · none for external); page number right, Neutral 700 |
| Title / H1 / H2 / H3 | Space Grotesk 36 / 20 / 16 / 14pt, Neutral 950, line 1.35, tight tracking |
| Body | Inter 12pt, line 1.7, Neutral 950. 10.5pt is the floor for anything |
| Code | **Space Mono**, Green 800 — the only use of Space Mono in documents |
| Bullets | Level 1 Green 500 marker, 12pt; level 2 10.5pt Neutral 700 |
| Tables | Green 500 header band with Neutral 950 bold text; Neutral 50 key column; Neutral 300 1pt borders; 10.5pt |
| Panels | Lilac 50 fill + 1pt Lilac 500 border; callouts Neutral 50 + 2pt Lilac 500 left rule |
| Red | Confidentiality clause and blockers only. Never headings, fills, emphasis |

This skill owns the document standard; if the separate `anaconda-doc-format` skill is also installed, **this template wins** where they differ (logo in header, Space Grotesk labels). Brand questions go to Slack `#temp-brand-questions` (expected live through end of 2026).

**→ Read `references/docx.md` for the full workflow, python-docx steps, clause matrix, and OOXML ordering gotchas.**

---

## 💬 Messaging & Copy

**Approved language is not kept in this skill.** The source of truth is the [GTM Messaging House](https://anaconda.atlassian.net/wiki/spaces/MKT/pages/6380389342/GTM+Messaging+House) on Confluence, owned by Product Marketing. Open it and take the positioning, pitches, value pillars, proof points and objection handling from there, noting the version and date in the changelog at the foot of the page. The [Platform Category Definitions addendum](https://anaconda.atlassian.net/wiki/spaces/MKT/pages/6655606786/Messaging+House+Addendum+Platform+Category+Definitions) defines the three platform capabilities and what belongs in each; parts of it are marked draft or roadmap, so check a section's status before relying on it.

This skill owns how a thing looks. It does not own what it says.

Before writing, ask three questions:

1. **Who is the audience?** Buyer personas (P1–P5) are Product Marketing's and live with the Messaging House. User personas and archetypes are UX Research's. Use whichever fits the deliverable; this skill carries neither.
2. **What specific problem are we solving?**
3. **What action do we want them to take?**

### Brand Voice & Tone

- **Personality:** Knowledgeable guide. Open and curious. Confident but not righteous.
- **Tone Attributes:** Encouraging, Informative, Confident
- **Principles:** Empower people to use data, ML, AI, and open source. Share knowledge. Drive possibility in the AI era.

### Core Writing Rules

- Lead with clarity and purpose.
- Simplify the complex — break down jargon, use concrete examples.
- Focus on user benefits, not just features.
  - ❌ "Our platform includes governance controls."
  - ✅ "Build and safely scale with embedded governance, reducing risk and ensuring compliance."
- Typesetting: headings in Title Case; subheads and body in sentence case. Curly quotes, never prime marks. No underlines for emphasis. Caps only for 2–3 words. Bold *or* italic, not both.
- Avoid "only", "always", "every" and "unlimited" unless the claim can be substantiated. Support every figure with an approved source and an as-of date, and keep current capabilities distinct from roadmap.

---

## Design Standards

### Colors

**Primary**

| Name | Hex | RGB | Pantone | Usage |
|---|---|---|---|---|
| Green 500 | `#08CA4A` | 8, 202, 74 | 2270 C | Primary brand color, table bands, rules, CTAs, Pathways |
| Lilac 500 | `#6D5BF6` | 109, 91, 246 | 2725 C | Co-dominant accent, links, labels, eyebrows, panels |

**Surfaces and text**

| Name | Hex | Usage |
|---|---|---|
| White | `#FFFFFF` | Page and light backgrounds (40% of any layout) |
| Neutral 50 | `#F7F8F9` | Section backgrounds, table key columns, callouts |
| Neutral 300 | `#C9CCD5` | Borders and rules |
| Neutral 700 | `#6A6D74` | Secondary text, captions, placeholders |
| Neutral 950 | `#0C0C0C` | Body text |
| Lilac 900 | `#1F1945` | Dark surfaces (or a Lilac 800→950 gradient) |

Black is for type and illustration only, never a background. Where a dark surface is needed, use Lilac 900.

**Accents**

| Name | Hex | Usage |
|---|---|---|
| Yellow | `#FFDD00` (Pantone Yellow C) | Under 5% of a layout. Never for buttons, UI or emphasis text. When in doubt, omit |
| Error red | `#D00100` | Confidentiality clauses, blockers and error states only |

Error red is outside the ramps. Melissa Schmidt authorised it on 11 September 2026 for those two uses and no others.

**Ramps**

Green: 50 `#F3FFE0` · 100 `#DEFFAA` · 200 `#C1FF60` · 300 `#9CF215` · 400 `#5FE419` · 500 `#08CA4A` · 600 `#07AB41` · 700 `#068F35` · 800 `#056B29` · 900 `#035420` · 950 `#023E18`

Lilac: 50 `#E5E1FF` · 100 `#CCC6FF` · 200 `#B1A6FF` · 300 `#A296FE` · 400 `#9183FF` · 500 `#6D5BF6` · 600 `#594AC8` · 700 `#443998` · 800 `#2E2667` · 900 `#1F1945` · 950 `#171236`

Neutral: 50 `#F7F8F9` · 100 `#E4E6EB` · 200 `#D5D8DF` · 300 `#C9CCD5` · 400 `#B8BDC8` · 500 `#A6ABB7` · 600 `#898D96` · 700 `#6A6D74` · 800 `#4B4D52` · 900 `#2C2D30` · 950 `#0C0C0C`

Retired, never to appear: `#3DAE2B`, `#383838`, `#FFBA06`, `#068C35`, `#C9CDD5`, `#7C8089`, `#E6FAED`, `#E6E8EC`. Lilac 900 is `#1F1945`; `#2E2667` is Lilac 800 and is often mistaken for it.

**Proportion**

White 40% · Green 500 20% · Lilac 500 20% · Lilac 900 15% · Yellow 5%. Tints and shades appear only alongside their primary, typically to show progression.

**Gradients**

Stay within one color family. Never include Yellow. Never span more than four steps of a ramp. Green→Lilac is not allowed.

**Contrast (WCAG AA)**

Contrast decides the pairing. A combination that fails is not used, whatever else a reference file says.

| Background | Use | Ratio |
|---|---|---|
| White or light neutral | Neutral 950 | 19.2:1 |
| White or light neutral | Green 800 or darker | 6.7:1 |
| White or light neutral | Lilac 500 or darker | 4.7:1 |
| Lilac 900 or 950 | White, Green 500 or lighter, Lilac 400 or lighter | 16.4 / 7.5 / 5.4:1 |
| Green 500 fill | Neutral 950 only | 8.9:1 |
| Lilac 500 fill | White only | 4.7:1 |
| Yellow fill | Neutral 950 only | 14.5:1 |

The three that catch people out: white on Green 500 is 2.2:1 and fails at every size; Neutral 950 on Lilac 500 is 4.2:1 and fails for normal text; Green 700 on white is 4.2:1, which is why the rule reads Green 800 or darker.

### Typography

| Use | Face | Treatment |
|---|---|---|
| Titles and all headings | Space Grotesk | Medium (Semibold/Bold for subheads), Title Case, tracking −2%, line height 1.35 |
| Eyebrows and small labels — documents and slides | Space Grotesk | Medium, CAPS, tracking 15–16% |
| Eyebrows — web only | Space Mono | Bold, CAPS, tracking 15% (per the website design system) |
| Subheadings | Inter | Regular, sentence case, ≈½ heading size, line height 1.7 |
| Body, tables, captions, lists | Inter | Regular; Medium or SemiBold for emphasis; line height 1.7 |
| Code, commands, filenames, API paths | Space Mono | Regular; Green 800 on light, Green 500 on dark |

The logo wordmark is Brandon Grotesk Bold and is never used anywhere else.

**Heading scale** (screen and slides; documents use the point ladder in `references/docx.md`)

| Level | Size / line height |
|---|---|
| H1 | 64px / 80px |
| H2 | 48px / 64px |
| H3 | 40px / 48px |
| H4 | 32px / 40px |
| H5 | 24px / 32px |
| H6 | 20px / 24px |

**Body scale**

XL 20px / 28px · L 18px / 24px · M 16px / 24px · S 14px / 20px

**The floor.** Body text is never below 14px (10.5pt); 16px (12pt) is the target and is what running prose uses. 14px is for furniture only: labels, captions, table cells, page numbers. WCAG AA treats 12pt and above as normal text, and 18pt, or 14pt bold, as large text. Where the floor and WCAG disagree, WCAG governs and the type goes up, never down. Never shrink type to fit: shorten the content. (Slides are the exception: the 2026 slide template sets body at 13pt with a 9pt floor and 7–8pt captions, because slides are projected; follow `references/pptx.md` there.)

Never use Poppins, Roboto Mono, Space Grotesk Mono, Montserrat or Google Sans. Arial is the automatic fallback when Space Grotesk or Inter are unavailable, never a deliberate choice. Layouts must still hold together in Arial, because most readers will not have the brand fonts installed. Web: `font-family: "Space Grotesk", Arial, sans-serif` for h1–h6; `"Inter", Arial, sans-serif` for body.

**Typesetting.** No underlines for emphasis, since they read as links. No bold and italic together. No centring past three lines. Caps for two or three words, not sentences. Curly quotes and apostrophes, never prime marks.

### Logo

Variations: **horizontal lockup** (the default), **stacked** (where vertical space demands), and the **mark on its own** (only where the Anaconda name already appears, or for familiar audiences and social avatars). Each comes in Full Color, Full Color Reverse (Green + White), All Black and All White.

**Which version on which background**

| Background | Use |
|---|---|
| White or light neutral, no contrast issue with Black or Green | Full Color |
| Lilac 900 or other dark, no contrast issue with White or Green | Full Color Reverse |
| Light background where Green would clash | All Black |
| Dark background where Green would clash | All White |

Prefer Full Color or Full Color Reverse whenever possible; the single-color versions are for color backgrounds within the palette. If unsure, check the pairing with a WCAG contrast checker. Avoid full-color logos on photographs unless the logo sits on a black or white area of the image.

**Clearspace:** the width of the "O" in the wordmark, on all sides.

**Minimum sizes:** horizontal lockup 1in print / 90px digital; stacked logo and mark on its own 2 cm wide. These are minimums, not targets, and they hold in footers and small furniture too: size the logo by width so the minimum is the thing being honoured, and let the line grow to fit.

Do not recolor, resize elements independently, skew, squash or stretch, rotate, rearrange the symbol and wordmark, remove parts of the mark, apply gradients, shadows, 3D or other effects, redraw it, crop it from a screenshot, or place it on busy, textured or low-contrast backgrounds.

**Files.** Bundled: `assets/logo/Anaconda_Logo_Horizontal_Full_Color.png` (1000×171, transparent). All variants in SVG, PNG and JPG live in the Drive logo folder under [Canonical Sources](#canonical-sources). Word and Google Docs accept PNG, JPEG and GIF but not SVG, so document builds need a raster file. Never use `Anaconda_Logo_RGB.svg` or older `Anaconda Logo.png` files — those are pre-refresh.

### Motifs — Pathways & Abstract Code Blocks

Anaconda's two graphic elements. **Pathways** are connected rounded nodes running at 0° or 45° — a visual shorthand for workflows and orchestration (a quiet nod to a snake; we are not a snake-themed company). **Abstract Code Blocks** are square, hard-cornered, brutalist pattern tiles that provide structure and texture against the Pathways' curves. Either can stand alone; together, Pathways lead and Blocks support.

Key rules (full spec in `references/motifs.md`): one angle and one node size per layout; corner radius 25–30% of node side (never > 45%); Pathways in solid Green 100–500 or a Green gradient, solid Lilac 500–700, White on dark, Yellow ≤ one node; no strokes; Pathways 25–75% of the layout's long dimension; Blocks always 1:1, square corners, solid fill only, ≤ 3 per layout (≤ 2 when Blocks are alone), about half a node when paired with Pathways.

Source files: Drive motif folder in [Canonical Sources](#canonical-sources).

### Photography, Illustration, Icons

Summary (full guidance in `references/imagery.md`):

- **Photography:** abstract over staged stock — architecture, objects, long shots, people unrecognizable (from behind / far away). Real event and customer photos always win. Add Green/Lilac as a selective color or wash when the image lacks brand color. Heroes: pick images with a "quiet half" for the headline. Headshots: match crop and size across a set; mask into the rounded Pathway node shape where possible.
- **Illustration:** minimalist, flat vector, simple linework, brand colors. Conceptual metaphors for AI, control, automation, cooperation; simple shadows for depth; simple human figures for scale. Never skeuomorphic, retro, watercolor, cartoonish, collage, photo-realistic, or 3D. If it needs labels, it isn't strong enough.
- **Icons:** **Lucide** is the official set (line style; filter to size before download). Fallbacks: Iconify (choose line icons of matching weight) and The Noun Project (free account; "Line" filter, mid-thickness). Icons are distinct from Code Block motifs and are not interchangeable with them.

---

## Canonical Sources

These are the living sources of truth. When a bundled asset disagrees with them, the live source wins.

| Asset | Location |
|---|---|
| **Brand guidelines (Figma deck)** | https://www.figma.com/deck/rDldGZEWJSKAyQf6mgRK9f |
| **Slide template (Google Slides, live)** | https://docs.google.com/presentation/d/1xrowtXJhyiZ96lM5xYgIvjLnSAthpfZP/edit |
| **Logos (Drive)** | https://drive.google.com/drive/folders/19sWsCT1Ar_liMyncrnRV05dERY4J9jrf |
| **Motifs — Pathways & Blocks (Drive)** | https://drive.google.com/drive/folders/1-LphbkpdcnN_Kyoh2RoQIEOSW1Yt_McA |
| **Fonts** | Google Fonts: Space Grotesk, Inter, Space Mono (SIL OFL) |
| **Icons** | https://lucide.dev |
| Questions | Slack `#temp-brand-questions` |

Some Figma sections are still marked "Examples to come" (3D Pathways, photo color treatment, illustration heroes, icon intro). Treat those areas as provisional and check the Figma deck for updates.

---

## References

Read the appropriate reference **before** writing code or generating output:

- **PowerPoint (.pptx)** → `references/pptx.md` — all 25 layouts with placeholder maps, python-pptx workflow, typography and color rules in the template
- **Word / Google Docs / PDF (.docx)** → `references/docx.md` — template styles, header/footer, clause matrix, tables, panels, python-docx workflow
- **Motifs** → `references/motifs.md` — Pathways and Blocks anatomy, color, grid, scale, misuse, SVG construction
- **Photography / Illustration / Icons** → `references/imagery.md`
- **HTML / React / Web / Dashboards** → `references/web.md` — CSS tokens, component patterns, dark mode with Lilac 900
- **Email** → `references/email.md` — email-safe palette, fallback fonts, layout
- **SVG / Charts / Diagrams** → `references/svg.md` — chart palette order, diagram conventions, icon stroke rules

---

## Quick Reference

**Product names:** always **Anaconda Platform** (capitalize both words). Capability names are lower case in running text when they are not being used as product names — AI workspaces, AI orchestration, AI security & guardrails.
**Positioning, pillars and proof points:** from the [GTM Messaging House](https://anaconda.atlassian.net/wiki/spaces/MKT/pages/6380389342/GTM+Messaging+House), never from this file

---

## File Locations

```
anaconda-brand/
├── SKILL.md
├── assets/
│   ├── Anaconda_Company_Template_2026.pptx   ← single slide template, 25 layouts
│   ├── Anaconda_Document_Template.docx       ← 2026 document template
│   └── logo/
│       └── Anaconda_Logo_Horizontal_Full_Color.png
└── references/
    ├── pptx.md        ← layout-by-layout guide + workflow
    ├── docx.md        ← document template guide + workflow
    ├── motifs.md      ← Pathways & Blocks
    ├── imagery.md     ← photography, illustration, icons
    ├── web.md         ← CSS tokens & web patterns
    ├── email.md       ← email rules
    └── svg.md         ← charts, diagrams, icons
```

Always copy assets to a working directory before editing. Never modify the originals inside the skill folder.

---
