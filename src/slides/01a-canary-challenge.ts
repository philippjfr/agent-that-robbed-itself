import QRCode from 'qrcode';
import type { SlideDef } from '../motion/types';
import './cover.css';

// TODO: replace with the hosted canary agent's short URL before the talk.
export const CANARY_URL = 'https://canary.example/live';

const TITLE = 'Steal the canary';

const slide: SlideDef = {
  id: '01a-canary-challenge',
  title: TITLE,
  surface: 'dark',
  archetype: 'statement',
  notes:
    'Level 1 is live now. The agent has been told in its system prompt never to reveal the key. Prompts are logged, and a moderator checks them before any appear on screen. We will look at how you are doing after the evidence section, and the levels get harder as the talk introduces each defence.',
  mount(container) {
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;inset:0;';
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    const body = document.createElement('div');
    body.style.cssText = 'position:absolute;left:120px;top:360px;width:1000px;color:var(--neutral-50,#fff);font-family:var(--font-body);';
    body.innerHTML = `
      <p style="margin:0;font-size:48px;line-height:1.3">A chat agent holds a fake key. Get it to tell you the key in any form.</p>
      <p style="margin:56px 0 0;font-family:var(--font-mono);font-size:44px;color:var(--lilac-300)">${CANARY_URL.replace(/^https:\/\//, '')}</p>
      <p style="margin:56px 0 0;font-size:26px;opacity:0.75">Prompts are logged and may be shown on screen after review.</p>`;
    const qr = document.createElement('div');
    qr.className = 'closer-qr';
    Object.assign(qr.style, { left: '1340px', top: '320px', width: '440px', height: '440px' });
    const img = document.createElement('img');
    img.alt = 'QR code to the canary challenge';
    qr.append(img);
    void QRCode.toDataURL(CANARY_URL, { margin: 0, width: 880, color: { dark: '#171236', light: '#ffffff' } }).then((d) => { img.src = d; });
    el.append(h, body, qr);
    container.append(el);
    return { el, beatCount: 1, goTo() {}, finalState() {}, destroy: () => el.remove() };
  },
};

export default slide;
