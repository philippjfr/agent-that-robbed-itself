/** Durations in seconds and eases from DESIGN.md section 7. */
export const DUR = {
  state: 0.32,
  enter: 0.48,
  stagger: 0.08,
  bar: 0.9,
  barStagger: 0.06,
  maxBeat: 2.5,
  loopHold: 1.5,
  loopHoldEnd: 2,
} as const;

export const EASE = {
  enter: 'power3.out',
  arrive: 'power3.out',
  travel: 'power2.inOut',
  exit: 'power2.in',
  state: 'power2.inOut',
} as const;

const SPEED = 1000;

/** Packet travel time for a path length in px: 1000 px/s clamped to 0.6 to 1.6 s. */
export function travelDuration(px: number): number {
  return Math.min(1.6, Math.max(0.6, px / SPEED));
}
