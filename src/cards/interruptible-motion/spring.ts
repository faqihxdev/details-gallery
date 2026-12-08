/**
 * A damped spring in panel-travel units: 0 is closed, 1 is open.
 * Slightly under critical damping, so it settles in about 0.4 s at full speed
 * with no visible overshoot.
 */
export const STIFFNESS = 120;
export const DAMPING = 20;

/** Length of the fixed-duration tween the Without panel plays, at full speed. */
export const TWEEN_MS = 480;

const SUBSTEP = 1 / 240;

export interface Body {
  x: number;
  v: number;
}

/** Advances `body` toward `target` by `seconds`, keeping it between its stops. */
export function stepSpring(body: Body, target: number, seconds: number): void {
  let left = seconds;
  while (left > 1e-9) {
    const h = Math.min(SUBSTEP, left);
    body.v += (-STIFFNESS * (body.x - target) - DAMPING * body.v) * h;
    body.x += body.v * h;
    left -= h;
  }
  if (body.x > 1) {
    body.x = 1;
    body.v = Math.min(0, body.v);
  } else if (body.x < 0) {
    body.x = 0;
    body.v = Math.max(0, body.v);
  }
}

export function isSettled(body: Body, target: number): boolean {
  return Math.abs(body.x - target) < 0.001 && Math.abs(body.v) < 0.01;
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
