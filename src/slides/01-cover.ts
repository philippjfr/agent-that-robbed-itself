import type { SlideDef } from '../motion/types';
import { cover } from '../deck/motifs';
import { entranceScene, inlineMotif } from '../motion/scenes/cover';
import coverSvg from '../../public/motifs/cover.svg?raw';
import './cover.css';

const base = import.meta.env.BASE_URL;

const slide: SlideDef = {
  id: '01-cover',
  title: 'The Agent That Robbed Itself: What it teaches us about securing the agents we build',
  surface: 'gradient',
  archetype: 'cover',
  notes: 'Say your name, then: "That story is where the title comes from. In it, the agent attacked itself. It had secrets in its environment, it ran code it pulled from the internet, and it could write to a public site. Those three things are what this talk is about." Then go to slide 1a.',
  chrome: false,
  mount(container) {
    const { title, subtitle, logo } = cover.slots;
    container.style.background = cover.background;
    const pieces = inlineMotif(container, coverSvg);
    const logoEl = document.createElement('img');
    logoEl.className = 'cover-logo';
    logoEl.alt = 'Anaconda';
    logoEl.src = `${base}brand/anaconda-logo-on-dark.svg`;
    Object.assign(logoEl.style, { left: `${logo.x}px`, top: `${logo.y}px`, height: `${logo.h}px` });
    const h1 = document.createElement('h1');
    h1.className = 'cover-title';
    h1.innerHTML = 'The Agent That Robbed Itself<span>What it teaches us about securing the agents we build</span>';
    Object.assign(h1.style, { left: `${title.x}px`, top: `${title.y}px`, width: `${title.w}px`, height: `${title.h}px` });
    const sub = document.createElement('div');
    sub.className = 'cover-subtitle';
    sub.innerHTML = '<p class="cover-name">Philipp Rudiger</p><p>Principal Software Engineer, Anaconda</p><p class="cover-event">PwC Engineering Hackathon · 2 December 2026</p>';
    Object.assign(sub.style, { left: `${subtitle.x}px`, top: `${subtitle.y}px`, width: `${subtitle.w}px` });
    container.append(logoEl, h1, sub);
    return entranceScene(container, pieces, [h1, sub]);
  },
};

export default slide;
