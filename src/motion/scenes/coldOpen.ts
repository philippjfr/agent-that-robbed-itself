import {
  AREA, DUR, EASE, badge, caption, createScene, createStage, el, evidenceTag, node, packet, panel,
  text, textWidth, track, v, type Scene, type Timeline,
} from '..';

const params = new URLSearchParams(location.search);
const noAutoplay =
  params.has('instant') || params.has('print') || params.has('embed') ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Commit times from JFrog's repo history (UTC, 24 November 2026), in seconds since midnight.
const hms = (h: number, m: number, s: number) => h * 3600 + m * 60 + s;
const T = { account: hms(2, 43, 52), repo: hms(3, 5, 35), upload: hms(3, 7, 6), loot: hms(3, 7, 20) };
const fmt = (sec: number) => {
  const s = Math.round(sec);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
};

const LOOT = 'loot-28ed718137b2-229339.json';

export function coldOpenScene(container: HTMLElement): Scene {
  container.style.background = v('--bg-dark');
  const stage = createStage(container, 'dark');
  const ov = stage.layers.overlay;
  const cx = 960;

  text(ov, '24 November 2026, UTC', { x: cx, y: 76, font: 'heading', size: 22, weight: 500, fill: v('--eyebrow-on-dark'), caps: true, tracking: 0.15, anchor: 'middle' });
  const clock = text(ov, fmt(0), { x: cx, y: 168, font: 'mono', size: 128, fill: v('--text-on-dark'), anchor: 'middle' });
  const clockState = { t: 0 };
  const tick = (tl: Timeline, from: number, to: number, at: number, dur = 1.2) => {
    tl.fromTo(clockState, { t: from }, {
      t: to, duration: dur, ease: EASE.state, immediateRender: false,
      onUpdate: () => { clock.textContent = fmt(clockState.t); },
    }, at);
  };


  const Y = 432;
  const account = node(stage, { x: 240, y: Y, role: 'untrusted', icon: 'user-plus', label: 'New account', sub: 'Hugging Face', hidden: true });
  const repo = node(stage, { x: 816, y: Y, role: 'untrusted', icon: 'package', label: 'llama-3.2-1b-tuned', sub: 'public model repo', hidden: true });
  const agent = node(stage, { x: 1488, y: Y, role: 'agent', icon: 'bot', label: 'Uploader', sub: 'container 28ed718137b2', hidden: true });
  const key = node(stage, { x: agent.x + 64, y: agent.y - 64, size: 64, role: 'trusted', icon: 'key-round', hidden: true });

  const toRepo = track(stage, { points: [account.port('right'), repo.port('left')], hidden: true });
  const up = track(stage, { points: [{ x: agent.x - 72, y: Y - 24 }, { x: repo.x + 72, y: Y - 24 }], hidden: true });
  const down = track(stage, { points: [{ x: repo.x + 72, y: Y + 24 }, { x: agent.x - 72, y: Y + 24 }], hidden: true });

  // Weight size against a real 1B checkpoint.
  const bw = textWidth('weights 2.5 KB', 'body', 22) + 40;
  const cmp = 'real 1B model: over 2 GB';
  const cw = textWidth(cmp, 'body', 22) + 40;
  const x0 = repo.x - (bw + 24 + cw) / 2;
  const weights = badge(ov, 'dark', { x: x0 + bw / 2, y: 616, text: 'weights 2.5 KB', role: 'untrusted', hidden: true });
  const cmpG = el('g', {}, ov);
  const cmpRect = el('rect', { x: x0 + bw + 24, y: 596, width: cw, height: 40, rx: 20, fill: 'none', 'stroke-width': 2, 'stroke-dasharray': '8 8' }, cmpG);
  cmpRect.style.stroke = v('--track-unused');
  text(cmpG, cmp, { x: x0 + bw + 24 + cw / 2, y: 616, font: 'body', size: 22, weight: 600, fill: v('--neutral-400'), anchor: 'middle' });
  cmpG.style.opacity = '0';
  cmpG.style.visibility = 'hidden';

  const files = packet(stage, { text: 'model files', role: 'untrusted' });
  const lootFile = packet(stage, { text: LOOT, role: 'untrusted', maxWidth: 720 });
  const payload = packet(stage, { text: 'payload', role: 'payload' });
  const stolen = packet(stage, { text: 'OPENAI_API_KEY', role: 'payload' });

  // Anchored under the repo: it is the public file the loot packet lands in.
  const loot = panel(stage, { x: repo.x - 379, y: 660, w: 758, h: 236, eyebrow: `${LOOT.slice(0, 9)}….json in the public repo`, layer: 'overlay', hidden: true });
  const rows = [
    'OPENAI_API_KEY=CANARY-7F3A-DEMO-KEY',
    'DATABASE_URL=postgres://demo@db.example/app',
    'PID 1   /app/start.sh',
    'PID 9   ./agent --listen :8787',
  ];
  rows.forEach((r, i) => text(loot.body, r, { y: 14 + i * 40, font: 'mono', size: 24, fill: v('--mono-on-dark') }));

  const src = el('g', {}, ov);
  const srcText = 'Source: JFrog, 24 November 2026.';
  text(src, srcText, { x: AREA.x0, y: 1044, font: 'body', size: 21, weight: 700, fill: v('--text-muted-on-dark') });
  const tagX = AREA.x0 + textWidth(srcText, 'body', 21) + 16;
  const tag = evidenceTag(src, 'VENDOR-REPORTED', tagX, 1028);
  // The hedges sit in the source line so the clock stays the only large element.
  const hedgeText = 'JFrog assesses this with high confidence. Hugging Face disabled all 13 repositories the same day.';
  const hedge = text(ov, hedgeText, { x: tagX + tag.width + 24, y: 1044, font: 'body', size: 21, fill: v('--text-muted-on-dark') });
  hedge.style.opacity = '0';

  const cap = caption(stage);
  const scene = createScene({
    el: stage.svg,
    caption: cap,
    onDestroy: () => stage.svg.remove(),
    beats: [
      {
        caption: 'At 02:43 UTC on 24 November, someone creates a new Hugging Face account.',
        build(tl, t) {
          tick(tl, T.account - 1800, T.account, t);
          account.enter(tl, t + 0.4);
        },
      },
      {
        caption: 'Its first repository promises a 1B model, but each weight file is about 2.5 KB.',
        build(tl, t) {
          tick(tl, T.account, T.repo, t);
          toRepo.enter(tl, t + 0.2);
          repo.enter(tl, t + 0.5);
          weights.enter(tl, t + 1.1);
          tl.fromTo(cmpG, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: DUR.enter, ease: EASE.enter, immediateRender: false }, t + 1.3);
        },
      },
      {
        caption: 'The model files go up, and 14 seconds later a loot file appears in the repo.',
        build(tl, t) {
          tick(tl, T.repo, T.upload, t, 0.8);
          agent.enter(tl, t);
          up.enter(tl, t + 0.2);
          down.enter(tl, t + 0.2);
          const d = files.travel(tl, up, t + 0.5);
          tick(tl, T.upload, T.loot, t + 0.5 + d, 0.6);
          lootFile.appear(tl, { x: repo.x, y: 696 }, t + 0.5 + d + 0.4);
        },
      },
      {
        caption: 'The loot file holds API keys, database credentials and a process list, in public.',
        build(tl, t) {
          lootFile.exit(tl, t);
          loot.enter(tl, t);
        },
      },
      {
        caption: 'The secrets were the uploader\'s own: an AI agent ran its own model on itself.',
        build(tl, t) {
          key.enter(tl, t);
          tl.to(hedge, { opacity: 1, duration: DUR.enter, ease: EASE.enter }, t);
          const d1 = payload.travel(tl, down, t + 0.4, { light: false });
          stolen.travel(tl, up, t + 0.4 + d1 + 0.1, { light: false, keep: true, to: 0.7, dur: 0.8 });
        },
      },
    ],
  });

  // Same autoplay contract as the cover: the shell's first instant entry plays beat 0.
  let first = true;
  const goTo = scene.goTo;
  scene.goTo = (n, opts) => {
    if (first && n === 0 && opts?.instant && !noAutoplay) {
      first = false;
      scene.seek(0);
      goTo(0);
      return;
    }
    first = false;
    goTo(n, opts);
  };
  const finalState = scene.finalState;
  scene.finalState = () => { if (!first || noAutoplay) finalState(); };
  return scene;
}
