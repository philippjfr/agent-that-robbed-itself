import QRCode from 'qrcode';
import type { SlideDef } from '../motion/types';
import { closer } from '../deck/motifs';
import { entranceScene, inlineMotif } from '../motion/scenes/cover';
import closerSvg from '../../public/motifs/closer.svg?raw';
import './cover.css';

// TODO: replace with the demo repository and source list URL before the talk.
export const QR_URL = 'https://github.com/TODO/who-attacks-the-agent';

const base = import.meta.env.BASE_URL;
const px = (r: { x: number; y: number; w: number }) => ({ left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px` });

const slide: SlideDef = {
  id: '24-questions',
  title: 'Questions',
  surface: 'gradient',
  archetype: 'closing',
  notes: 'If nobody asks a question, start with the one you hear most often: whether guardrails are worth it given the bypass results, and why the answer is yes, as one layer among several.',
  chrome: false,
  mount(container) {
    const { headline, logo, url } = closer.slots;
    container.style.background = closer.background;
    const pieces = inlineMotif(container, closerSvg);
    const h = document.createElement('h1');
    h.className = 'closer-headline';
    h.textContent = 'Thank you.';
    Object.assign(h.style, px(headline), { height: `${headline.h}px`, lineHeight: `${headline.h}px` });
    const q = document.createElement('div');
    q.className = 'closer-contact';
    q.innerHTML = '<p style="margin:0;font-family:var(--font-heading);font-size:60px;font-weight:500">Questions?</p>';
    Object.assign(q.style, px({ x: headline.x, y: 540, w: headline.w }));
    const logoEl = document.createElement('img');
    logoEl.alt = 'Anaconda';
    logoEl.src = `${base}brand/anaconda-logo-on-dark.svg`;
    Object.assign(logoEl.style, { position: 'absolute', left: `${logo.x}px`, top: `${logo.y}px`, height: `${logo.h}px` });
    const contact = document.createElement('div');
    contact.className = 'closer-contact';
    contact.innerHTML = '<p class="closer-url" style="margin:0">www.anaconda.com</p><p style="margin:8px 0 0">prudiger@anaconda.com</p>';
    Object.assign(contact.style, px({ ...url, y: url.y + 10 }));
    const qr = document.createElement('div');
    qr.className = 'closer-qr';
    Object.assign(qr.style, { left: '1580px', top: '620px', width: '240px', height: '240px' });
    const img = document.createElement('img');
    img.alt = 'QR code to the demo repository and sources';
    qr.append(img);
    void QRCode.toDataURL(QR_URL, { margin: 0, width: 480, color: { dark: '#171236', light: '#ffffff' } }).then((d) => { img.src = d; });
    const label = document.createElement('div');
    label.className = 'closer-qr-label';
    label.textContent = 'Demos and sources';
    Object.assign(label.style, px({ x: 1540, y: 904, w: 352 }));
    container.append(h, q, logoEl, contact, qr, label);
    return entranceScene(container, pieces, [h, q, logoEl, contact, qr, label]);
  },
};

export default slide;
