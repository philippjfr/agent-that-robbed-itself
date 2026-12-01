import type { SlideDef } from '../motion/types';
import { CHANNEL, TALK_MINUTES } from './config';
import cueSheet from '../../docs/content/speaker-script.md?raw';

export type DeckCommand = 'next' | 'prev' | 'nextSlide' | 'prevSlide' | 'first' | 'last';
export type DeckMessage =
  | { type: 'state'; slide: number; beat: number; beatCount: number; variant?: string; keys?: string[] }
  | { type: 'key'; key: string }
  | { type: 'command'; cmd: DeckCommand }
  | { type: 'hello' };

function frame(label: string): { wrap: HTMLElement; iframe: HTMLIFrameElement } {
  const wrap = document.createElement('div');
  const l = document.createElement('p');
  l.className = 'pv-label';
  l.textContent = label;
  const box = document.createElement('div');
  box.className = 'pv-frame';
  const iframe = document.createElement('iframe');
  iframe.src = `${location.pathname}?embed#/1/0`;
  box.append(iframe);
  wrap.append(l, box);
  new ResizeObserver(() => {
    iframe.style.transform = `scale(${box.clientWidth / 1920})`;
  }).observe(box);
  return { wrap, iframe };
}

// Short cues keyed by deck slide number; the full notes stay one click away for rehearsal.
const cues = new Map<number, string[]>();
for (const block of cueSheet.split(/^## /m).slice(1)) {
  const n = Number(block.match(/^(\d+)\./)?.[1]);
  if (n) cues.set(n, block.split('\n').slice(1).filter((l) => l.trim()));
}

const fmt = (ms: number) => {
  const neg = ms < 0;
  const s = Math.floor(Math.abs(ms) / 1000);
  return `${neg ? '-' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function startPresenter(slides: SlideDef[]): void {
  document.body.classList.add('presenter');
  document.title = 'Presenter: The Agent That Robbed Itself';
  const host = document.getElementById('deck')!;
  host.style.position = 'static';
  const root = document.createElement('div');
  root.className = 'pv';
  const current = frame('Current');
  const side = document.createElement('div');
  side.className = 'pv-side';
  const nextF = frame('Next');
  const stats = document.createElement('div');
  stats.className = 'pv-stats';
  const beatEl = document.createElement('span');
  const elapsedEl = document.createElement('span');
  const remainEl = document.createElement('span');
  const reset = document.createElement('button');
  reset.textContent = 'Reset timer';
  const variantEl = document.createElement('span');
  let lastQuery = '?embed';
  let slideKeys: string[] = [];
  stats.append(beatEl, variantEl, elapsedEl, remainEl, reset);
  side.append(nextF.wrap, stats);
  const notes = document.createElement('div');
  notes.className = 'pv-notes';
  root.append(current.wrap, side, notes);
  host.append(root);

  const channel = new BroadcastChannel(CHANNEL);
  const send = (cmd: DeckCommand) => channel.postMessage({ type: 'command', cmd } satisfies DeckMessage);

  let t0 = Date.now();
  reset.onclick = () => (t0 = Date.now());
  setInterval(() => {
    const el = Date.now() - t0;
    const rem = TALK_MINUTES * 60_000 - el;
    elapsedEl.textContent = `elapsed ${fmt(el)}`;
    remainEl.textContent = `left ${fmt(rem)}`;
    remainEl.className = rem < 0 ? 'over' : '';
  }, 250);

  function show(m: Extract<DeckMessage, { type: 'state' }>): void {
    const q = m.variant ? `?embed&defence=${encodeURIComponent(m.variant)}` : '?embed';
    if (q !== lastQuery) {
      lastQuery = q;
      current.iframe.src = `${location.pathname}${q}#/${m.slide + 1}/${m.beat}`;
    } else current.iframe.contentWindow?.location.replace(`${location.pathname}${q}#/${m.slide + 1}/${m.beat}`);
    slideKeys = m.keys ?? [];
    const last = m.beat >= m.beatCount - 1;
    const ns = last ? m.slide + 1 : m.slide;
    const nb = last ? 0 : m.beat + 1;
    if (ns < slides.length) nextF.iframe.contentWindow?.location.replace(`${location.pathname}?embed#/${ns + 1}/${nb}`);
    beatEl.textContent = `slide ${m.slide + 1}/${slides.length} · beat ${m.beat + 1}/${m.beatCount}`;
    variantEl.textContent = m.variant ? `ending: ${m.variant}` : '';
    const def = slides[m.slide];
    notes.innerHTML = '';
    const h = document.createElement('h2');
    h.textContent = def.title;
    const lines = cues.get(m.slide + 1);
    if (lines) {
      const ul = document.createElement('ul');
      ul.className = 'pv-cues';
      for (const l of lines) {
        const li = document.createElement('li');
        li.textContent = l.replace(/^(- |\d+\. )/, '');
        if (/^\d+\. /.test(l)) li.dataset.click = l.match(/^\d+/)![0];
        if (li.dataset.click && Number(li.dataset.click) === m.beat + 1) li.className = 'now';
        ul.append(li);
      }
      const full = document.createElement('details');
      const sum = document.createElement('summary');
      sum.textContent = 'Full notes';
      const p = document.createElement('p');
      p.textContent = def.notes;
      full.append(sum, p);
      notes.append(h, ul, full);
    } else {
      const p = document.createElement('p');
      p.textContent = def.notes;
      notes.append(h, p);
    }
  }

  channel.onmessage = (e: MessageEvent<DeckMessage>) => {
    if (e.data.type === 'state') show(e.data);
  };
  channel.postMessage({ type: 'hello' } satisfies DeckMessage);

  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') send(e.shiftKey ? 'nextSlide' : 'next');
    else if (k === 'ArrowLeft' || k === 'PageUp') send(e.shiftKey ? 'prevSlide' : 'prev');
    else if (k === 'Home') send('first');
    else if (k === 'End') send('last');
    else if (!e.metaKey && !e.ctrlKey && !e.altKey && slideKeys.includes(k.toLowerCase())) {
      channel.postMessage({ type: 'key', key: k.toLowerCase() } satisfies DeckMessage);
    } else return;
    e.preventDefault();
  });
}
