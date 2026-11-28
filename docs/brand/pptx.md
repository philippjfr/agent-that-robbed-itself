# Anaconda 2026 PowerPoint Template — Layout Guide

Template: `assets/Anaconda_Company_Template_2026.pptx`
Live source: https://docs.google.com/presentation/d/1xrowtXJhyiZ96lM5xYgIvjLnSAthpfZP/edit (wins if the two disagree)

- 16:9, 10 in × 5.625 in. One slide master, **25 layouts**, 21 example slides.
- There is no longer a separate Light and Dark file. Every layout exists in a **White** and a **Lilac 900 (`#1F1945`)** variant. Mixing them in one deck is intended and encouraged.
- Theme colors: dk1 `#0C0C0C`, lt1 `#FFFFFF`, dk2 `#1F1945`, lt2 `#F7F8F9`, accent1 `#08CA4A`, accent2 `#5FE419`, accent3 `#9CF215`, accent4 `#6D5BF6`, accent5 `#443998`, accent6 `#FFDD00`.
- Master fonts: Space Grotesk Medium (titles), Space Grotesk Light, Inter (body). Arial fallback.
- Every content layout carries the logo top-left and a footer reading "Confidential & Proprietary © 2026 Anaconda" plus slide number. Do not move or edit these.

---

## Workflow

1. Copy the template to a working directory. Never edit the skill's copy.
2. Ask the user: mostly dark, mostly white, or mixed? (Default if unanswered: cover and section openers dark, content slides white, closing dark.)
3. **Delete all 21 example slides** — they are documentation. In python-pptx:

```python
from pptx import Presentation
prs = Presentation("Anaconda_Company_Template_2026.pptx")
sldIdLst = prs.slides._sldIdLst
for sldId in list(sldIdLst):
    prs.part.drop_rel(sldId.rId)
    sldIdLst.remove(sldId)
```

4. Add slides from layouts by index: `layout = prs.slide_masters[0].slide_layouts[13]`.
5. Fill placeholders by `idx` (see maps below): `slide.placeholders[idx].text_frame.text = ...`.
6. Placeholders you don't use: delete them (`ph._element.getparent().remove(ph._element)`) so no "Click to add text" prompts remain.
7. **Body placeholders are bulleted by default.** For prose paragraphs, agenda items, or column headers, turn bullets off per paragraph:

```python
from pptx.oxml.ns import qn
def no_bullet(paragraph):
    pPr = paragraph._p.get_or_add_pPr()
    for tag in ("a:buChar", "a:buAutoNum", "a:buNone"):
        for el in pPr.findall(qn(tag)): pPr.remove(el)
    pPr.insert(0, pPr.makeelement(qn("a:buNone"), {}))
    pPr.set("indent", "0"); pPr.set("marL", "0")
```
   Agenda pattern (layout 16/17): one paragraph per item, `no_bullet()`, number as its own run in Space Grotesk colored Green 400 (dark) / Lilac 500 (light), then a line break and the item text in Inter.

8. Save to the outputs folder. Render to PDF/PNG and inspect at least the cover, one content slide, and the closer.

Layout names inside the file are auto-generated (`One Column Layout_1_1_1_2_2`, `TITLE_1_3_1_4`, …). **Always address layouts by index**, never by name.

---

## Layout Map

Coordinates are inches from top-left. `T` = TITLE, `S` = SUBTITLE, `B` = BODY, `P` = PICTURE.

### Covers / title slides

| # | Background | Placeholders | Description |
|---|---|---|---|
| **13** | Lilac 900 | T idx0 (0.30, 1.15, 4.98×2.09) · S idx1 (0.30, 3.32, 4.98×1.34) | **Primary cover.** Title left, subtitle beneath, Pathway cluster with Block accents filling the right half. Title placeholder holds 2–3 lines at 36pt. |
| **15** | White | same as 13 | White cover. |
| **12** | Lilac 900 | T idx0 (0.30, 1.15, 5.37×1.27) · S idx1 (0.30, 2.54, 4.98×0.88) · P idx2 (0.40, 3.89, 1.42×1.34) · S idx3 (1.94, 3.89, 2.39×1.34) | **Cover with headshot.** Picture placeholder bottom-left for the presenter photo; idx3 for name / title / date. Motif cluster right. |
| **14** | White | same as 12 | White cover with headshot. |
| **19** | Lilac 900 | T idx0 (0.41, 1.66, 5.85×1.22) · S idx1 (0.40, 3.09, 9.00×0.58) | **Alternate cover.** One large Pathway with a single logomark Block, right side; title sits lower-left. Use for webinar or event titles. |
| **21** | White | same as 19 | White alternate cover. |

### Agenda

| # | Background | Placeholders | Description |
|---|---|---|---|
| **16** | Lilac 900 | T idx0 (0.65, 1.21, 3.10×0.93) · B idx1 (3.75, 1.28, 5.90×3.38) | **Agenda.** Title left ("Agenda"), numbered list right. Pathway staircase bottom-left. Example format: number in Space Grotesk Lilac/Green (`01`), item in Inter 13pt sentence case, 1.25 spacing. |
| **17** | White | T idx0 (0.65, 1.21, 3.10×0.93) · B idx1 (3.75, 1.28, 5.00×3.38) | White agenda. |

### Section openers

| # | Background | Placeholders | Description |
|---|---|---|---|
| **18** | Lilac 900 | T idx0 (0.51, 2.73, 8.99×0.69) · S idx1 (0.50, 3.46, 9.00×0.58) | **Section opener.** Centered green logomark above a centered title and optional subtitle. Also works for a single key statement or quote. |
| **20** | White | same as 18 | White section opener. |

### Content slides

All content layouts share: T idx0 at (0.30, 0.50, ~9.3×0.69) and S idx5 (0.31, 1.21, 9.29×0.51) — the subtitle is optional; delete it if unused.

| # | Background | Body placeholders | Description |
|---|---|---|---|
| **9** | Lilac 900 | B idx2 (0.30, 1.71, 7.36×3.52) | **Single column.** One text block. Do not widen it — go to two columns instead. |
| **3** | White | B idx1 (0.30, 1.71, 7.79×3.52) | White single column. |
| **8** | Lilac 900 | B idx2 (0.30, 1.81, 4.45×3.40) · B idx3 (5.12, 1.81, 4.48×3.40) | **Two columns.** Comparisons, before/after, problem/solution, text + chart. |
| **2** | White | same as 8 | White two columns. |
| **7** | Lilac 900 | B idx1 (0.30, 1.84, 2.88×3.35) · B idx2 (3.51, …) · B idx3 (6.72, …) | **Three columns.** Three pillars, three steps, three personas. Put a short bold header line in each body then the description. |
| **1** | White | same as 7 | White three columns. |
| **6** | Lilac 900 | B idx1 (0.31, 1.89, 2.25×3.31) · B idx2 (2.66, …) · B idx3 (5.01, …) · B idx4 (7.35, …) | **Four columns.** Feature grids, four-step process. Keep each column to ~5 short lines. |
| **0** | White | same as 6 | White four columns. |

### Split screen

| # | Background | Placeholders | Description |
|---|---|---|---|
| **22** | Left Lilac 900 / right White | T idx2 (0.30, 0.55, 4.43×1.31) title · S idx3 (0.30, 1.86, 4.43×0.73) subtitle · B idx1 (0.30, 2.61, 4.43×2.62) body · B idx4 (5.28, 0.50, 4.29×4.21) right panel content · T idx0 (5.27, 4.74, 4.33×0.49) caption | **Split screen.** Dark text panel on the left (title, subtitle, body), white panel on the right for an image, chart, screenshot, or supporting text; small caption under the right panel. The template's own Colors/Fonts slide uses this layout. |
| **23** | Left White / right Lilac 900 | same idx map; caption T idx0 at (5.27, 4.47, 4.33×0.76) | Mirror-tone split: white text panel left, dark panel right. |

### Blank / utility

| # | Background | Description |
|---|---|---|
| **10** | Lilac 900 | Blank with logo header + footer. For full-bleed charts, diagrams, screenshots. |
| **4** | White | Blank with logo header + footer. |
| **11** | Lilac 900 | Completely blank — no logo, no footer. Use only for full-bleed imagery. |
| **5** | White | Completely blank. |

### Closing

| # | Background | Description |
|---|---|---|
| **24** | Lilac 900 | **Thank you.** Fixed "Thank you." headline, white horizontal logo, `www.anaconda.com` in Green. Pathway cluster top-right. No placeholders — use as-is, or add a text box beneath the URL for contact details (Inter, white, 13pt). |

---

## Typography inside the template

The template's own guidance slide says:

| Element | Face | Size |
|---|---|---|
| Titles & headings | Space Grotesk Medium | Title placeholder default 28–36pt, single line spacing |
| Subheadings | Space Grotesk Semibold or Bold | 17–18pt |
| Paragraphs | Inter Regular | 13pt default; **never smaller than 9pt** |
| Captions | Inter Bold | 7–8pt |
| Agenda numbers | Space Grotesk | Lilac 500 on white, Green 400 on dark |

- Body text boxes use custom line spacing **1.25**; titles are single. If you create a new text box, copy these values.
- Headings in **Title Case**; subheads and body in sentence case.
- When importing text: "Paste without formatting" so template styles apply.
- If the user's machine lacks the fonts, PowerPoint falls back to Arial. Layouts must still hold — don't rely on Space Grotesk's narrow width to make a line fit.

## Color inside the template

| Purpose | Light slides | Dark slides |
|---|---|---|
| Text | Neutral 950 `#0C0C0C` | White `#FFFFFF` |
| Accent / numbers / highlights | Lilac 500 `#6D5BF6`, Green 500 `#08CA4A` | Green 400 `#5FE419`, Green 300 `#9CF215`, Lilac 300 `#A296FE` |
| Section fills, table bands | Neutral 50 `#F7F8F9`, Green 500 with Neutral 950 text | Lilac 700 `#443998`, Lilac 800 `#2E2667` |
| Emphasis pop (rare, ≤1 element) | Yellow `#FFDD00` | Yellow `#FFDD00` |

Charts: series order Green 500 → Lilac 500 → Green 300 → Lilac 300 → Neutral 500 → Lilac 700. Gridlines Neutral 200 (light) / Lilac 700 (dark). Never white text on Green 500.

## Don'ts specific to this template

- Don't use the old Light/Dark template files or any layout index list from v4 — indices have changed completely.
- Don't reposition, recolor, or delete the Pathway clusters baked into covers, agenda, section openers, and the closer. If you need a motif-free dark slide, use layout 10 or 11.
- Don't add black (`#000000`) fills or Dark Grey `#383838` anywhere.
- Don't shrink body text below 9pt to fit; split the slide.
- Don't leave empty placeholders on delivered slides.
- Don't leave the 21 example slides in the deck.
