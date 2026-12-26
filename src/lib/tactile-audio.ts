/**
 * Tactile audio entry point: controls, gestures, panning, and page-level lifecycle.
 * The voice synthesis and audio engine load lazily on pages with a sound switch so
 * reading pages and initial paint never pay for them.
 */

import { whenLanded } from './flight';
import type { ClothEngine, InternalPlayOptions, LegacyVoice, PlayOptions, Voice } from './tactile-voices';

export type { PlayOptions, Voice };

const STORAGE_KEY = 'dg-tactile-sound';
const TACTILE_EVENT = 'dg:tactile';

const KEY_SELECTOR =
  'a.pm-chip, .pm-tray .pm-chip, .pm-pill, .pm-seg button, .pm-brand-btn, .pm-pages-btn, [data-pm-page], [data-pm-show-all], [data-pm-search-clear], [data-dl-play], .ui-btn, .note-delete, .toast-undo, .sub-item, .menu-item';

const MODIFIER_RE = /^(Shift|Control|Alt|Meta)$/;
const SCROLL_KEY_RE = /^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/;

interface TactileDetail {
  voice: Voice | LegacyVoice;
  options: PlayOptions;
  cancel?: () => void;
}

const noop = () => {};

/**
 * Plays or plans a voice panned to `target`, returning a function that cancels it if still pending.
 * Stays silent while muted, hidden, hushed for an auto-demo, or on a page without a sound switch.
 */
export function playTactile(target: Element, voice: Voice, options?: PlayOptions): () => void;
export function playTactile(target: Element, voice: Voice | LegacyVoice, amount?: number, pan?: number): () => void;
export function playTactile(
  target: Element,
  voice: Voice | LegacyVoice,
  optionsOrAmount?: PlayOptions | number,
  pan?: number,
): () => void {
  const options: PlayOptions =
    typeof optionsOrAmount === 'object' && optionsOrAmount !== null
      ? optionsOrAmount
      : {
          ...(typeof optionsOrAmount === 'number' && optionsOrAmount > 0 && optionsOrAmount !== 1
            ? { level: 20 * Math.log10(optionsOrAmount) }
            : {}),
          ...(pan !== undefined ? { pan } : {}),
        };
  const detail: TactileDetail = { voice, options };
  target.dispatchEvent(new CustomEvent<TactileDetail>(TACTILE_EVENT, { bubbles: true, detail }));
  return detail.cancel ?? noop;
}

/** Where a point across the window sits between the speakers. */
export const panAt = (x: number, width: number): number => (x / Math.max(1, width) - 0.5) * 0.7;

let hushed = false;

/** Keeps the page silent, but for the visitor's own presses, while something plays that nobody pressed for. */
export function hushTactile(on: boolean): void {
  hushed = on;
}

const hasSoundPage = (): boolean => document.querySelector('[data-sound-toggle]') !== null;
const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const panOf = (el: Element | null): number => {
  if (!el) return 0;
  const r = el.getBoundingClientRect();
  return panAt(r.left + r.width / 2, window.innerWidth);
};

declare global {
  interface Window {
    __dgTactileInit?: boolean;
  }
}

export function initTactileAudio(): void {
  if (typeof window === 'undefined' || window.__dgTactileInit) return;
  window.__dgTactileInit = true;

  let enabled = true;
  try {
    if (localStorage.getItem(STORAGE_KEY) === 'off') enabled = false;
  } catch {
    // Storage can be blocked; sound stays on for this visit.
  }

  let primed = false;
  let sharedCtx: AudioContext | null = null;
  let engine: ClothEngine | null = null;
  let loading: Promise<ClothEngine | null> | null = null;
  const queued = new Set<() => void>();

  const canWarm = () => enabled && !document.hidden && hasSoundPage();

  const loadEngine = (): Promise<ClothEngine | null> => {
    if (engine) return Promise.resolve(engine);
    if (!loading) {
      loading = import('./tactile-voices')
        .then(({ ClothEngine: Engine }) => {
          engine = new Engine();
          if (sharedCtx) engine.attach(sharedCtx);
          return engine;
        })
        .catch(() => {
          loading = null;
          return null;
        });
    }
    return loading;
  };

  /** Unlocks or wakes the audio context synchronously inside a real gesture. */
  const prime = () => {
    if (!enabled || !hasSoundPage()) return;
    primed = true;
    if (engine) {
      engine.wake(sharedCtx);
      return;
    }
    if (!sharedCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor) sharedCtx = new Ctor({ latencyHint: 'interactive' });
    }
    if (sharedCtx && sharedCtx.state !== 'running') void sharedCtx.resume().catch(noop);
    void loadEngine().then((eng) => {
      if (eng && canWarm()) eng.wake(sharedCtx);
    });
  };

  const hush = () => {
    for (const cancel of Array.from(queued)) cancel();
    queued.clear();
    engine?.hush();
  };

  const suspend = () => {
    if (engine) engine.suspend();
    else if (sharedCtx?.state === 'running') void sharedCtx.suspend().catch(noop);
  };

  const startWarming = (fresh = true) => {
    if (!canWarm()) return;
    if (engine) {
      engine.startWarming(canWarm, fresh);
      return;
    }
    void loadEngine().then((eng) => {
      if (eng && canWarm()) eng.startWarming(canWarm, fresh);
    });
  };

  const stopAndSleep = () => {
    engine?.stopWarming();
    hush();
    suspend();
  };

  const play = (voice: Voice | LegacyVoice, opts: InternalPlayOptions = {}, target: Element | null = null): (() => void) => {
    if (!enabled || !primed || (hushed && !opts.own) || document.hidden || !hasSoundPage()) return noop;
    if (engine) return engine.playAny(voice, opts, () => enabled, sharedCtx, target, reducedMotion());
    const queuedAt = performance.now();
    let off = false;
    let cancelReal: (() => void) | null = null;
    const cancel = () => {
      off = true;
      queued.delete(cancel);
      cancelReal?.();
    };
    queued.add(cancel);
    void loadEngine().then((eng) => {
      queued.delete(cancel);
      if (!eng || off || (opts.at === undefined && performance.now() - queuedAt > 70)) return;
      cancelReal = eng.playAny(voice, opts, () => enabled, sharedCtx, target, reducedMotion());
    });
    return cancel;
  };

  if (document.readyState === 'complete') startWarming();
  else window.addEventListener('load', () => startWarming(), { once: true });

  const syncSoundButtons = () => {
    document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(enabled));
    });
  };

  const keyOf = (target: EventTarget | null): HTMLElement | null =>
    target instanceof Element ? target.closest<HTMLElement>(KEY_SELECTOR) : null;

  const isDisabled = (el: HTMLElement) =>
    el.matches(':disabled, [aria-disabled="true"], .like.is-pending');

  const skipPrime = (target: EventTarget | null): boolean =>
    target instanceof Element && target.closest('.pm-rail, [data-sound-toggle]') !== null;

  let heldKey: HTMLElement | null = null;
  let lastTouch = false;
  let touchStart: { id: number; x: number; y: number; key: HTMLElement | null } | null = null;
  let lastKeyDown: { el: HTMLElement; at: number } | null = null;
  let lastKeyUp: { el: HTMLElement; at: number } | null = null;

  const recentlyHandled = (el: HTMLElement, now = performance.now()): boolean =>
    (lastKeyDown?.el === el && now - lastKeyDown.at < 500) ||
    (lastKeyUp?.el === el && now - lastKeyUp.at < 400);

  const pressKey = (key: HTMLElement, own: boolean) => {
    if (isDisabled(key)) return;
    heldKey = key;
    lastKeyDown = { el: key, at: performance.now() };
    play('press', { pan: panOf(key), own, touch: false });
  };

  const releaseKey = (own: boolean) => {
    if (!heldKey) return;
    const key = heldKey;
    heldKey = null;
    lastKeyUp = { el: key, at: performance.now() };
    if (key.isConnected) play('release', { pan: panOf(key), own, touch: false });
  };

  // A touch down may be starting a scroll, so touch never primes or sounds until lift without drag.
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.isTrusted) lastTouch = e.pointerType === 'touch';
      if (e.pointerType === 'touch') {
        touchStart = { id: e.pointerId, x: e.clientX, y: e.clientY, key: e.button === 0 ? keyOf(e.target) : null };
        return;
      }
      if (skipPrime(e.target)) return;
      if (e.isTrusted) prime();
      if (e.button === 0) {
        const key = keyOf(e.target);
        if (key) pressKey(key, e.isTrusted);
      }
    },
    { passive: true },
  );

  document.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType === 'touch') {
        const start = touchStart;
        touchStart = null;
        if (!start || start.id !== e.pointerId || Math.hypot(e.clientX - start.x, e.clientY - start.y) >= 10) return;
        if (e.isTrusted && !skipPrime(e.target)) prime();
        const key = start.key;
        if (!key || !key.isConnected || isDisabled(key) || keyOf(e.target) !== key) return;
        const now = performance.now();
        lastKeyDown = { el: key, at: now };
        lastKeyUp = { el: key, at: now };
        play('press', { pan: panOf(key), own: e.isTrusted, touch: true });
        return;
      }
      if (e.isTrusted && !skipPrime(e.target)) prime();
      releaseKey(e.isTrusted);
    },
    { passive: true },
  );

  document.addEventListener(
    'pointercancel',
    () => {
      heldKey = null;
      touchStart = null;
    },
    { passive: true },
  );

  document.addEventListener('keydown', (e) => {
    if (e.isTrusted) {
      lastTouch = false;
      const scrollTarget =
        e.target === document.body ||
        e.target === document.documentElement ||
        (e.target instanceof Element && (e.target.id === 'main' || e.target.matches('.pm-scroll')));
      if (!MODIFIER_RE.test(e.key) && !(SCROLL_KEY_RE.test(e.key) && scrollTarget) && !skipPrime(e.target)) {
        prime();
      }
    }
    if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
    const key = keyOf(e.target);
    if (!key || (e.key === ' ' && key.tagName === 'A')) return;
    pressKey(key, e.isTrusted);
  });

  document.addEventListener('keyup', (e) => {
    if (e.key === 'Enter' || e.key === ' ') releaseKey(e.isTrusted);
  });

  // Capture-phase click unlocks audio for touch taps and assistive-tech virtual clicks,
  // and plays one press for keys activated without a preceding pointerdown or keydown.
  document.addEventListener(
    'click',
    (e) => {
      if (e.isTrusted && !skipPrime(e.target)) prime();
      const key = keyOf(e.target);
      if (!key || isDisabled(key) || heldKey === key || recentlyHandled(key)) return;
      const now = performance.now();
      lastKeyDown = { el: key, at: now };
      lastKeyUp = { el: key, at: now };
      play('press', { pan: panOf(key), own: e.isTrusted, touch: lastTouch });
    },
    { capture: true },
  );

  document.addEventListener(TACTILE_EVENT, (e) => {
    if (!enabled || !primed || hushed || document.hidden || !hasSoundPage()) return;
    const detail = (e as CustomEvent<TactileDetail>).detail;
    const target = e.target instanceof Element ? e.target : null;
    // Dedupe legacy press calls from deck.ts pills and pager buttons during part 1.
    if (detail.voice === 'press' && target instanceof HTMLElement && recentlyHandled(target)) {
      detail.cancel = noop;
      return;
    }
    detail.cancel = play(
      detail.voice,
      { ...detail.options, pan: detail.options.pan ?? panOf(target), touch: lastTouch },
      target,
    );
  });

  // --- Sound chip -----------------------------------------------------------
  document.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-sound-toggle]') : null;
    if (!btn) return;
    enabled = !enabled;
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {
      // Preference lasts for this visit only.
    }
    if (!enabled) {
      stopAndSleep();
    } else {
      prime();
      // Turning Sound on is answered by one card landing.
      play('land', { pan: panOf(btn), own: true, touch: lastTouch });
      startWarming();
    }
    syncSoundButtons();
  });

  // --- Switch and tray checkbox: sound belongs to the change, timed to the stop --
  document.addEventListener('change', (e) => {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'checkbox') return;
    const sw = input.closest('.pm-switch');
    if (sw) {
      play('latch', {
        at: performance.now() + (reducedMotion() ? 0 : 130),
        size: input.checked ? 0.95 : 1.07,
        level: input.checked ? 0 : -1.5,
        pan: panOf(sw),
        own: e.isTrusted,
        touch: lastTouch,
      });
    } else if (input.closest('.pm-tray-check')) {
      play('notch', { size: 0.8, level: 2, pan: panOf(input), own: e.isTrusted, touch: lastTouch });
    }
  });

  // --- Slider notches: one tick per step, rate-limited ----------------------
  let lastDetentAt = 0;
  let lastRangeValue = '';
  document.addEventListener('input', (e) => {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'range' || input.value === lastRangeValue) return;
    lastRangeValue = input.value;
    const now = performance.now();
    if (now - lastDetentAt < 26) return;
    lastDetentAt = now;
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 100;
    const step = Number(input.step) || 1;
    const val = Number(input.value);
    const stepIndex = Math.round((val - min) / step);
    const totalSteps = Math.max(1, Math.round((max - min) / step));
    const major = val === min || val === max || (totalSteps >= 10 ? stepIndex % 5 === 0 : stepIndex % 2 === 0);
    play('notch', {
      pan: panOf(input),
      level: major ? 1.5 : -1.5,
      size: 1.08 - ((val - min) / Math.max(1, max - min)) * 0.16,
      own: e.isTrusted,
    });
  });

  // --- Like state change in optimistic-updates ------------------------------
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      const el = record.target;
      if (!(el instanceof HTMLElement) || record.attributeName !== 'aria-pressed' || !el.matches('.like')) continue;
      const pressed = el.getAttribute('aria-pressed') === 'true';
      if (String(pressed) !== record.oldValue && el.dataset.tactileSkip !== 'true') {
        play('tuck', {
          pan: panOf(el),
          level: pressed ? 0 : -2,
          size: pressed ? 0.96 : 1.06,
          touch: lastTouch,
        });
      }
    }
  });

  const observePair = () => {
    observer.disconnect();
    const stage = document.querySelector('.pm-stage');
    if (stage) {
      observer.observe(stage, {
        subtree: true,
        attributes: true,
        attributeOldValue: true,
        attributeFilter: ['aria-pressed'],
      });
    }
  };

  // --- Tab visibility and page lifecycle ------------------------------------
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAndSleep();
    else startWarming(false);
  });
  window.addEventListener('pagehide', stopAndSleep);
  document.addEventListener('astro:before-swap', hush);
  document.addEventListener('astro:after-swap', syncSoundButtons);

  // --- Back to deck restores scroll and focus on the home page --------------
  let openedFromDeck = false;
  let pendingReturnSlug: string | null = null;
  document.addEventListener('astro:before-preparation', ({ from, navigationType }) => {
    openedFromDeck = navigationType === 'push' && from.pathname === '/';
  });

  document.addEventListener('click', (e) => {
    const back = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('[data-back-to-deck]') : null;
    if (!back || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if ((window.history.state as { afterDeck?: boolean } | null)?.afterDeck) {
      e.preventDefault();
      pendingReturnSlug = back.dataset.backToDeck ?? null;
      window.history.back();
    }
  });

  // --- Pause off-screen card miniatures and lock all visible ones to t=0 ----
  const ready = new Set<Animation>();
  const syncReady = () => {
    // Reading playState after setting a start time forces the browser to restyle.
    // Timing a paused animation would also make it ignore the CSS that pauses it.
    const running = Array.from(ready).filter((anim) => anim.playState === 'running' && anim.startTime !== 0);
    ready.clear();
    for (const anim of running) anim.startTime = 0;
  };
  const syncSimClock = (el: HTMLElement) => {
    if (typeof el.getAnimations !== 'function') return;
    for (const anim of el.getAnimations({ subtree: true })) {
      void anim.ready
        .then(() => {
          if (!el.isConnected) return;
          if (!ready.size) queueMicrotask(syncReady);
          ready.add(anim);
        })
        .catch(noop);
    }
  };

  let simObserver: IntersectionObserver | null = null;
  let observed: HTMLElement | undefined;
  const observeMiniatures = () => {
    const sims = document.querySelectorAll<HTMLElement>('.pm-mini');
    // The first page is set up twice: as this script runs, and again once it has loaded.
    if (simObserver && observed === sims[0]) return;
    simObserver?.disconnect();
    simObserver = null;
    observed = sims[0];
    if (sims.length === 0 || typeof IntersectionObserver === 'undefined') return;
    simObserver = new IntersectionObserver(
      (entries) => {
        // Mark them all first: reading a miniature's animations restyles whatever is
        // unsettled, and marking one in between would unsettle the page each time.
        const shown: HTMLElement[] = [];
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const state = entry.isIntersecting ? 'false' : 'true';
          if (el.dataset.offscreen !== state) el.dataset.offscreen = state;
          if (entry.isIntersecting) shown.push(el);
        }
        for (const el of shown) syncSimClock(el);
      },
      { rootMargin: '64px 0px' },
    );
    sims.forEach((sim) => simObserver!.observe(sim));
  };

  const onPageLoad = () => {
    // Kept with the card's place in the history, so it still holds after a reload or Forward.
    if (openedFromDeck) window.history.replaceState({ ...window.history.state, afterDeck: true }, '');
    openedFromDeck = false;
    if (window.location.pathname === '/' && pendingReturnSlug) {
      const slug = pendingReturnSlug;
      // A card has one link for the desktop deck and one for the phone's, and only one is displayed.
      // The phone's deck is not drawn while a card is in the air, and cannot take focus till then.
      const focusCard = () => {
        if (document.activeElement !== document.body) return;
        const links = document.querySelectorAll<HTMLElement>(
          `[data-deck-slug="${slug}"], #card-${slug} .pm-mobile-link`,
        );
        const link = Array.from(links).find((el) => el.getClientRects().length > 0);
        if (!link) return;
        // The deck is where it was left, unless the window has changed since.
        const { top, bottom } = link.getBoundingClientRect();
        link.focus({ preventScroll: bottom > 0 && top < window.innerHeight });
      };
      requestAnimationFrame(focusCard);
      void whenLanded().then(focusCard);
    }
    pendingReturnSlug = null;
    heldKey = null;
    touchStart = null;
    syncSoundButtons();
    observePair();
    observeMiniatures();
    if (hasSoundPage()) startWarming();
    else stopAndSleep();
  };

  document.addEventListener('astro:page-load', onPageLoad);
  onPageLoad();
}
