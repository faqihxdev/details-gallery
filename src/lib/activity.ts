/**
 * Knows whether someone is using the page, so ambient motion can come to rest when
 * nobody is and start again the moment they return.
 */

const ACTIVE_MS = 6000;
const EVENTS = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;

let last = 0;
let installed = false;
const wakers = new Set<() => void>();

function mark(): void {
  last = performance.now();
  for (const wake of wakers) wake();
}

/** Counts as activity: used when a page arrives, so its ambient motion plays once. */
export function touchActivity(): void {
  mark();
}

export function isActive(now: number): boolean {
  return now - last < ACTIVE_MS;
}

/** Calls `wake` on every sign of activity. Returns a function that stops it. */
export function onActivity(wake: () => void): () => void {
  if (!installed) {
    installed = true;
    for (const name of EVENTS) window.addEventListener(name, mark, { passive: true, capture: true });
  }
  wakers.add(wake);
  return () => wakers.delete(wake);
}
