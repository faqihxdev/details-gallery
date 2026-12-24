/** The share of the pull the strip follows at the very start. UIScrollView is reported to use the same. */
const GIVE = 0.55;

/** How far the strip follows a pull of `pull` px past its end, in a window `size` px wide. It never reaches `size`. */
export const stretch = (pull: number, size: number): number => (pull * GIVE * size) / (size + GIVE * pull);

/** The pull that holds the strip `moved` px past its end: `stretch`, the other way round. */
export const pullFor = (moved: number, size: number): number => (moved * size) / (GIVE * (size - moved));

/** How far `at` is outside 0 to `max`: negative before the start, positive after the end. */
export const outside = (at: number, max: number): number => (at < 0 ? at : Math.max(0, at - max));

/** How far a press moves sideways, in px, before it drags the strip. */
export const SLOP = 6;

const STIFFNESS = 15;
/** By now the spring is within half a pixel of where it was going. */
export const SPRING_MS = 640;

/** Where a critically damped spring is after `seconds` and how fast it goes, having set off from `from` at `speed` px/s. */
export function springAt(from: number, to: number, speed: number, seconds: number): { at: number; speed: number } {
  const away = from - to;
  const push = speed + STIFFNESS * away;
  const fade = Math.exp(-STIFFNESS * seconds);
  const left = away + push * seconds;
  return { at: to + left * fade, speed: (push - STIFFNESS * left) * fade };
}

/** The speed that carries that spring `reach` px past its rest before it turns back, from `away` px past it now. */
export function kickFor(reach: number, away: number): number {
  if (away >= reach) return 0;
  // The turning point rises with the push, so halving the range finds it.
  let low = Math.max(away, 0);
  let high = (reach + Math.abs(away)) * Math.E;
  for (let i = 0; i < 24; i += 1) {
    const push = (low + high) / 2;
    if (push * Math.exp(away / push - 1) < reach) low = push;
    else high = push;
  }
  return STIFFNESS * (high - away);
}

export interface Sample {
  t: number;
  at: number;
}

const RECENT_MS = 100;
/** Two readings closer together than a frame say nothing about speed. */
const LEAST_MS = 16;

/** Speed in px/s over the last 100 ms, so a drag that stopped before letting go has none. */
export function speedAt(samples: readonly Sample[], now: number): number {
  const recent = samples.filter((sample) => now - sample.t <= RECENT_MS);
  if (recent.length < 2) return 0;
  return ((recent[recent.length - 1].at - recent[0].at) / Math.max(LEAST_MS, now - recent[0].t)) * 1000;
}
