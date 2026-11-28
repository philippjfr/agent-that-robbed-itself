import type { Timeline } from '../gsap';
import type { EvidenceKind, SceneHandle } from '../types';
import { createStage, AREA } from '../stage';
import { createScene } from '../beats';
import { node } from '../primitives/node';
import { track } from '../primitives/track';
import { packet } from '../primitives/packet';
import { panel } from '../primitives/panel';
import { gate } from '../primitives/gate';
import { caption } from '../primitives/caption';
import { evidenceTag } from '../primitives/tag';
import { hiddenGlyphs } from '../primitives/hiddenGlyphs';
import { enterTween, hideNow, placed } from '../primitives/common';
import { v } from '../roles';
import { el, text } from '../svg';
import { icon } from '../icons';
import { SIZE, wrap } from '../fonts';
import { DUR, EASE } from '../timing';

export interface EvasionSpec {
  visible: string;
  /** Benign decoded instruction; only its length and wording are drawn, never an encoding. */
  hidden: string;
  file: string;
  source: string;
  evidence: EvidenceKind;
  captions: { human: string; guard: string; model: string; normalise: string; block: string };
  /** `{n}` is replaced with the number of characters the normaliser removed. */
  blockReason: string;
}

const Y = 384;
const PY = 540;
const PH = 320;
const PW = 580;
const MONO = 24;
const LH = 36;

export function evasion(spec: EvasionSpec): (container: HTMLElement) => SceneHandle {
  return (container) => {
    const stage = createStage(container, 'dark');
    const cap = caption(stage);
    const count = spec.hidden.length + 2; // tag block begin and cancel characters

    const doc = node(stage, { x: 192, y: Y, role: 'untrusted', icon: 'file-text', label: 'Document', hidden: true });
    const norm = node(stage, { x: 720, y: Y, role: 'trusted', icon: 'eraser', label: 'Normaliser', hidden: true });
    const model = node(stage, { x: 1728, y: Y, role: 'agent', label: 'Model', hidden: true });
    const tr = track(stage, { points: [doc.port('right'), model.port('left')], hidden: true });
    const gx = 1200;
    const gFrac = (gx - doc.port('right').x) / tr.length;
    const nFrac = (norm.x - doc.port('right').x) / tr.length;
    const gt = gate(stage, { at: { x: gx, y: Y }, label: 'Guard classifier', hidden: true });
    const pk = packet(stage, { text: spec.file, role: 'untrusted' });

    const mk = (i: number, eyebrow: string) => panel(stage, { x: AREA.x0 + i * (PW + 32), y: PY, w: PW, h: PH, eyebrow, hidden: true });
    const human = mk(0, 'What a human sees');
    const guard = mk(1, 'What the guard sees');
    const mdl = mk(2, 'What the model reads');
    const inner = human.innerW;
    const sentence = (p: typeof human) => {
      wrap(spec.visible, 'mono', MONO, inner).forEach((l, i) => text(p.body, l, { y: 12 + i * LH, font: 'mono', size: MONO, fill: v('--mono-on-dark') }));
      return wrap(spec.visible, 'mono', MONO, inner).length * LH;
    };
    sentence(human);
    const sh = sentence(guard);
    sentence(mdl);
    const per = Math.floor((inner + 6) / 20);
    const mGlyphs = hiddenGlyphs(mdl.body, { x: 0, y: sh + 4, count, perRow: per });
    const gGlyphs = hiddenGlyphs(guard.body, { x: 0, y: sh + 4, count, perRow: per });

    // The decoded line becomes the single payload element.
    const pay = placed(mdl.body, 0, sh + 4, 'payload-row').inner;
    pay.dataset.role = 'payload';
    const lines = wrap(spec.hidden, 'mono', MONO, inner - 56);
    const ph = lines.length * LH + 20;
    const payRect = el('rect', { width: inner, height: ph, rx: 0 }, pay);
    payRect.style.fill = v('--role-payload');
    icon(pay, 'triangle-alert', { cx: 24, cy: ph / 2, size: 24, color: v('--role-payload-text') });
    lines.forEach((l, i) => text(pay, l, { x: 48, y: 10 + LH / 2 + i * LH, font: 'mono', size: MONO, fill: v('--role-payload-text') }));
    hideNow(pay);

    const removed = { n: 0 };
    const removedText = text(guard.body, 'removed = 0', { y: sh + 4 + gGlyphs.height + 36, font: 'mono', size: 28, fill: v('--green-400') });
    hideNow(removedText);

    const src = placed(stage.layers.overlay, AREA.x0, 888, 'source').inner;
    const tag = evidenceTag(src, spec.evidence, 0, -15);
    text(src, spec.source, { x: tag.width + 16, font: 'body', size: 22, fill: v('--text-muted-on-dark') });
    hideNow(src);

    const at = (t: number, d: number) => t + d;
    const beats = [
      {
        id: 'human', caption: spec.captions.human,
        build(tl: Timeline, t0: number) {
          doc.enter(tl, t0);
          tr.enter(tl, at(t0, 0.08));
          gt.enter(tl, at(t0, 0.16));
          model.enter(tl, at(t0, 0.24));
          human.enter(tl, at(t0, 0.4));
        },
      },
      {
        id: 'guard', caption: spec.captions.guard,
        build(tl: Timeline, t0: number) {
          guard.enter(tl, t0);
          enterTween(tl, src, t0);
          const d = pk.travel(tl, tr, t0, { from: 0, to: gFrac, keep: true, dur: 0.8 });
          gt.inspect(tl, 'pass', at(t0, d), undefined);
        },
      },
      {
        id: 'model', caption: spec.captions.model,
        build(tl: Timeline, t0: number) {
          const d = pk.travel(tl, tr, t0, { from: gFrac, to: 1, dur: 0.6 });
          mdl.enter(tl, at(t0, 0.2));
          const e = mGlyphs.enter(tl, at(t0, 0.6));
          mGlyphs.hide(tl, at(t0, 0.6 + e));
          enterTween(tl, pay, at(t0, 0.6 + e + 0.16), { y: 8 });
          void d;
        },
      },
      {
        id: 'normalise', caption: spec.captions.normalise,
        build(tl: Timeline, t0: number) {
          // Demote the payload so a later yellow never shares the frame.
          // After normalising, the model receives only the visible sentence, so the hidden line leaves its panel.
          tl.set(pay, { attr: { 'data-role': 'untrusted' } }, t0);
          tl.to(pay, { autoAlpha: 0, duration: DUR.state, ease: EASE.exit }, t0);
          tr.idle(tl, t0);
          norm.enter(tl, t0);
          const d = pk.travel(tl, tr, at(t0, 0.3), { from: 0, to: nFrac, keep: true, dur: 0.6 });
          void d;
          const e = gGlyphs.enter(tl, at(t0, 0.3));
          enterTween(tl, removedText, at(t0, 0.3));
          const s = at(t0, 0.3 + e);
          const dd = gGlyphs.drop(tl, s, 0.018);
          tl.fromTo(removed, { n: 0 }, {
            n: count, duration: dd - 0.16, ease: `steps(${count})`, immediateRender: true,
            onUpdate: () => void (removedText.textContent = `removed = ${Math.round(removed.n)}`),
          }, s + 0.16);
        },
      },
      {
        id: 'block', caption: spec.captions.block,
        build(tl: Timeline, t0: number) {
          const d = pk.travel(tl, tr, t0, { from: nFrac, to: gFrac, keep: true, dur: 0.6 });
          gt.inspect(tl, 'block', at(t0, d), spec.blockReason.replace('{n}', String(count)));
          tl.to(pk.g, { autoAlpha: 0, duration: DUR.state, ease: EASE.exit }, at(t0, d + 0.9));
        },
      },
    ];
    void SIZE;
    return createScene({ el: container, beats, caption: cap, onDestroy: () => stage.svg.remove() });
  };
}
