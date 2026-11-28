import { scaleTime } from 'd3-scale';
import { timeMonth } from 'd3-time';
import { timeFormat, utcParse } from 'd3-time-format';
import type { Timeline } from '../gsap';
import type { Beat, SceneHandle, Surface } from '../types';
import { createStage } from '../stage';
import { createScene } from '../beats';
import { v } from '../roles';
import { el, text } from '../svg';
import { textWidth, wrap } from '../fonts';
import { DUR, EASE } from '../timing';

export interface TimelineGroup {
  /** Colour token name, e.g. '--green-500'. */
  color: string;
  /** Sentence shown below the axis when the group is highlighted. */
  sentence: string;
}

export interface TimelineEvent {
  date: string; // YYYY-MM-DD
  label: string;
  /** Group key; null or unknown draws the event in the neutral colour. */
  group?: string | null;
}

/** A coloured stretch of the axis, e.g. the two segments of slide 2's line. */
export interface TimelineSegment {
  from: string;
  to: string;
  label: string;
  color: string;
}

export interface TimelineSpec {
  surface?: Surface;
  start: string;
  end: string;
  events: TimelineEvent[];
  groups?: Record<string, TimelineGroup>;
  segments?: TimelineSegment[];
  /** Highlight each group in turn after the events drop in, then show all again. */
  highlight?: boolean;
  /** Legend line for events without a group, shown on the final beat. */
  neutralLabel?: string;
  axisY?: number;
  x0?: number;
  x1?: number;
}

const parse = utcParse('%Y-%m-%d');
const toDate = (s: string) => parse(s) as Date;
const NEUTRAL = '--neutral-400';
const LABEL_W = 300;
const TIER_GAP = 116;
const STEM = 56;
const LINE = 30;

interface Placed { x0: number; x1: number; side: -1 | 1; tier: number; mx: number }

/** Builds the timeline scene: axis draw, events month by month, then group highlights. */
export function timeline(spec: TimelineSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const surface = spec.surface ?? 'light';
    const stage = createStage(container, surface);
    const axisY = spec.axisY ?? 500;
    const X0 = spec.x0 ?? 120;
    const X1 = spec.x1 ?? 1800;
    const start = toDate(spec.start);
    const end = toDate(spec.end);
    const x = scaleTime().domain([start, end]).range([X0, X1]);
    const fmtTick = timeFormat('%b');
    const fmtDate = timeFormat('%-d %b');
    const groups = spec.groups ?? {};
    const colorOf = (g?: string | null) => (g && groups[g] ? groups[g].color : NEUTRAL);
    const ink = surface === 'light' ? '--text-on-light' : '--text-on-dark';
    const muted = surface === 'light' ? '--text-muted-on-light' : '--text-muted-on-dark';
    const axisCol = surface === 'light' ? '--chart-axis-light' : '--chart-axis-dark';

    // Axis
    const axis = el('g', { class: 'tl-axis' }, stage.layers.tracks);
    const line = el('line', { x1: X0, x2: X1, y1: axisY, y2: axisY, stroke: v(axisCol), 'stroke-width': 3, 'stroke-linecap': 'round' }, axis);
    const ticks = timeMonth.range(timeMonth.ceil(start), end).map((d) => {
      const g = el('g', {}, axis);
      el('line', { x1: x(d), x2: x(d), y1: axisY - 10, y2: axisY + 10, stroke: v(axisCol), 'stroke-width': 2 }, g);
      // Month name centred in its month, not on the boundary.
      const mid = Math.min(x(timeMonth.offset(d, 1)), X1);
      text(g, fmtTick(d), { x: (x(d) + mid) / 2, y: axisY + 30, font: 'body', size: 24, fill: v(muted), anchor: 'middle' });
      return { g, d };
    });

    const segs = (spec.segments ?? []).map((s) => {
      const a = x(toDate(s.from));
      const b = x(toDate(s.to));
      const g = el('g', {}, axis);
      const bar = el('line', { x1: a, x2: b, y1: axisY, y2: axisY, stroke: v(s.color), 'stroke-width': 12, 'stroke-linecap': 'round' }, g);
      const lbl = text(g, s.label, { x: (a + b) / 2, y: axisY - 36, font: 'heading', size: 28, weight: 500, fill: v(ink), anchor: 'middle' });
      return { bar, lbl };
    });

    // Label placement: alternate sides, take the nearest free tier, fall back to the other side.
    const sorted = [...spec.events].sort((a, b) => a.date.localeCompare(b.date));
    const placed: Placed[] = [];
    const items = sorted.map((ev, i) => {
      const d = toDate(ev.date);
      const mx = x(d);
      const lines = wrap(ev.label, 'heading', 26, LABEL_W);
      const w = Math.max(textWidth(fmtDate(d), 'body', 24), ...lines.map((l) => textWidth(l, 'heading', 26)));
      const cx = Math.max(X0 - 40 + w / 2, Math.min(X1 + 40 - w / 2, mx));
      const pref: -1 | 1 = i % 2 === 0 ? -1 : 1;
      let spot: Placed | null = null;
      // Nearest tier first, then a label nudged sideways off its stem, then the other side.
      search: for (let tier = 0; tier < 3; tier++) {
        for (const side of [pref, -pref as -1 | 1]) {
          for (const dx of [0, 130, -130, 200, -200]) {
            const c = Math.max(X0 - 40 + w / 2, Math.min(X1 + 40 - w / 2, cx + dx));
            const cand = { x0: c - w / 2 - 16, x1: c + w / 2 + 16, side, tier, mx };
            // Stems cross every nearer tier, so labels must clear farther stems and vice versa.
            const clash = placed.some((p) => p.side === side && (
              (p.tier === tier && p.x0 < cand.x1 && cand.x0 < p.x1) ||
              (p.tier > tier && p.mx > cand.x0 && p.mx < cand.x1) ||
              (p.tier < tier && mx > p.x0 && mx < p.x1)));
            if (!clash) { spot = cand; break search; }
          }
        }
      }
      spot ??= { x0: cx - w / 2, x1: cx + w / 2, side: pref, tier: 2, mx };
      placed.push(spot);

      const col = colorOf(ev.group);
      const g = el('g', { class: 'tl-event', 'data-group': ev.group ?? '' }, stage.layers.nodes);
      const blockH = LINE * (lines.length + 1);
      const near = STEM + (spot.side > 0 ? 40 : 0) + spot.tier * TIER_GAP;
      const stemEnd = spot.side < 0 ? axisY - near : axisY + near;
      const stem = el('line', { x1: mx, x2: mx, y1: spot.side > 0 ? axisY + 46 : axisY, y2: stemEnd, stroke: v(col), 'stroke-width': 2 }, g);
      const lab = el('g', {}, g);
      const top = spot.side < 0 ? stemEnd - 8 - blockH : stemEnd + 8;
      const lx = (spot.x0 + spot.x1) / 2;
      text(lab, fmtDate(d), { x: lx, y: top + LINE / 2, font: 'body', size: 24, fill: v(muted), anchor: 'middle' });
      lines.forEach((l, k) => text(lab, l, { x: lx, y: top + LINE * (k + 1.5), font: 'heading', size: 26, weight: 500, fill: v(ink), anchor: 'middle' }));
      const dot = el('circle', { cx: mx, cy: axisY, r: 14, fill: v(col), stroke: v(surface === 'light' ? '--white' : '--bg-dark'), 'stroke-width': 4 }, g);
      return { ev, d, g, dot, stem, lab, side: spot.side };
    });

    // Legend rows below the axis, one per group, plus the neutral line.
    const legendKeys = Object.keys(groups);
    const lowest = Math.max(axisY + 40, ...items.map((it, i) => (it.side > 0 ? axisY + STEM + 40 + placed[i].tier * TIER_GAP + 8 + LINE * 3 : 0)));
    const legY0 = lowest + 40;
    const legend = legendKeys.map((k, i) => {
      const g = el('g', {}, stage.layers.overlay);
      const y = legY0 + i * 50;
      el('circle', { cx: X0 - 40 + 12, cy: y, r: 12, fill: v(groups[k].color) }, g);
      text(g, groups[k].sentence, { x: X0 - 40 + 40, y, font: 'body', size: 32, fill: v(ink) });
      return { k, g };
    });
    let neutral: SVGGElement | null = null;
    if (spec.neutralLabel) {
      neutral = el('g', {}, stage.layers.overlay);
      const y = legY0 + legendKeys.length * 50;
      el('circle', { cx: X0 - 40 + 12, cy: y, r: 12, fill: v(NEUTRAL) }, neutral);
      text(neutral, spec.neutralLabel, { x: X0 - 40 + 40, y, font: 'body', size: 26, fill: v(muted) });
    }
    const hide = (t: Element) => {
      (t as SVGElement).style.opacity = '0';
      (t as SVGElement).style.visibility = 'hidden';
    };
    [...items.map((i) => i.g), ...legend.map((l) => l.g), ...ticks.map((t) => t.g), ...segs.flatMap((s) => [s.bar, s.lbl])].forEach(hide);
    if (neutral) hide(neutral);

    const beats: Beat[] = [];
    beats.push({
      id: 'axis',
      build(tl: Timeline, t0) {
        tl.fromTo(line, { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.2, ease: 'power2.inOut', immediateRender: true }, t0);
        ticks.forEach((tk, i) => tl.to(tk.g, { autoAlpha: 1, duration: DUR.state, ease: EASE.enter }, t0 + (1.2 * (x(tk.d) - X0)) / (X1 - X0) + i * 0));
      },
    });
    if (segs.length) {
      beats.push({
        id: 'segments',
        build(tl, t0) {
          segs.forEach((s, i) => {
            const at = t0 + i * 0.7;
            tl.set(s.bar, { autoAlpha: 1 }, at);
            tl.fromTo(s.bar, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.6, ease: EASE.travel, immediateRender: false }, at);
            tl.fromTo(s.lbl, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: DUR.state, ease: EASE.enter, immediateRender: false }, at + 0.3);
          });
        },
      });
    }
    if (items.length) {
      beats.push({
        id: 'events',
        build(tl, t0) {
          const months = Math.max(1, timeMonth.count(start, end));
          const step = Math.min(0.2, 2 / months);
          items.forEach((it) => {
            const at = t0 + timeMonth.count(start, it.d) * step;
            tl.set(it.g, { autoAlpha: 1 }, at);
            tl.fromTo(it.dot, { y: -40, opacity: 0 }, { y: 0, opacity: 1, duration: DUR.enter, ease: 'back.out(2)', immediateRender: false }, at);
            tl.fromTo(it.stem, { drawSVG: '0%' }, { drawSVG: '100%', duration: DUR.state, ease: EASE.enter, immediateRender: false }, at + 0.08);
            tl.fromTo(it.lab, { opacity: 0, y: 10 * it.side }, { opacity: 1, y: 0, duration: DUR.state, ease: EASE.enter, immediateRender: false }, at + 0.16);
          });
        },
      });
    }
    if (spec.highlight) {
      legendKeys.forEach((k, gi) => {
        beats.push({
          id: `group-${k}`,
          build(tl, t0) {
            items.forEach((it) => tl.to(it.g, { opacity: it.ev.group === k ? 1 : 0.3, duration: DUR.state, ease: EASE.state }, t0));
            legend.forEach((l, li) => {
              if (li === gi) tl.fromTo(l.g, { autoAlpha: 0, x: -12 }, { autoAlpha: 1, x: 0, duration: DUR.enter, ease: EASE.enter, immediateRender: false }, t0 + 0.1);
              else if (li < gi) tl.to(l.g, { opacity: 0.3, duration: DUR.state, ease: EASE.state }, t0);
            });
          },
        });
      });
      beats.push({
        id: 'all',
        build(tl, t0) {
          items.forEach((it) => tl.to(it.g, { opacity: 1, duration: DUR.state, ease: EASE.state }, t0));
          legend.forEach((l) => tl.to(l.g, { opacity: 1, duration: DUR.state, ease: EASE.state }, t0));
          if (neutral) tl.to(neutral, { autoAlpha: 1, duration: DUR.state, ease: EASE.enter }, t0 + 0.1);
        },
      });
    }
    return createScene({ el: stage.svg, beats, onDestroy: () => stage.svg.remove() });
  };
}
