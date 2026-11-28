import type { EvidenceKind, Role, Surface } from './types';

/** CSS variable reference for static attributes and style strings. */
export const v = (name: string): string => `var(${name})`;

const cache = new Map<string, string>();
/**
 * Resolved token value. GSAP cannot interpolate `var()` strings, so anything that tweens a
 * colour uses this. Values come from tokens.css at runtime; nothing is hardcoded here.
 */
export function color(name: string): string {
  let c = cache.get(name);
  if (!c) {
    c = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    if (!c) console.warn(`token ${name} is not defined`);
    cache.set(name, c);
  }
  return c;
}

export interface RoleStyle {
  fill: string; // token name
  text: string; // token name for text and icons drawn on the fill
  radius: number; // node corner radius (packets use radius === 0 ? 0 : 24)
  icon: string | null;
}

const DARK: Record<Role, RoleStyle> = {
  trusted: { fill: '--role-trusted', text: '--lilac-900', radius: 40, icon: 'user' },
  agent: { fill: '--role-agent', text: '--role-agent-icon', radius: 40, icon: 'bot' },
  untrusted: { fill: '--role-untrusted', text: '--white', radius: 40, icon: 'globe' },
  payload: { fill: '--role-payload', text: '--role-payload-text', radius: 0, icon: 'triangle-alert' },
  blocked: { fill: '--role-blocked', text: '--role-blocked-text', radius: 40, icon: 'shield-x' },
  idle: { fill: '--role-idle', text: '--white', radius: 40, icon: null },
};

// Never white text inside Green 500 (DESIGN.md section 2, charts).
const LIGHT: Record<Role, RoleStyle> = {
  trusted: { fill: '--role-trusted-light', text: '--neutral-950', radius: 40, icon: 'user' },
  agent: { fill: '--role-agent-light', text: '--white', radius: 40, icon: 'bot' },
  untrusted: { fill: '--role-untrusted-light', text: '--neutral-950', radius: 40, icon: 'globe' },
  payload: { fill: '--role-payload', text: '--role-payload-text', radius: 0, icon: 'triangle-alert' },
  blocked: { fill: '--role-blocked', text: '--role-blocked-text', radius: 40, icon: 'shield-x' },
  idle: { fill: '--neutral-300', text: '--neutral-950', radius: 40, icon: null },
};

export function roleStyle(role: Role, surface: Surface = 'dark'): RoleStyle {
  return (surface === 'light' ? LIGHT : DARK)[role];
}

/** Colour of a lit track or machine text in this role (text on the background, not on a fill). */
export function roleStroke(role: Role, surface: Surface = 'dark'): string {
  if (surface === 'light' && role === 'trusted') return '--role-trusted-light-text';
  return roleStyle(role, surface).fill;
}

export const EVIDENCE: Record<EvidenceKind, { fill: string; text: string }> = {
  MEASURED: { fill: '--tag-measured-bg', text: '--tag-measured-fg' },
  SURVEY: { fill: '--tag-survey-bg', text: '--tag-survey-fg' },
  'VENDOR-REPORTED': { fill: '--tag-vendor-bg', text: '--tag-vendor-fg' },
  REPORTED: { fill: '--tag-reported-bg', text: '--tag-reported-fg' },
};

/** Surface-dependent text tokens. */
export function surfaceText(surface: Surface) {
  const light = surface === 'light';
  return {
    text: light ? '--text-on-light' : '--text-on-dark',
    muted: light ? '--text-muted-on-light' : '--text-muted-on-dark',
    eyebrow: light ? '--eyebrow-on-light' : '--eyebrow-on-dark',
    mono: light ? '--mono-on-light' : '--mono-on-dark',
    panel: light ? '--panel-light' : '--panel-dark',
    panelStroke: light ? '--neutral-200' : '--panel-dark-stroke',
    idle: light ? '--neutral-300' : '--role-idle',
  };
}
