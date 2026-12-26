/**
 * The light on a card: where the room's lamp is, how a light is put on a card's foil, and how
 * tipping a phone moves it. Tilt is only used where the browser reports it without asking; iOS
 * needs a permission prompt, which is not worth interrupting anyone for, so there a finger is
 * all that lights a card.
 */

/** The room's lamp, as a place on a card: high and to the left. */
export const LAMP = { x: 0.32, y: 0.14 };

/** Puts a light on a card, x and y from 0 to 1 from its top left corner, and `strength` from 0 to 1. */
export type Light = (strength: number, x: number, y: number) => void;

/**
 * The light of one card. It is written on the light's own layers, so a frame of it restyles
 * nothing else on the card. Without a light on it, a card has no layers for one (finish.css).
 */
export function lightOf(card: HTMLElement): Light {
  const find = (names: string) => Array.from(card.querySelectorAll<HTMLElement>(names), ({ style }) => style);
  const parts = [
    { name: 'is-lit', over: 0.004, layers: find('.pm-foil-base'), on: false },
    { name: 'is-bright', over: 0.4, layers: find('.pm-art-glint'), on: false },
  ];
  let now: Record<string, string> = {};
  return (strength, x, y) => {
    const next = { '--foil': strength.toFixed(3), '--u': (x * 2 - 1).toFixed(3), '--v': (y * 2 - 1).toFixed(3) };
    if (Object.entries(next).every(([name, value]) => now[name] === value)) return;
    now = next;
    for (const part of parts) {
      const write = () => {
        for (const layer of part.layers) {
          for (const name in now) {
            if (part.on) layer.setProperty(name, now[name]);
            else layer.removeProperty(name);
          }
        }
      };
      const on = strength > part.over;
      if (on === part.on) {
        if (on) write();
        continue;
      }
      part.on = on;
      card.classList.toggle(part.name, on);
      // Chrome goes on drawing a layer at the scale it was made at. So a light comes in unseen at its
      // own small size and is enlarged a frame later, or it would be drawn at nine times the card.
      if (on) requestAnimationFrame(write);
      else write();
    }
  };
}

const RANGE = 28;
const STEP = 0.02;
/** Seconds for a new way of holding the phone to become its resting pose. */
const SETTLE = 8;

let x = 0;
let y = 0;
let angle = 0;
let rest: { beta: number; gamma: number } | null = null;
let lastAt = 0;
let live = false;
let installed = false;
let told = { x: 0, y: 0 };
const listeners = new Set<() => void>();

const clamp = (v: number) => (v < -1 ? -1 : v > 1 ? 1 : v);

function screenAngle(): number {
  const raw = window.screen?.orientation?.angle ?? 0;
  return ((raw % 360) + 360) % 360;
}

function notify(): void {
  // Sensors report constantly even when still, so only real movement is passed on.
  if (Math.abs(x - told.x) < STEP && Math.abs(y - told.y) < STEP) return;
  told = { x, y };
  for (const listener of listeners) listener();
}

function onAngleChange(): void {
  const next = screenAngle();
  if (next === angle) return;
  angle = next;
  rest = null;
  x = 0;
  y = 0;
  notify();
}

function onOrientation(e: DeviceOrientationEvent): void {
  if (e.gamma === null || e.beta === null) return;
  const nextAngle = screenAngle();
  if (nextAngle !== angle) {
    angle = nextAngle;
    rest = null;
  }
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
  const dg = e.gamma - rest.gamma;
  const db = e.beta - rest.beta;
  const dx = angle === 90 ? db : angle === 180 ? -dg : angle === 270 ? -db : dg;
  const dy = angle === 90 ? -dg : angle === 180 ? -db : angle === 270 ? dg : db;
  x = clamp(dx / RANGE);
  y = clamp(dy / RANGE);
  notify();
}

/** Tilt from -1 to 1 on each axis, or null when the device does not report it. */
export function tilt(): { x: number; y: number } | null {
  return live ? { x, y } : null;
}

/** Calls `listener` when the device has really moved. Returns a function that stops it. */
export function onTilt(listener: () => void): () => void {
  if (!installed && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
    installed = true;
    angle = screenAngle();
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
    window.screen?.orientation?.addEventListener('change', onAngleChange);
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}
