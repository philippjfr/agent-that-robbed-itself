# Anaconda Brand: SVG / Charts / Diagrams (2026)

For Pathway and Block motif construction see `motifs.md`. For icons see `imagery.md`.

## SVG canvas setup

```svg
<!-- Light -->
<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg"
     style="font-family:'Inter',Arial,sans-serif; background:#FFFFFF;">
<!-- Dark -->
<svg viewBox="0 0 800 500" xmlns="http://www.w3.org/2000/svg"
     style="font-family:'Inter',Arial,sans-serif; background:#1F1945;">
```
Never `background:#000000`.

## Color constants

```
Green 500   #08CA4A    Lilac 500   #6D5BF6    Neutral 950 #0C0C0C
Green 400   #5FE419    Lilac 400   #9183FF    Neutral 700 #6A6D74
Green 300   #9CF215    Lilac 300   #A296FE    Neutral 500 #A6ABB7
Green 800   #056B29    Lilac 700   #443998    Neutral 300 #C9CCD5
Green 200   #C1FF60    Lilac 900   #1F1945    Neutral 200 #D5D8DF
Green 100   #DEFFAA    Lilac 950   #171236    Neutral 50  #F7F8F9
Yellow      #FFDD00 (≤ one small element, rarely)     White #FFFFFF
```

## Data visualization

### Series order (categorical)
Light background:
1. `#08CA4A` Green 500
2. `#6D5BF6` Lilac 500
3. `#056B29` Green 800
4. `#443998` Lilac 700
5. `#9CF215` Green 300
6. `#A296FE` Lilac 300
7. `#A6ABB7` Neutral 500

Dark (Lilac 900) background:
1. `#5FE419` Green 400
2. `#A296FE` Lilac 300
3. `#08CA4A` Green 500
4. `#CCC6FF` Lilac 100
5. `#C1FF60` Green 200
6. `#FFFFFF` White
7. `#B8BDC8` Neutral 400

```js
const ANACONDA_LIGHT = ['#08CA4A','#6D5BF6','#056B29','#443998','#9CF215','#A296FE','#A6ABB7'];
const ANACONDA_DARK  = ['#5FE419','#A296FE','#08CA4A','#CCC6FF','#C1FF60','#FFFFFF','#B8BDC8'];
```

### Sequential / progression
Use one ramp, ≤ 4 steps apart: Green 100→500 (`#DEFFAA → #08CA4A`) or Lilac 200→600. Tints and shades only appear when the primary hue is present.

### Chart furniture
| Element | Light | Dark |
|---|---|---|
| Gridlines | `#D5D8DF` (Neutral 200), 1px | `#443998` (Lilac 700), 1px |
| Axis lines | `#C9CCD5` | `#594AC8` |
| Axis labels / ticks | `#6A6D74` Inter 12–13px | `#CCC6FF` Inter 12–13px |
| Chart title | `#0C0C0C` Space Grotesk 500, 20–24px | `#FFFFFF` |
| Eyebrow / category label | `#6D5BF6` Space Mono Bold 11–12px caps, 15% tracking | `#A296FE` |
| Data labels | `#0C0C0C` Inter 600 | `#FFFFFF` Inter 600 |
| Highlighted bar/point | Green 500 (others Neutral 300) | Green 400 (others Lilac 700) |

- Minimum text 12px; labels never below 11px.
- Don't put white text inside Green 500 bars — use Neutral 950, or place the label outside.
- No 3D, no drop shadows, no gradients across families. Bar corner radius 4px max.
- Negative values: Lilac 700 or Neutral 700, not red (red is reserved for errors).

### Recharts / Chart.js
```jsx
// Recharts
<Bar dataKey="value" fill="#08CA4A" radius={[4,4,0,0]} />
<CartesianGrid stroke="#D5D8DF" vertical={false} />
<XAxis tick={{ fill:'#6A6D74', fontFamily:'Inter', fontSize:12 }} axisLine={{ stroke:'#C9CCD5' }} />
```
```js
// Chart.js
Chart.defaults.font.family = "'Inter', Arial, sans-serif";
Chart.defaults.color = '#6A6D74';
datasets: [{ backgroundColor: ANACONDA_LIGHT[0], borderRadius: 4 }]
scales: { y: { grid: { color: '#D5D8DF' } } }
```

## Architecture / flow diagrams

| Element | Light | Dark |
|---|---|---|
| Node fill | `#FFFFFF` | `#171236` (Lilac 950) |
| Node stroke | `#C9CCD5` 1.5px; emphasized `#6D5BF6` or `#08CA4A` 2px | `#443998` 1.5px; emphasized `#5FE419` |
| Node radius | 12px (echoes Pathway nodes; never 0 — square corners are for Blocks) | 12px |
| Node text | `#0C0C0C` Inter 600 13–14px | `#FFFFFF` |
| Connectors | `#6D5BF6` 2px (control/flow) · `#08CA4A` 2px (data/success) · `#A6ABB7` 1.5px dashed (optional) | `#A296FE` · `#5FE419` · `#898D96` |
| Group / swimlane fill | `#F7F8F9`, stroke `#D5D8DF` | `#2E2667`, stroke `#443998` |
| Group label | `#6D5BF6` Space Mono Bold 11px caps | `#A296FE` |
| Anaconda-owned component | fill `#DEFFAA` (Green 100), stroke `#08CA4A`, text `#0C0C0C` | fill `#08CA4A`, text `#0C0C0C` |

```svg
<defs>
  <marker id="arrowLilac" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
    <polygon points="0 0, 10 3.5, 0 7" fill="#6D5BF6"/>
  </marker>
  <marker id="arrowGreen" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
    <polygon points="0 0, 10 3.5, 0 7" fill="#08CA4A"/>
  </marker>
</defs>
<rect x="50" y="50" width="180" height="64" rx="12" fill="#FFFFFF" stroke="#C9CCD5" stroke-width="1.5"/>
<text x="140" y="87" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="14" font-weight="600" fill="#0C0C0C">Service Name</text>
<line x1="230" y1="82" x2="300" y2="82" stroke="#6D5BF6" stroke-width="2" marker-end="url(#arrowLilac)"/>
```

Connectors run orthogonally (0°/90°) or at 45°, matching the Pathway angle discipline. Keep one connector style per meaning and add a small legend when two colors are used.

## Icons in SVG
- Lucide line style: `fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`, 24-unit grid.
- Stroke color: `#0C0C0C` (light) / `#FFFFFF` (dark); accent `#08CA4A` or `#6D5BF6` (Green 800 `#056B29` for small icons that must pass contrast on white).
- Don't mix stroke weights or filled and line icons.

## Decorative elements
- **Use Pathways and Blocks** (`motifs.md`) for decoration. Pathway: rounded nodes at one angle, Green 100–500 gradient or solid Lilac 500–700, no stroke. Block: square, solid fill, ≤3 per layout.
- The old "green circle arc / partial logo ring" decorative pattern is **retired**. Never draw the logomark as decoration; the logo is only ever used as the logo.
- Gradients: same family only, ≤4 steps; never include Yellow.
