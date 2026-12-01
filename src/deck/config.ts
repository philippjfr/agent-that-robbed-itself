export const FOOTER_TEXT = '© 2026 Anaconda';
export const TALK_MINUTES = 45;
export const LOOP_HOLD_MS = 1500;
export const LOOP_HOLD_END_MS = 2000;
// DESIGN.md 7.3 caps a beat at 2.5 s of motion; loop mode waits that long before holding.
export const MAX_BEAT_MOTION_MS = 2500;
export const CHANNEL = 'who-attacks-the-agent-deck';
// The demo app (demos/apps/demos.py). Override with ?demos=http://host:port/demos on the deck URL.
export const DEMOS_URL = new URLSearchParams(location.search).get('demos') ?? 'http://localhost:5006/demos';
export const DEMOS_ORIGIN = new URL(DEMOS_URL).origin;
