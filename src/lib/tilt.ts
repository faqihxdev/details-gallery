/**
 * Device tilt as the light that moves across foil on a phone.
 * Only used where the browser reports it without asking; iOS needs a permission prompt,
 * which is not worth interrupting anyone for, so there the foil follows scrolling alone.
 */

const RANGE = 28;
const STEP = 0.02;
/** Seconds for a new way of holding the phone to become its resting pose. */
const SETTLE = 8;

let x = 0;
let y = 0;
let rest: { beta: number; gamma: number } | null = null;
let lastAt = 0;
let live = false;
let installed = false;
let told = { x: 0, y: 0 };
const listeners = new Set<() => void>();

const clamp = (v: number) => (v < -1 ? -1 : v > 1 ? 1 : v);

function onOrientation(e: DeviceOrientationEvent): void {
  if (e.gamma === null || e.beta === null) return;
  live = true;
  // However the phone is being held is its resting pose: upright in a hand, flat on a desk
  // or tipped back in bed. The pose follows slowly, so a tilt reads as a tilt and a new
  // way of holding it becomes the new rest within a few seconds.
  const now = performance.now();
  if (!rest) {
    rest = { beta: e.beta, gamma: e.gamma };
  } else {
    const k = 1 - Math.exp(-Math.min(1, (now - lastAt) / 1000) / SETTLE);
    rest.beta += (e.beta - rest.beta) * k;
    rest.gamma += (e.gamma - rest.gamma) * k;
  }
  lastAt = now;
  x = clamp((e.gamma - rest.gamma) / RANGE);
  y = clamp((e.beta - rest.beta) / RANGE);
  // Sensors report constantly even when still, so only real movement is passed on.
  if (Math.abs(x - told.x) < STEP && Math.abs(y - told.y) < STEP) return;
  told = { x, y };
  for (const listener of listeners) listener();
}

/** Tilt from -1 to 1 on each axis, or null when the device does not report it. */
export function tilt(): { x: number; y: number } | null {
  return live ? { x, y } : null;
}

/** Calls `listener` when the device has really moved. Returns a function that stops it. */
export function onTilt(listener: () => void): () => void {
  if (!installed && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
    installed = true;
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}
