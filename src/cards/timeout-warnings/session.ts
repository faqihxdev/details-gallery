/** How long a session lasts, and how long before its end the warning comes, in the story's seconds. */
export const SESSION_S = 10 * 60;
export const WARN_S = 3 * 60;

/** Time runs this many times as fast as real time, so a session passes in 30 s. */
export const SPEED = 20;

/** Where Skip ahead leaves a session: a moment before the warning. */
export const SKIP_TO_S = WARN_S + 30;

export const SAMPLE =
  'Hello, my order 4821 arrived with the lid cracked. I have photos of the box and the lid, and I would rather have a replacement than a refund, if you have one in stock.';

/** A clock reading such as 7:40. During the warning it moves in 10 s steps, which can still be read at this speed. */
export function clock(seconds: number, step = 1): string {
  const s = Math.max(0, Math.ceil(seconds / step) * step);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const minutes = (n: number): string => (n === 1 ? '1 minute' : `${n} minutes`);

export const characters = (n: number): string => (n === 1 ? '1 character' : `${n} characters`);
