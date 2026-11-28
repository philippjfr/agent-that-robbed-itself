import type { Timeline } from '../gsap';
import type { EvidenceKind, Pt, Role, SceneHandle, SceneKeys, Surface } from '../types';
import { createStage, gridToPx, AREA, type Stage } from '../stage';
import { createScene, type Scene } from '../beats';
import { node, type NodePrim } from '../primitives/node';
import { track, route, type TrackPrim } from '../primitives/track';
import { packet, type PacketPrim } from '../primitives/packet';
import { contextWindow, type ContextWindowPrim, type CtxRow } from '../primitives/contextWindow';
import { gate, type GatePrim, type GateVerdict } from '../primitives/gate';
import { caption } from '../primitives/caption';
import { evidenceTag } from '../primitives/tag';
import { SIZE, textWidth } from '../fonts';
import { DUR } from '../timing';
import { color, surfaceText } from '../roles';

/** Grid coordinates in 48 px units. */
export type GridPt = [number, number];

export interface ActorSpec {
  role: Role;
  icon?: string;
  label?: string;
  sub?: string;
  at: GridPt;
  size?: number;
}

/** [from, to] auto-routes; `via` gives grid waypoints when the auto route would cross labels. */
export type TrackSpec = [string, string] | [string, string, { via?: GridPt[]; unused?: boolean }];

export interface Ctx {
  stage: Stage;
  actors: Record<string, NodePrim>;
  trackFor(a: string, b: string): { tr: TrackPrim; reverse: boolean };
  tracksOf(actor: string): [string, TrackPrim][];
  context(): ContextWindowPrim;
  ctxShown: boolean;
  /** Hand the single yellow to a new holder; the previous one is demoted at `t`. */
  claimYellow(tl: Timeline, t: number, demote: (tl: Timeline, t: number) => void): void;
  gates: Map<string, { prim: GatePrim; frac: number; verdict: GateVerdict; reason?: string }>;
  /** Per-mount storage for slide-specific elements built by custom actions. */
  extra: Map<string, unknown>;
  /** True once the context window has been flattened. */
  flat: boolean;
}

/** An action adds tweens at `t` and returns how long it runs; actions in a beat run in sequence. */
export type Action = (c: Ctx, tl: Timeline, t: number) => number;

export interface BeatSpec {
  caption?: string;
  /** Evidence tag drawn after the caption sentence, for beats that state a number. */
  evidence?: EvidenceKind;
  do: Action[];
}

export interface DefenceSpec {
  /** Track the control sits on. */
  gate: [string, string];
  /** Beat index whose sends on that track meet the gate. */
  at: number;
  /** 'hold' stops the packet at the gate without the red reserved for blocking an attack. */
  verdict: GateVerdict;
  reason?: string;
  label?: string;
  /** Gate position as a fraction along the track; pick one on a straight run. */
  frac?: number;
  caption?: string;
  /** Beats after `at` in this ending; the attack's later beats are dropped. */
  after?: BeatSpec[];
  /** Keep the whole attack and replay the `at` beat with the gate armed after it, so both endings sit on one slide. */
  append?: boolean;
  /** Actions for the gate beat in place of the attack beat's own, e.g. to drop what happens after the leak. */
  do?: Action[];
}

export interface FlowSpec {
  actors: Record<string, ActorSpec>;
  tracks: TrackSpec[];
  beats: BeatSpec[];
  defences?: Record<string, DefenceSpec>;
  /** Top-left of the context window in grid units; it appears on the first push. */
  context?: { at: GridPt; w?: number; eyebrow?: string };
  /** Build slide-specific elements (panels, badges) once per mount; actions read them from `c.extra`. */
  setup?: (c: Ctx) => void;
}

export interface FlowOpts {
  defence?: string;
  surface?: Surface;
  /** Key that cycles the attack ending and each defence at runtime; false disables it. */
  toggleKey?: string | false;
  /** Open on this beat's end state, shown as beat 0, so a recap skips the replay. */
  startAt?: number;
}

const key = (a: string, b: string) => `${a}->${b}`;

export function send(from: string, to: string, o: { text: string; role: Role; maxWidth?: number; dur?: number; keep?: boolean }): Action {
  return (c, tl, t) => {
    const { tr, reverse } = c.trackFor(from, to);
    const dur = o.dur;
    const p = packet(c.stage, { text: o.text, role: o.role, maxWidth: o.maxWidth });
    const g = c.gates.get(key(from, to)) ?? c.gates.get(key(to, from));
    if (o.role === 'payload') {
      c.claimYellow(tl, t, (tl2, t2) => {
        // The trail is the payload's last trace; returning it to idle hands yellow on.
        tr.idle(tl2, t2);
        if (o.keep) p.exit(tl2, t2);
      });
    }
    if (!g) return p.travel(tl, tr, t, reverse ? { from: 1, to: 0, dur, keep: o.keep } : { dur, keep: o.keep });
    const opts = reverse ? { from: 1, to: g.frac } : { from: 0, to: g.frac };
    const d = p.travel(tl, tr, t, { ...opts, keep: true });
    const sweep = g.prim.inspect(tl, g.verdict, t + d, g.reason);
    if (g.verdict !== 'pass') {
      p.exit(tl, t + d + sweep);
      tr.idle(tl, t + d + sweep);
      return d + sweep + DUR.enter;
    }
    const d2 = p.travel(tl, tr, t + d + sweep, reverse ? { from: g.frac, to: 0 } : { from: g.frac, to: 1 });
    return d + sweep + d2;
  };
}

/** A packet appears just above an actor, e.g. text the agent writes. */
export function emit(actor: string, text: string, o: { role: Role; maxWidth?: number; at?: GridPt }): Action {
  return (c, tl, t) => {
    const a = c.actors[actor];
    const p: PacketPrim = packet(c.stage, { text, role: o.role, maxWidth: o.maxWidth });
    if (o.role === 'payload') {
      c.claimYellow(tl, t, (tl2, t2) => {
        p.setRole(tl2, 'untrusted', t2);
        p.exit(tl2, t2);
      });
    }
    p.appear(tl, o.at ? gridToPx(...o.at) : { x: a.x, y: a.y - a.size / 2 - 48 }, t);
    return DUR.enter;
  };
}

export const context = {
  /** Push a row into the context window; `reveal: 'payload'` then turns it into the payload. */
  push(tag: string, text: string, o: { role?: Role; reveal?: Role } = {}): Action {
    return (c, tl, t) => {
      const cw = c.context();
      let d = 0;
      if (!c.ctxShown) {
        cw.enter(tl, t);
        c.ctxShown = true;
        d = DUR.state / 2;
      }
      const row: CtxRow = cw.push(tl, tag, text, o.role ?? 'untrusted', t + d);
      d += DUR.enter;
      if (o.reveal) {
        if (o.reveal === 'payload') c.claimYellow(tl, t + d, (tl2, t2) => cw.setRowRole(tl2, row, 'untrusted', t2));
        cw.reveal(tl, row, t + d, o.reveal);
        d += DUR.state;
      }
      return d;
    };
  },
  /** Turn an existing row (by push order) into the payload. */
  reveal(index: number): Action {
    return (c, tl, t) => {
      const cw = c.context();
      const row = cw.rows[index];
      const flat = c.flat;
      const prev = row.role;
      c.claimYellow(tl, t, (tl2, t2) => {
        if (!flat) return cw.setRowRole(tl2, row, prev, t2);
        // After flatten the row returns to the uniform stream colour, not its old role.
        cw.setRowRole(tl2, row, prev, t2);
        tl2.to(row.textG.querySelectorAll('text'), { fill: color(surfaceText(c.stage.surface).mono), duration: DUR.state }, t2);
      });
      cw.reveal(tl, row, t);
      return DUR.state;
    };
  },
  flatten(): Action {
    return (c, tl, t) => {
      c.context().flatten(tl, t);
      c.flat = true;
      return DUR.enter;
    };
  },
};

/** Run actions with a fixed start offset each, instead of one after another. */
export function stagger(gap: number, ...acts: Action[]): Action {
  return (c, tl, t) => acts.reduce((end, a, i) => Math.max(end, i * gap + a(c, tl, t + i * gap)), 0);
}

/** Light a track in a role without sending a packet, e.g. to show a leg is active. */
export function light(a: string, b: string, role: Role): Action {
  return (c, tl, t) => {
    const { tr, reverse } = c.trackFor(a, b);
    tr.light(tl, role, t, { reverse, dur: DUR.enter });
    return DUR.enter;
  };
}

/**
 * Scramble an SVG text from one string to another through a fixed character sequence, so
 * every frame is the same on each render (GSAP's ScrambleText uses Math.random).
 */
export function scrambleText(tl: Timeline, el: SVGTextElement, from: string, to: string, at: number, dur = 0.8): void {
  const CH = '0123456789abcdef';
  const proxy = { p: 0 };
  tl.fromTo(proxy, { p: 0 }, {
    p: 1, duration: dur, ease: 'none', immediateRender: false,
    onUpdate() {
      const p = proxy.p;
      const n = Math.max(from.length, to.length);
      const frame = Math.floor(p * 24);
      let out = '';
      for (let i = 0; i < n; i++) {
        const settle = (i + 1) / (n + 1);
        const target = to[i] ?? '';
        if (p >= 1 || p > settle + 0.25 || target === ' ' || target === '·') out += target;
        else if (p < settle - 0.25) out += from[i] ?? '';
        else out += CH[(i * 7 + frame * 5) % CH.length];
      }
      el.textContent = p >= 1 ? to : p <= 0 ? from : out;
    },
  }, at);
}

export function setRole(actor: string, role: Role, o: { icon?: string } = {}): Action {
  return (c, tl, t) => {
    const n = c.actors[actor];
    if (role === 'payload') {
      const prev = n.role;
      c.claimYellow(tl, t, (tl2, t2) => n.setRole(tl2, prev, t2));
    }
    n.setRole(tl, role, t, o);
    return DUR.state;
  };
}

/** Crossfade an actor's label and sub line, e.g. to map the same diagram onto another case. */
export function relabel(actor: string, label?: string, sub?: string): Action {
  return (c, tl, t) => {
    const texts = [...c.actors[actor].g.querySelectorAll<SVGTextElement>(':scope > g > text')];
    [label, sub].forEach((next, i) => {
      const old = texts[i];
      if (next === undefined || !old) return;
      const neu = old.cloneNode(false) as SVGTextElement;
      neu.textContent = next;
      neu.style.opacity = '0';
      old.after(neu);
      tl.to(old, { opacity: 0, duration: DUR.state / 2 }, t);
      tl.to(neu, { opacity: 1, duration: DUR.state / 2 }, t + DUR.state / 2);
    });
    return DUR.state;
  };
}

/** Fade an actor (and the context window) out when the diagram moves on to another case. */
export function fade(actor: string): Action {
  return (c, tl, t) => {
    c.actors[actor].exit(tl, t);
    if (c.ctxShown) tl.to(c.context().panel.g, { autoAlpha: 0, duration: DUR.state }, t);
    for (const [, tr] of c.tracksOf(actor)) tl.to(tr.path.parentNode as Element, { autoAlpha: 0, duration: DUR.state }, t);
    return 0;
  };
}

/** Return a track to idle (e.g. a removed leg). */
export function idle(a: string, b: string): Action {
  return (c, tl, t) => {
    c.trackFor(a, b).tr.idle(tl, t);
    return DUR.state;
  };
}

function sidePort(n: NodePrim, toward: Pt): Pt {
  if (toward.y === n.y) return n.port(toward.x > n.x ? 'right' : 'left');
  if (toward.x === n.x) return n.port(toward.y > n.y ? 'bottom' : 'top');
  return n.port(toward.x > n.x ? 'right' : 'left');
}

function points(a: NodePrim, b: NodePrim, via?: GridPt[]): Pt[] {
  if (via?.length) {
    const vp = via.map(([c, r]) => gridToPx(c, r));
    return [sidePort(a, vp[0]), ...vp, sidePort(b, vp[vp.length - 1])];
  }
  if (a.y === b.y || a.x === b.x) return [sidePort(a, b), sidePort(b, a)];
  // Leave sideways and enter from above or below, so tracks never run through the labels under a node.
  const start = a.port(b.x > a.x ? 'right' : 'left');
  const end = b.port(a.y < b.y ? 'top' : 'bottom');
  return route(start, end, 'h');
}

function build(container: HTMLElement, spec: FlowSpec, opts: FlowOpts): Scene {
  const surface = opts.surface ?? 'dark';
  const stage = createStage(container, surface);
  const actors: Record<string, NodePrim> = {};
  for (const [id, a] of Object.entries(spec.actors)) {
    const p = gridToPx(...a.at);
    actors[id] = node(stage, { x: p.x, y: p.y, role: a.role, icon: a.icon, label: a.label, sub: a.sub, size: a.size });
  }
  const tracks = new Map<string, TrackPrim>();
  for (const t of spec.tracks) {
    const [a, b, o] = t;
    tracks.set(key(a, b), track(stage, { points: points(actors[a], actors[b], o?.via), unused: o?.unused }));
  }
  let cw: ContextWindowPrim | null = null;
  const defence = opts.defence ? spec.defences?.[opts.defence] : undefined;
  if (opts.defence && !defence) console.warn(`[flow] unknown defence ${opts.defence}`);

  let holder: ((tl: Timeline, t: number) => void) | null = null;
  const c: Ctx = {
    stage,
    actors,
    ctxShown: false,
    gates: new Map(),
    extra: new Map(),
    flat: false,
    trackFor(a, b) {
      const f = tracks.get(key(a, b));
      if (f) return { tr: f, reverse: false };
      const r = tracks.get(key(b, a));
      if (r) return { tr: r, reverse: true };
      throw new Error(`[flow] no track between ${a} and ${b}`);
    },
    tracksOf: (a) => [...tracks].filter(([k]) => k.split('->').includes(a)),
    context() {
      if (!cw) {
        const at = gridToPx(...(spec.context?.at ?? [25, 7]));
        cw = contextWindow(stage, { x: at.x, y: at.y, w: spec.context?.w, eyebrow: spec.context?.eyebrow, hidden: true });
      }
      return cw;
    },
    claimYellow(tl, t, demote) {
      holder?.(tl, t);
      holder = demote;
    },
  };

  spec.setup?.(c);
  let beats = spec.beats;
  if (defence) {
    const { tr } = c.trackFor(...defence.gate);
    const frac = defence.frac ?? 0.5;
    const p = tr.at(frac);
    const before = tr.at(frac - 0.01);
    const prim = gate(stage, { at: p, orient: Math.abs(before.y - p.y) < 0.5 ? 'v' : 'h', label: defence.label ?? 'Egress allowlist', hidden: true });
    const gateBeat = beats[defence.at];
    const enter: Action = (_c, tl, t) => {
      prim.enter(tl, t);
      return 0;
    };
    // Register the gate only for the defence beat, so earlier sends on the track pass freely.
    const arm: Action = (cc) => {
      cc.gates.set(key(...defence.gate), { prim, frac, verdict: defence.verdict, reason: defence.reason });
      return 0;
    };
    beats = defence.append ? [
      ...beats,
      { caption: defence.caption ?? gateBeat.caption, do: [arm, enter, ...(defence.do ?? gateBeat.do)] },
      ...(defence.after ?? []),
    ] : [
      ...beats.slice(0, defence.at),
      { caption: defence.caption ?? gateBeat.caption, do: [arm, enter, ...(defence.do ?? gateBeat.do)] },
      ...(defence.after ?? []),
    ];
  }

  const cap = caption(stage);
  const capY = (AREA.captionY0 + AREA.captionY1) / 2;
  let scoped: { exit(tl: Timeline, t: number): void }[] = [];
  return createScene({
    el: stage.svg,
    caption: cap,
    onDestroy: () => stage.svg.remove(),
    beats: beats.map((b, i) => ({
      id: `flow-${i}`,
      caption: b.caption,
      build(tl, t0) {
        scoped.forEach((s) => s.exit(tl, t0));
        scoped = [];
        let t = t0;
        for (const act of b.do) t += act(c, tl, t);
        if (b.evidence && b.caption) {
          const step = String(i + 1);
          const x = AREA.x0 + textWidth(step, 'heading', SIZE.captionStep) + 24 + textWidth(b.caption, 'body', SIZE.caption) + 24;
          const tag = evidenceTag(stage.layers.caption, b.evidence, x, 0, { hidden: true });
          tag.g.setAttribute('transform', `translate(${x} ${capY - tag.height / 2})`);
          tag.enter(tl, t0 + DUR.state);
          scoped.push({ exit: (tl2, t2) => void tl2.to(tag.anim, { autoAlpha: 0, duration: DUR.state / 2 }, t2) });
        }
      },
    })),
  });
}

/**
 * Declarative flow scene. Returns a mount function for a SlideDef. With `defences`, the
 * toggle key (default 'd', routed by the shell via SceneHandle.keys) cycles the attack ending
 * and each defence ending.
 */
export const endingsOf = (spec: FlowSpec): string[] => Object.keys(spec.defences ?? {});

export function flow(spec: FlowSpec, opts: FlowOpts = {}): (container: HTMLElement) => SceneHandle {
  const endings = [undefined, ...Object.keys(spec.defences ?? {})];
  return (container) => {
    let idx = Math.max(0, endings.indexOf(opts.defence));
    let scene = build(container, spec, { ...opts, defence: endings[idx] });
    let beat = 0;
    const toggle = opts.toggleKey ?? 'd';
    const off = opts.startAt ?? 0;
    const cycle = () => {
      idx = (idx + 1) % endings.length;
      scene.destroy();
      scene = build(container, spec, { ...opts, defence: endings[idx] });
      beat = Math.max(off, Math.min(beat, scene.beatCount - 1));
      scene.goTo(beat, { instant: true });
    };
    const handle: SceneHandle & SceneKeys & { ending(): string | undefined; beatTimes(): number[] } = {
      keys: toggle && endings.length > 1 ? { [toggle]: cycle } : undefined,
      variant: () => endings[idx],
      get el() {
        return scene.el;
      },
      get beatCount() {
        return scene.beatCount - off;
      },
      goTo(n, o) {
        beat = Math.max(0, Math.min(scene.beatCount - 1, n + off));
        scene.goTo(beat, beat === off ? { ...o, instant: true } : o);
      },
      finalState() {
        beat = scene.beatCount - 1;
        scene.finalState();
      },
      seek: (t) => scene.seek(t),
      duration: () => scene.duration(),
      beatTimes: () => scene.beatTimes().slice(off),
      ending: () => endings[idx],
      destroy() {
        scene.destroy();
      },
    };
    return handle;
  };
}
