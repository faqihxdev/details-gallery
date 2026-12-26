/**
 * Card miniatures:
 * - Pause off-screen loops via IntersectionObserver without forcing style recalcs during scroll
 * - After 60 seconds without input, let each visible miniature finish its loop and come to rest;
 *   any input starts them again in the next frame
 */

import { onActivity } from './activity';

/** Time without input before card miniatures finish their loop and rest. */
const IDLE_MS = 60_000;
/** Cap in case a visible miniature cannot fire animationiteration while settling. */
const SETTLE_FALLBACK_MS = 9_000;

let cleanup: (() => void) | null = null;

function isMainLoop(dur: number, event: AnimationEvent): boolean {
  if (event.animationName === 'pm-spin') return false;
  const target = event.target;
  if (!(target instanceof Element)) return true;
  const cs = getComputedStyle(target, event.pseudoElement || undefined);
  const names = cs.animationName.split(',').map((name) => name.trim());
  const idx = names.indexOf(event.animationName);
  if (idx < 0) return true;
  const durs = cs.animationDuration.split(',');
  const animDur = parseFloat(durs[idx] ?? durs[0] ?? '0');
  return Math.abs(animDur - dur) < 0.05;
}

export function mountMiniatures(): void {
  unmountMiniatures();

  const sims = Array.from(document.querySelectorAll<HTMLElement>('.pm-mini'));
  if (sims.length === 0 || typeof IntersectionObserver === 'undefined') return;

  const rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lastActive = performance.now();
  let idleTimer = 0;
  let settleTimer = 0;
  let resting = false;
  const waiting = new Map<HTMLElement, EventListener>();

  const stopWaiting = (el?: HTMLElement) => {
    if (el) {
      const fn = waiting.get(el);
      if (fn) {
        el.removeEventListener('animationiteration', fn);
        waiting.delete(el);
      }
      return;
    }
    for (const [node, fn] of waiting) node.removeEventListener('animationiteration', fn);
    waiting.clear();
    window.clearTimeout(settleTimer);
    settleTimer = 0;
  };

  const enterRest = () => {
    if (resting || rmQuery.matches) return;
    resting = true;
    let pending = 0;
    for (const sim of sims) {
      const slot = sim.closest<HTMLElement>('.pm-slot');
      const skipped =
        document.hidden ||
        sim.dataset.offscreen === 'true' ||
        slot?.dataset.drawn === 'far' ||
        slot?.dataset.drawn === 'none' ||
        slot?.classList.contains('is-dim');
      if (skipped) {
        sim.dataset.rest = 'true';
        continue;
      }
      const dur = parseFloat(getComputedStyle(sim).getPropertyValue('--dur')) || 5;
      const onIter: EventListener = (event) => {
        if (!isMainLoop(dur, event as AnimationEvent)) return;
        sim.dataset.rest = 'true';
        stopWaiting(sim);
      };
      waiting.set(sim, onIter);
      sim.addEventListener('animationiteration', onIter);
      pending += 1;
    }
    if (pending > 0) {
      settleTimer = window.setTimeout(() => {
        settleTimer = 0;
        for (const sim of Array.from(waiting.keys())) {
          sim.dataset.rest = 'true';
          stopWaiting(sim);
        }
      }, SETTLE_FALLBACK_MS);
    }
  };

  const leaveRest = () => {
    if (!resting) return;
    resting = false;
    stopWaiting();
    for (const sim of sims) {
      if (sim.dataset.rest !== undefined) delete sim.dataset.rest;
    }
  };

  const scheduleIdle = (wait = IDLE_MS) => {
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(checkIdle, wait);
  };

  const checkIdle = () => {
    idleTimer = 0;
    const left = IDLE_MS - (performance.now() - lastActive);
    if (left > 50) {
      scheduleIdle(left);
      return;
    }
    enterRest();
  };

  const wake = () => {
    lastActive = performance.now();
    if (resting) leaveRest();
    if (!idleTimer) scheduleIdle();
  };

  const onVisibility = () => {
    if (!document.hidden) wake();
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          if (el.dataset.offscreen !== undefined) delete el.dataset.offscreen;
        } else {
          if (el.dataset.offscreen !== 'true') el.dataset.offscreen = 'true';
          if (waiting.has(el)) {
            el.dataset.rest = 'true';
            stopWaiting(el);
          }
        }
      }
    },
    { rootMargin: '64px 0px' },
  );
  for (const sim of sims) observer.observe(sim);

  const stopActivity = onActivity(wake);
  document.addEventListener('visibilitychange', onVisibility);
  scheduleIdle();

  cleanup = () => {
    observer.disconnect();
    stopActivity();
    document.removeEventListener('visibilitychange', onVisibility);
    window.clearTimeout(idleTimer);
    leaveRest();
  };
}

export function unmountMiniatures(): void {
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
}
