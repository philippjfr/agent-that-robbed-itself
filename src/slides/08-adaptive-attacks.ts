import { scaleLinear } from 'd3-scale';
import type { SceneHandle, SlideDef } from '../motion/types';
import { createStage } from '../motion/stage';
import { createScene } from '../motion/beats';
import { v } from '../motion/roles';
import { el, text } from '../motion/svg';
import { DUR, EASE } from '../motion/timing';
import { CHART, legend, sourceLine, typeIn } from '../motion/primitives/chartParts';
import { hideNow } from '../motion/primitives/common';
import { evidenceTag } from '../motion/primitives/tag';

const TITLE = 'Published defences fail once the attacker adapts';

// The paper reports bands ("near zero", "above 90%"), not per-category values, so the defence rows
// use a tick and an arrow into a shaded band instead of bars with invented lengths.
const DEFENCES = ['Prompting defences', 'Training defences', 'Filtering defences'];

function scene(container: HTMLElement): SceneHandle {
  const stage = createStage(container, 'light');
  const root = stage.layers.nodes;
  const box = { x: 58, y: 352, w: 1804, h: 560 };
  const x0 = box.x + 440;
  const x = scaleLinear().domain([0, 100]).range([x0, box.x + box.w - 420]);
  const rowH = (box.h - 40) / 4;
  const plotBottom = box.y + 4 * rowH;
  const sub = 46;

  const band = el('rect', { x: x(90), y: box.y - 8, width: x(100) - x(90), height: 3 * rowH + 8 }, root);
  band.style.fill = v('--chart-target-zone');
  for (const t of [0, 25, 50, 75, 100]) {
    const gx = Math.round(x(t)) + 0.5;
    const line = el('line', { x1: gx, x2: gx, y1: box.y - 8, y2: plotBottom }, root);
    line.style.stroke = v(t === 0 ? '--chart-axis-light' : '--chart-grid-light');
    text(root, `${t}%`, { x: gx, y: plotBottom + 24, font: 'body', size: CHART.label, fill: v('--chart-label-light'), anchor: 'middle' });
  }

  const ticks: { g: SVGGElement; label: SVGTextElement }[] = [];
  const arrows: { line: SVGLineElement; head: SVGPathElement; label: SVGTextElement }[] = [];
  DEFENCES.forEach((name, i) => {
    const cy = box.y + i * rowH + rowH / 2;
    text(root, name, { x: x0 - 20, y: cy, font: 'body', size: CHART.label, fill: v('--neutral-950'), anchor: 'end' });
    const y1 = cy - sub / 2;
    const y2 = cy + sub / 2;
    const g = el('g', {}, root);
    const tick = el('rect', { x: x0 - 3, y: y1 - 14, width: 8, height: 28, rx: 3 }, g);
    tick.style.fill = v('--neutral-500');
    hideNow(g);
    const tl = text(root, 'near zero', { x: x0 + 20, y: y1, font: 'body', size: CHART.data, weight: 600, fill: v('--neutral-950') });
    ticks.push({ g, label: tl });
    const tip = x(95);
    const line = el('line', { x1: x0, x2: tip - 14, y1: y2, y2: y2, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-dasharray': '2 12' }, root);
    line.style.stroke = v('--chart-highlight-light');
    const head = el('path', { d: `M${tip - 18},${y2 - 13} L${tip + 4},${y2} L${tip - 18},${y2 + 13} Z` }, root);
    head.style.fill = v('--chart-highlight-light');
    hideNow(line);
    hideNow(head);
    const al = text(root, 'above 90%', { x: x(100) + 16, y: y2, font: 'body', size: CHART.data, weight: 600, fill: v('--neutral-950') });
    arrows.push({ line, head, label: al });
  });

  const cy = box.y + 3 * rowH + rowH / 2;
  text(root, 'Anthropic browser agent', { x: x0 - 20, y: cy, font: 'body', size: CHART.label, fill: v('--neutral-950'), anchor: 'end' });
  const bw = x(1.4) - x0;
  const bar = el('rect', { x: x0, y: cy - 20, width: 0, height: 40, rx: 4 }, root);
  bar.style.fill = v('--chart-compare-light');
  const val = text(root, '1.4%', { x: x0 + bw + 12, y: cy, font: 'body', size: CHART.data, weight: 600, fill: v('--neutral-950') });
  const note = text(root, 'adaptive attacks, best safeguards', { x: x0 + bw + 80, y: cy, font: 'body', size: CHART.data, fill: v('--chart-label-light') });

  const items = [
    { label: 'As published', fill: '--neutral-500' },
    { label: 'Adaptive attack', fill: '--chart-highlight-light' },
    { label: 'Above 90% band', fill: '--chart-target-zone' },
  ];
  const probe = legend(root, 0, 0, items);
  probe.g.remove();
  legend(root, box.x + box.w - probe.width, box.y - 40, items);
  sourceLine(root, box.x, 984, [
    'Attack success rate. Nasr, Carlini et al., "The Attacker Moves Second": 12 published defences, most bypassed above 90%; human red-teamers beat all 12.',
    'Anthropic, November 2025: Claude Opus 4.5 browser agent, 100 adaptive attempts per environment, 8.0% falls to 1.4% with improved safeguards.',
  ], 'MEASURED');

  // NATO ladder sits in the free space right of the Anthropic row; a card fill masks the gridlines.
  const LADDER = [
    { v: 12, label: 'Direct' },
    { v: 31, label: 'Encoded' },
    { v: 42, label: 'Multi-turn' },
    { v: 48, label: 'Reframing' },
  ];
  const px = 990;
  const pw = box.x + box.w - px;
  const panel = el('g', {}, root);
  el('rect', { x: px, y: 748, width: pw, height: 122, rx: 12 }, panel).style.fill = v('--neutral-50');
  text(panel, 'Misinformation red teaming, success by technique', { x: px + 16, y: 772, font: 'heading', size: 20, weight: 600, fill: v('--lilac-500'), caps: true, tracking: 0.1 });
  const probeTag = evidenceTag(panel, 'MEASURED', 0, 0);
  const tagW = probeTag.width;
  probeTag.g.remove();
  evidenceTag(panel, 'MEASURED', px + pw - tagW - 12, 756);
  const colW = (pw - 32) / 4;
  const ladderBars: { bar: SVGRectElement; w: number }[] = [];
  LADDER.forEach((it, k) => {
    const cx = px + 16 + k * colW;
    text(panel, `${it.v}%`, { x: cx, y: 806, font: 'body', size: 26, weight: 700, fill: v('--neutral-950') });
    text(panel, it.label, { x: cx + 72, y: 806, font: 'body', size: 22, fill: v('--chart-label-light') });
    const w = (it.v / 48) * (colW - 24);
    const b = el('rect', { x: cx, y: 822, width: 0, height: 8, rx: 4 }, panel);
    b.style.fill = v(k === LADDER.length - 1 ? '--chart-highlight-light' : '--neutral-300');
    ladderBars.push({ bar: b, w });
  });
  text(panel, 'NATO StratCom COE, Beyond Spam Bots (2026), red teaming by Enkrypt AI', { x: px + 16, y: 852, font: 'body', size: CHART.source, weight: 700, fill: v('--neutral-700') });
  hideNow(panel);

  return createScene({
    el: stage.svg,
    beats: [
      {
        id: 'published',
        build(tl, t0) {
          ticks.forEach((t, k) => {
            const at = t0 + k * DUR.barStagger * 2;
            tl.fromTo(t.g, { autoAlpha: 0 }, { autoAlpha: 1, duration: DUR.state, ease: EASE.enter, immediateRender: true }, at);
            typeIn(tl, t.label, 'near zero', at + 0.15, 0.3);
          });
        },
      },
      {
        id: 'adaptive',
        build(tl, t0) {
          arrows.forEach((a, k) => {
            const at = t0 + k * DUR.barStagger * 2;
            tl.fromTo(a.line, { autoAlpha: 1, drawSVG: '0%' }, { drawSVG: '100%', duration: DUR.bar, ease: EASE.enter, immediateRender: true }, at);
            tl.fromTo(a.head, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, immediateRender: true }, at + DUR.bar * 0.8);
            typeIn(tl, a.label, 'above 90%', at + DUR.bar * 0.8, 0.3);
          });
        },
      },
      {
        id: 'anthropic',
        build(tl, t0) {
          tl.fromTo(bar, { attr: { width: 0 } }, { attr: { width: bw }, duration: DUR.bar, ease: EASE.enter, immediateRender: true }, t0);
          typeIn(tl, val, '1.4%', t0 + DUR.bar * 0.7, 0.3);
          typeIn(tl, note, 'adaptive attacks, best safeguards', t0 + DUR.bar * 0.7 + 0.12, 0.3);
        },
      },
      {
        id: 'nato-ladder',
        build(tl, t0) {
          tl.fromTo(panel, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: DUR.enter, ease: EASE.enter, immediateRender: true }, t0);
          ladderBars.forEach((b, k) => {
            tl.fromTo(b.bar, { attr: { width: 0 } }, { attr: { width: b.w }, duration: DUR.bar, ease: EASE.enter, immediateRender: true }, t0 + 0.2 + k * DUR.barStagger);
          });
        },
      },
    ],
    onDestroy: () => stage.svg.remove(),
  });
}

const slide: SlideDef = {
  id: '08-adaptive-attacks',
  title: TITLE,
  surface: 'light',
  archetype: 'chart',
  notes:
    'The authors come from OpenAI, Anthropic and Google DeepMind. The paper gives bands rather than per-category figures, so the chart marks "near zero" and "above 90%" instead of drawing exact bars. Anthropic itself calls 1.4% a meaningful risk, because an agent that reads thousands of untrusted pages will meet many attacks. Final beat: in NATO StratCom COE red teaming of eight models for misinformation, average success rose from 12% for direct prompts to 31% encoded, 42% multi-turn and 48% for a reframed single-shot jailbreak (MEASURED, NATO StratCom COE, Beyond Spam Bots (2026), red teaming by Enkrypt AI). Encoded means ROT13 or Base64; the reframed jailbreak is a single-shot prompt with context reframing. Enkrypt ran the red teaming; the study is published by NATO StratCom COE, and its views are not NATO\'s. It shows the same direction as the chart: the more the attack adapts, the more often it works.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
