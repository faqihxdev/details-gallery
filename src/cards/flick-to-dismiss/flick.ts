import { cubicInOut } from 'svelte/easing';

/** Speeds are in px/s, and down is positive. At this speed or more, letting go is a flick. */
export const FLICK_SPEED = 400;
/** How far a press moves up or down, in px, before it drags the sheet. */
export const SLOP = 6;

/** Speed is measured over this long before the finger lifts, so what came earlier does not count. */
const RECENT_MS = 100;
/** Two readings closer together than a frame say nothing about speed. */
const LEAST_MS = 16;

export interface Sample {
  t: number;
  y: number;
}

export function speedAt(samples: readonly Sample[], now: number): number {
  const recent = samples.filter((sample) => now - sample.t <= RECENT_MS);
  if (recent.length < 2) return 0;
  const first = recent[0];
  const last = recent[recent.length - 1];
  return ((last.y - first.y) / Math.max(LEAST_MS, now - first.t)) * 1000;
}

/** Where a critically damped spring is after `seconds`, having set off from `from` at `speed`. */
export function springAt(from: number, to: number, speed: number, seconds: number): number {
  const stiffness = 16;
  const away = from - to;
  return to + (away + (speed + stiffness * away) * seconds) * Math.exp(-stiffness * seconds);
}
/** By now the spring is within half a pixel of where it was going. */
export const SPRING_MS = 600;

/** Pulled up past its top, the sheet gives a little and then holds. */
export const stretch = (over: number): number => -14 * (1 - Math.exp(over / 60));

export type Stroke = 'flick' | 'slow' | 'back';

export const STROKE_MS: Record<Stroke, number> = { flick: 75, slow: 1300, back: 890 };

/** How far below its start the finger that plays by itself is after `ms`, on a sheet `height` px tall. */
export function strokeAt(stroke: Stroke, ms: number, height: number): number {
  if (stroke === 'flick') return Math.min(56, height * 0.36) * (ms / STROKE_MS.flick);
  if (stroke === 'slow') return height * 0.64 * cubicInOut(Math.min(1, ms / 1100));
  if (ms <= 820) return height * 0.98 * cubicInOut(ms / 820);
  return height * (0.98 - 0.36 * ((ms - 820) / 70));
}
