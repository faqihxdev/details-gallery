/**
 * Device tilt as the light that moves across foil on a phone.
 * Only used where the browser reports it without asking; iOS needs a permission prompt,
 * which is not worth interrupting anyone for, so there the foil follows scrolling alone.
 */

const RANGE = 28;
const STEP = 0.02;

let x = 0;
let y = 0;
let live = false;
let installed = false;
let told = { x: 0, y: 0 };
const listeners = new Set<() => void>();

const clamp = (v: number) => (v < -1 ? -1 : v > 1 ? 1 : v);

function onOrientation(e: DeviceOrientationEvent): void {
  if (e.gamma === null || e.beta === null) return;
  live = true;
  x = clamp(e.gamma / RANGE);
  // A phone is usually held leaning back about 45 degrees; that is the resting pose.
  y = clamp((e.beta - 45) / RANGE);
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
