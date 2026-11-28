import type { EvidenceKind, SceneHandle } from '../types';
import { createScene } from '../beats';
import { createStage, AREA } from '../stage';
import { el, text } from '../svg';
import { v } from '../roles';
import { DUR, EASE } from '../timing';
import { evidenceTag } from '../primitives/tag';
import { enterTween, hideNow, placed } from '../primitives/common';
import { CHART } from '../primitives/chartParts';

export interface ClaimSide { value: string; label: string }
export interface ClaimPair {
  name: string;
  context: string;
  claimed: ClaimSide;
  measured: ClaimSide;
  evidence: EvidenceKind;
  /** One beat for both sides instead of claimed then measured. */
  together?: boolean;
  /** Draw a rule above, to set the row apart from the pairs. */
  separate?: boolean;
}
export interface ClaimSpec { pairs: ClaimPair[]; top?: number; rowH?: number; source: string }

const NUM = 72;
const X_CLAIM = 700;
const X_ARROW = 1040;
const X_MEAS = 1130;

/** Rows of claimed versus measured numbers: claimed in Neutral 500 first, measured slides in beside it in Neutral 950. */
export function claimVsMeasured(spec: ClaimSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const stage = createStage(container, 'light');
    const root = stage.layers.nodes;
    const top = spec.top ?? 340;
    const rowH = spec.rowH ?? 150;
    const beats: { id: string; build: (tl: gsap.core.Timeline, t0: number) => void }[] = [];

    spec.pairs.forEach((p, i) => {
      const y = top + i * rowH + (p.separate ? 24 : 0);
      let rule: SVGLineElement | null = null;
      if (p.separate) {
        const r = rule = el('line', { x1: AREA.x0, x2: AREA.x1, y1: y - 52, y2: y - 52 }, root);
        r.style.stroke = v('--neutral-200');
        r.style.strokeWidth = '2';
      }
      const { inner: claim } = placed(root, 0, y, 'claim');
      text(claim, p.name, { x: AREA.x0, y: -14, font: 'heading', size: 32, weight: 600, fill: v('--neutral-950') });
      text(claim, p.context, { x: AREA.x0, y: 26, font: 'body', size: CHART.label, fill: v('--neutral-700') });
      text(claim, p.claimed.value, { x: X_CLAIM, y: -10, font: 'heading', size: NUM, weight: 500, fill: v('--neutral-500'), tracking: -0.02 });
      text(claim, p.claimed.label, { x: X_CLAIM, y: 46, font: 'body', size: CHART.label, fill: v('--neutral-600') });
      const arrow = el('path', { d: `M${X_ARROW} ${y - 10} h48 m-14 -14 l14 14 l-14 14`, fill: 'none' }, root);
      arrow.style.stroke = v('--neutral-500');
      arrow.style.strokeWidth = '3';
      arrow.style.strokeLinecap = 'round';
      arrow.style.strokeLinejoin = 'round';
      const { inner: meas } = placed(root, 0, y, 'measured');
      text(meas, p.measured.value, { x: X_MEAS, y: -10, font: 'heading', size: NUM, weight: 500, fill: v('--neutral-950'), tracking: -0.02 });
      text(meas, p.measured.label, { x: X_MEAS, y: 46, font: 'body', size: CHART.label, fill: v('--neutral-950') });
      evidenceTag(meas, p.evidence, AREA.x1 - 250, -26);
      [claim, arrow, meas, ...(rule ? [rule] : [])].forEach(hideNow);

      const showMeasured = (tl: gsap.core.Timeline, at: number) => {
        enterTween(tl, arrow, at, { dur: DUR.state });
        tl.fromTo(meas, { autoAlpha: 0, x: 60 }, { autoAlpha: 1, x: 0, duration: DUR.enter, ease: EASE.enter, immediateRender: true }, at + 0.1);
      };
      if (p.together) {
        beats.push({ id: `pair-${i}`, build: (tl, t0) => { if (rule) enterTween(tl, rule, t0); enterTween(tl, claim, t0, { y: 16 }); showMeasured(tl, t0 + DUR.enter + 0.2); } });
      } else {
        beats.push({ id: `claim-${i}`, build: (tl, t0) => enterTween(tl, claim, t0, { y: 16 }) });
        beats.push({ id: `measured-${i}`, build: (tl, t0) => showMeasured(tl, t0) });
      }
    });

    text(root, spec.source, { x: AREA.x0, y: 984, font: 'body', size: CHART.source, weight: 700, fill: v('--neutral-700') });
    return createScene({ el: stage.svg, beats, onDestroy: () => stage.svg.remove() });
  };
}
