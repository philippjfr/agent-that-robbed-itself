import type { SlideDef } from '../motion/types';
import { DEMOS_URL } from './config';

const params = new URLSearchParams(location.search);
// Presenter previews (?embed), print and instant renders must not open their own app session.
// Shared copies of the deck have no demo server, so they show a placeholder instead of probing.
const STATIC_BUILD = import.meta.env.VITE_STATIC_DEMOS === '1';
const staticOnly = ['embed', 'presenter', 'print', 'instant'].some((p) => params.has(p));

/*
  One iframe per section, created on first visit and kept for the whole talk. Moving an iframe in
  the DOM reloads it, so it lives on the stage itself (which outlives slides) and is only hidden
  when its slide unmounts; the page keeps its last run and its websocket.
*/
const frames = new Map<string, HTMLElement>();

function frameFor(stage: HTMLElement, slug: string): HTMLElement {
  let wrap = frames.get(slug);
  if (wrap) return wrap;
  wrap = document.createElement('div');
  wrap.className = 'live-demo';
  wrap.dataset.section = slug;
  const msg = document.createElement('p');
  msg.className = 'live-demo__msg';
  msg.textContent = 'Connecting to the demo app...';
  wrap.append(msg);
  stage.append(wrap);
  frames.set(slug, wrap);

  if (STATIC_BUILD || params.has('nodemos')) {
    msg.textContent = `Live demo: the ${slug} page of demos/apps/demos.py runs here in the talk.`;
    return wrap;
  }
  const url = `${DEMOS_URL}?section=${encodeURIComponent(slug)}`;
  const fail = () => {
    msg.textContent = `The demo app is not reachable at ${DEMOS_URL}. Start the app: cd demos && pixi run demos`;
    // Retry so starting the app mid-talk recovers without reloading the deck.
    setTimeout(probe, 3000);
  };
  const probe = () => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 3000);
    fetch(url, { mode: 'no-cors', signal: ctl.signal })
      .then(() => {
        clearTimeout(timer);
        const iframe = document.createElement('iframe');
        iframe.title = `Demo app: ${slug}`;
        iframe.src = url;
        wrap!.append(iframe);
        msg.remove();
      })
      .catch(() => {
        clearTimeout(timer);
        fail();
      });
  };
  probe();
  return wrap;
}

/** Full-bleed live page of the demo app. The clicker only moves slides; Run is a mouse click. */
export function liveDemo(o: { id: string; title: string; slug: string; notes: string }): SlideDef {
  return {
    id: o.id,
    title: o.title,
    surface: 'dark',
    archetype: 'live',
    chrome: false,
    notes: o.notes,
    mount(container) {
      const el = document.createElement('div');
      el.className = 'live-demo-slide';
      container.append(el);
      let wrap: HTMLElement | null = null;
      if (staticOnly) {
        const p = document.createElement('p');
        p.className = 'live-demo__msg';
        p.textContent = `Live demo: ${o.title}. The audience window shows ${DEMOS_URL}?section=${o.slug}.`;
        el.append(p);
      } else {
        const stage = container.closest<HTMLElement>('.stage');
        if (stage) {
          wrap = frameFor(stage, o.slug);
          wrap.classList.add('live-demo--shown');
        }
      }
      return {
        el,
        beatCount: 1,
        goTo() {},
        finalState() {},
        destroy() {
          el.remove();
          if (!wrap) return;
          wrap.classList.remove('live-demo--shown');
          // A hidden iframe keeping focus would swallow the clicker on the next slide.
          if (wrap.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
          window.focus();
        },
      };
    },
  };
}
