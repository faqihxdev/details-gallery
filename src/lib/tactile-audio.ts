/**
 * Tactile audio entry point: controls, gestures, panning, and page-level lifecycle.
 * The recordings and audio engine load lazily on interactive pages so
 * reading pages and initial paint never pay for them.
 */

import type { ClothEngine, InternalPlayOptions, PlayOptions, Voice } from './tactile-voices';

export type { PlayOptions, Voice };

const STORAGE_KEY = 'dg-tactile-sound';
const TACTILE_EVENT = 'dg:tactile';

const KEY_SELECTOR =
  'a.pm-chip, .pm-tray .pm-chip, .pm-autoplay, .pm-pill, .pm-seg button, .pm-brand-btn, .pm-pages-btn, [data-pm-page], [data-pm-show-all], [data-pm-search-clear], [data-dl-play], .ui-btn, .note-delete, .toast-undo, .sub-item, .menu-item';

/** Controls that deal the deck, and those that turn the hand, are pressed with the sound of what follows. */
const DEAL_KEYS = '.pm-pill, [data-pm-seg] [data-mode="spread"], [data-pm-show-all], [data-pm-search-clear]';
const TURN_KEYS = '[data-pm-page], [data-pm-seg] [data-mode="hand"]';

const MODIFIER_RE = /^(Shift|Control|Alt|Meta)$/;
const SCROLL_KEY_RE = /^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/;

interface TactileDetail {
  voice: Voice;
  options: PlayOptions;
  cancel?: () => void;
}

const noop = () => {};

/**
 * Plays or plans a voice panned to `target`, returning a function that cancels it if still pending.
 * Stays silent while muted, hidden, hushed for an auto-demo, or on a page without a sound switch.
 */
export function playTactile(target: Element, voice: Voice, options: PlayOptions = {}): () => void {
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

// Reading pages share the Sound switch so the visitor can set a preference there.
const hasSoundPage = (): boolean => !!document.querySelector('[data-sound-toggle]') && !document.querySelector('.tx-main');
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
  let heardBefore = false;
  try {
    const kept = localStorage.getItem(STORAGE_KEY);
    enabled = kept !== 'off';
    heardBefore = kept === 'on';
  } catch {
    // Storage can be blocked; sound stays on for this visit.
  }

  let primed = false;
  let sharedCtx: AudioContext | null = null;
  let engine: ClothEngine | null = null;
  let loading: Promise<ClothEngine | null> | null = null;
  let unavailable = false;
  const queued = new Map<() => void, boolean>();

  const canWarm = () => enabled && !document.hidden && hasSoundPage();

  // A load or astro:page-load event can arrive before the browser paints the page.
  const painted = new Promise<void>((resolve) => {
    if (window.PerformanceObserver?.supportedEntryTypes?.includes('paint')) {
      const observer = new PerformanceObserver(() => {
        observer.disconnect();
        resolve();
      });
      observer.observe({ type: 'paint', buffered: true });
    } else {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    }
  });

  const loadEngine = async (): Promise<ClothEngine | null> => {
    await painted;
    if (!canWarm()) return null;
    loading ??= import('./tactile-voices')
      .then(({ ClothEngine: Engine }) => (canWarm() ? Engine.load() : null))
      .then((loaded) => {
        if (!loaded) loading = null;
        engine = loaded;
        return engine;
      })
      .catch(() => {
        loading = null;
        unavailable = true;
        return null;
      });
    return loading;
  };

  const openContext = () => {
    if (sharedCtx) return;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) sharedCtx = new Ctor({ latencyHint: 'interactive' });
  };

  /** Unlocks or wakes the audio context synchronously inside a real gesture. */
  const prime = () => {
    if (unavailable || !enabled) return;
    // A press on a reading page loads nothing, but lets the deck it leads to be heard.
    primed = true;
    if (!heardBefore) {
      heardBefore = true;
      try {
        localStorage.setItem(STORAGE_KEY, 'on');
      } catch {
        // The next visit waits for a press again.
      }
    }
    if (!hasSoundPage()) return;
    if (engine) {
      engine.wake(sharedCtx);
      return;
    }
    openContext();
    if (sharedCtx && sharedCtx.state !== 'running') void sharedCtx.resume().catch(noop);
    void loadEngine().then((eng) => {
      if (eng && canWarm()) eng.wake(sharedCtx);
      else suspend();
    });
  };

  const hush = (all = true) => {
    for (const [cancel, keepOnSwap] of Array.from(queued)) {
      if (all || !keepOnSwap) cancel();
    }
    engine?.hush(all);
  };

  const suspend = () => {
    if (engine) engine.suspend();
    else if (sharedCtx) void sharedCtx.suspend().catch(noop);
  };

  const startWarming = () => {
    if (canWarm() && !engine) void loadEngine();
  };

  const stopAndSleep = () => {
    hush();
    suspend();
  };

  const play = (voice: Voice, opts: InternalPlayOptions = {}): (() => void) => {
    if (!enabled || !primed || (hushed && !opts.own) || document.hidden || !hasSoundPage()) return noop;
    if (engine) return engine.play(voice, opts, () => enabled, sharedCtx);
    const queuedAt = performance.now();
    let off = false;
    let cancelReal: (() => void) | null = null;
    const cancel = () => {
      off = true;
      queued.delete(cancel);
      cancelReal?.();
    };
    queued.set(cancel, opts.keep ?? false);
    void loadEngine().then((eng) => {
      queued.delete(cancel);
      if (!eng || off || (opts.at === undefined && performance.now() - queuedAt > 70)) return;
      cancelReal = eng.play(voice, opts, () => enabled, sharedCtx);
    });
    return cancel;
  };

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

  const playKey = (key: HTMLElement, part: 'press' | 'release', own: boolean, touch: boolean) => {
    const voice = key.matches(DEAL_KEYS) ? `deal-${part}` as const : key.matches(TURN_KEYS) ? `turn-${part}` as const : part;
    play(voice, { pan: panOf(key), own, touch, keep: true });
  };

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
    playKey(key, 'press', own, false);
  };

  const releaseKey = (own: boolean) => {
    if (!heldKey) return;
    const key = heldKey;
    heldKey = null;
    lastKeyUp = { el: key, at: performance.now() };
    if (key.isConnected) playKey(key, 'release', own, false);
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
        playKey(key, 'press', e.isTrusted, true);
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
      playKey(key, 'press', e.isTrusted, lastTouch);
    },
    { capture: true },
  );

  document.addEventListener(TACTILE_EVENT, (e) => {
    const detail = (e as CustomEvent<TactileDetail>).detail;
    if (!enabled || !primed || (hushed && !detail.options.own) || document.hidden || !hasSoundPage()) return;
    const target = e.target instanceof Element ? e.target : null;
    const keep = detail.options.at === undefined && (detail.voice === 'pick' || detail.voice === 'press');
    detail.cancel = play(detail.voice, { ...detail.options, keep, pan: detail.options.pan ?? panOf(target), touch: lastTouch });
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
      unavailable = false;
      prime();
      // Turning Sound on is answered by one card landing.
      play('land', { pan: panOf(btn), own: true, touch: lastTouch });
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
        ...(reducedMotion() ? {} : { at: performance.now() + 130 }),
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
    else startWarming();
  });
  window.addEventListener('pagehide', stopAndSleep);
  document.addEventListener('astro:before-swap', () => hush(false));
  document.addEventListener('astro:after-swap', syncSoundButtons);

  const onPageLoad = () => {
    heldKey = null;
    touchStart = null;
    syncSoundButtons();
    observePair();
    if (hasSoundPage()) startWarming();
    else stopAndSleep();
  };

  document.addEventListener('astro:page-load', onPageLoad);
  onPageLoad();

  // Browsers keep a page silent until it is pressed, unless the visitor allows this site its sound.
  // Then the first deal is heard. Only a visitor who has been here before pays for asking.
  if (heardBefore && canWarm()) {
    openContext();
    if ((sharedCtx as AudioContext | null)?.state === 'running') prime();
  }
}
