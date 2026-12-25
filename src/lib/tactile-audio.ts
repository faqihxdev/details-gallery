/**
 * Tactile audio: procedural press sounds and light haptics for every control.
 *
 * Every voice is built from three physical ingredients, layered per part:
 *   thump - the low bottom-out of a control reaching its stop
 *   tick  - the short broadband contact transient
 *   ring  - one or two damped modes of the plastic housing
 * Sounds are panned to where the control sits on screen and jittered slightly
 * so repeated presses never sound machine-identical.
 */

import { whenLanded } from './flight';

export type Voice =
  | 'press'
  | 'release'
  | 'press-solid'
  | 'release-solid'
  | 'switch-on'
  | 'switch-off'
  | 'check-on'
  | 'check-off'
  | 'like-on'
  | 'like-off'
  | 'detent'
  | 'select'
  | 'miss'
  | 'panel-open'
  | 'panel-close'
  | 'tip'
  | 'lift'
  | 'drop'
  | 'card-flick'
  | 'card-riffle'
  | 'card-thwip'
  | 'card-thuck'
  | 'card-shimmer';

const STORAGE_KEY = 'dg-tactile-sound';
const TACTILE_EVENT = 'dg:tactile';

const KEY_SELECTOR =
  'a.pm-chip, .pm-tray .pm-chip, .ui-btn, .note-delete, .toast-undo, .sub-item, .menu-item';
const SOLID_SELECTOR = '.ui-btn-primary, .ui-btn-danger';
const SOLID_PRESS_SELECTOR = `${SOLID_SELECTOR}, .menu-item[aria-expanded="true"]`;

interface TactileDetail {
  voice: Voice;
  amount: number;
  pan?: number;
}

/**
 * Lets a card sound a state change it owns. The voice is panned to
 * `target`, and stays silent until the page's audio layer is running.
 * A caller that already knows where the sound sits (-1 left to 1 right) passes `pan`,
 * which spares measuring `target`: that matters when it has just moved things.
 */
export function playTactile(target: Element, voice: Voice, amount = 1, pan?: number): void {
  target.dispatchEvent(
    new CustomEvent<TactileDetail>(TACTILE_EVENT, { bubbles: true, detail: { voice, amount, pan } }),
  );
}

/** Where a point across the window sits between the speakers. */
export const panAt = (x: number, width: number): number => (x / Math.max(1, width) - 0.5) * 0.7;

let hushed = false;

/** Keeps the page silent, but for the visitor's own presses, while something plays that nobody pressed for. */
export function hushTactile(on: boolean): void {
  hushed = on;
}

class TactileSynth {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private enabled = true;
  private primed = false;

  constructor() {
    try {
      if (localStorage.getItem(STORAGE_KEY) === 'off') this.enabled = false;
    } catch {
      // Storage can be blocked; sound simply stays on for this visit.
    }
  }

  /** True once a sound could actually be heard. */
  ready(): boolean {
    return this.enabled && this.primed && !hushed;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  /** Browsers only let audio sound after a gesture. The first one starts the engine
   *  running; if it has not been built yet, it is built a moment later, off the path of
   *  whatever that press goes on to do. */
  prime(): void {
    if (this.primed) return;
    this.primed = true;
    if (!this.enabled) return;
    if (this.ctx) void this.ctx.resume();
    else window.setTimeout(() => this.output(), 0);
  }

  /** Builds the engine without starting it. Building takes tens of milliseconds, so it is
   *  done while the page is idle; a first press that had to wait for it would stutter. */
  warm(): void {
    if (this.enabled && !this.ctx) this.build();
  }

  setEnabled(next: boolean, pan = 0): void {
    if (!next) this.play('switch-off', pan);
    this.enabled = next;
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // Preference is kept for this visit only.
    }
    if (next) this.play('switch-on', pan);
  }

  private output(): { ctx: AudioContext; bus: GainNode } | null {
    if (!this.ctx && !this.build()) return null;
    const ctx = this.ctx!;
    if (ctx.state === 'suspended') void ctx.resume();
    return { ctx, bus: this.bus! };
  }

  private build(): boolean {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return false;
    const ctx = new Ctor({ latencyHint: 'interactive' });

    // The enclosure: roll off fizz so clicks read as moulded plastic, not static.
    const body = ctx.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = 7200;
    body.Q.value = 0.4;

    // No compressor on the bus: its look-ahead would add latency to every
    // click. Voice levels are set so the loudest stack stays well below full scale.
    const bus = ctx.createGain();
    bus.gain.value = 1.3;
    bus.connect(body);
    body.connect(ctx.destination);

    this.ctx = ctx;
    this.bus = bus;
    return true;
  }

  private noiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noise && this.noise.sampleRate === ctx.sampleRate) return this.noise;
    const length = Math.floor(ctx.sampleRate * 0.3);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = buffer;
    return buffer;
  }

  play(voice: Voice, pan = 0, amount = 1, own = false): void {
    if (!this.enabled || !this.primed || (hushed && !own) || typeof window === 'undefined') return;
    const out = this.output();
    if (!out) return;
    const { ctx, bus } = out;

    const t = ctx.currentTime + 0.001;
    const pitch = 0.97 + Math.random() * 0.06;
    const level = (0.92 + Math.random() * 0.16) * amount;

    let dest: AudioNode = bus;
    if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      panner.connect(bus);
      dest = panner;
    }

    const thump = (at: number, from: number, to: number, gain: number, decay: number) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(from * pitch, at);
      osc.frequency.exponentialRampToValueAtTime(to * pitch, at + decay * 0.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(gain * level, at + 0.0015);
      g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
      osc.connect(g).connect(dest);
      osc.start(at);
      osc.stop(at + decay + 0.01);
    };

    // Band-limited noise loses level with bandwidth; this keeps a tick's gain
    // close to the peak amplitude that actually reaches the bus.
    const bandGain = (freq: number, q: number) =>
      Math.min(8, 1 / (1.45 * Math.sqrt(freq / (q * (ctx.sampleRate / 2)))));

    const tick = (at: number, freq: number, q: number, gain: number, decay: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(ctx);
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = freq * pitch;
      band.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(gain * level * bandGain(freq, q), at + 0.0008);
      g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
      src.connect(band).connect(g).connect(dest);
      src.start(at, Math.random() * 0.2);
      src.stop(at + decay + 0.01);
    };

    const ring = (at: number, freq: number, gain: number, decay: number, glideTo?: number) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * pitch, at);
      if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo * pitch, at + decay * 0.7);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(gain * level, at + 0.001);
      g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
      osc.connect(g).connect(dest);
      osc.start(at);
      osc.stop(at + decay + 0.01);
    };

    const slide = (at: number, freq: number, gain: number, length: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(ctx);
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.setValueAtTime(freq * 0.8, at);
      band.frequency.linearRampToValueAtTime(freq * 1.25, at + length);
      band.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(gain * level * bandGain(freq, 0.9), at + length * 0.55);
      g.gain.linearRampToValueAtTime(0.0001, at + length);
      src.connect(band).connect(g).connect(dest);
      src.start(at, Math.random() * 0.2);
      src.stop(at + length + 0.01);
    };

    switch (voice) {
      case 'press':
        thump(t, 190, 72, 0.17, 0.024);
        tick(t, 2900, 1.1, 0.085, 0.005);
        ring(t, 1180, 0.022, 0.016);
        break;
      case 'release':
        tick(t, 4300, 1.4, 0.04, 0.004);
        ring(t, 1760, 0.012, 0.011);
        thump(t, 260, 150, 0.03, 0.012);
        break;
      case 'press-solid':
        thump(t, 150, 58, 0.2, 0.03);
        tick(t, 2300, 1, 0.075, 0.006);
        ring(t, 880, 0.024, 0.02);
        break;
      case 'release-solid':
        tick(t, 3600, 1.3, 0.036, 0.004);
        ring(t, 1320, 0.012, 0.012);
        thump(t, 210, 120, 0.032, 0.014);
        break;
      case 'switch-on':
        slide(t, 1900, 0.016, 0.03);
        thump(t + 0.03, 250, 96, 0.13, 0.026);
        tick(t + 0.03, 3500, 1.6, 0.075, 0.005);
        ring(t + 0.03, 1560, 0.02, 0.018);
        break;
      case 'switch-off':
        slide(t, 1600, 0.016, 0.03);
        thump(t + 0.03, 205, 80, 0.13, 0.028);
        tick(t + 0.03, 2900, 1.6, 0.07, 0.005);
        ring(t + 0.03, 1240, 0.02, 0.018);
        break;
      case 'check-on':
        thump(t, 200, 80, 0.15, 0.024);
        tick(t, 3000, 1.2, 0.075, 0.005);
        tick(t + 0.022, 4600, 2.2, 0.045, 0.004);
        ring(t + 0.022, 2050, 0.014, 0.012);
        break;
      case 'check-off':
        tick(t, 4200, 2, 0.045, 0.004);
        thump(t + 0.016, 230, 110, 0.1, 0.02);
        ring(t + 0.016, 1500, 0.014, 0.014);
        break;
      case 'like-on':
        ring(t, 620, 0.06, 0.07, 930);
        ring(t + 0.004, 1240, 0.018, 0.045, 1860);
        tick(t, 5200, 1.8, 0.022, 0.004);
        break;
      case 'like-off':
        ring(t, 520, 0.045, 0.06, 330);
        tick(t, 3800, 1.6, 0.018, 0.004);
        break;
      case 'detent':
        tick(t, 3100, 5, 0.13, 0.005);
        ring(t, 2250, 0.02, 0.009);
        break;
      case 'select':
        tick(t, 2500, 3, 0.03, 0.004);
        thump(t, 300, 180, 0.02, 0.01);
        break;
      case 'miss':
        thump(t, 132, 58, 0.12, 0.05);
        tick(t, 820, 0.8, 0.022, 0.009);
        break;
      case 'panel-open':
        slide(t, 900, 0.03, 0.09);
        thump(t + 0.085, 130, 54, 0.17, 0.05);
        tick(t + 0.085, 1900, 0.9, 0.05, 0.007);
        break;
      case 'panel-close':
        slide(t, 1100, 0.026, 0.07);
        thump(t + 0.065, 170, 70, 0.15, 0.036);
        tick(t + 0.065, 2600, 1.1, 0.06, 0.006);
        ring(t + 0.065, 1050, 0.016, 0.018);
        break;
      case 'tip':
        tick(t, 3900, 4, 0.028, 0.003);
        ring(t, 2700, 0.007, 0.008);
        break;
      case 'lift':
        slide(t, 1500, 0.014, 0.04);
        tick(t, 3400, 2, 0.034, 0.004);
        ring(t, 1900, 0.01, 0.012);
        break;
      case 'drop':
        thump(t, 165, 66, 0.14, 0.032);
        tick(t, 2200, 1, 0.05, 0.006);
        ring(t, 940, 0.014, 0.016);
        break;
      case 'card-flick': {
        const f = 2250 * Math.max(0.75, Math.min(1.4, amount));
        tick(t, f, 2.4, 0.11, 0.014);
        tick(t, 5600, 0.9, 0.035, 0.008);
        ring(t, f * 0.5, 0.016, 0.016, f * 0.38);
        break;
      }
      case 'card-riffle': {
        for (let k = 0; k < 6; k++) {
          const at = t + k * 0.022;
          const f = 1950 + k * 210;
          tick(at, f, 2.3, 0.085, 0.013);
          ring(at, f * 0.48, 0.012, 0.014, f * 0.36);
        }
        thump(t + 0.15, 160, 62, 0.14, 0.065);
        break;
      }
      case 'card-thwip':
        slide(t, 1800, 0.085, 0.095);
        tick(t + 0.075, 4200, 1.1, 0.055, 0.014);
        break;
      case 'card-thuck':
        thump(t, 172, 60, 0.24, 0.09);
        slide(t, 760, 0.045, 0.055);
        tick(t, 2500, 1.8, 0.04, 0.01);
        break;
      case 'card-shimmer':
        [2637, 3136, 3951, 4699, 5274].forEach((freq, i) => {
          ring(t + i * 0.028, freq, 0.012, 0.28 + i * 0.04, freq * 1.004);
        });
        slide(t, 5200, 0.012, 0.14);
        break;
    }
  }
}

declare global {
  interface Window {
    __dgTactileInit?: boolean;
  }
}

export function initTactileAudio(): void {
  if (typeof window === 'undefined' || window.__dgTactileInit) return;
  window.__dgTactileInit = true;

  const synth = new TactileSynth();

  // Build the engine once the page has a long quiet moment, so no press ever waits for it.
  const warmWhenIdle = () => {
    if (typeof window.requestIdleCallback !== 'function') {
      window.setTimeout(() => synth.warm(), 2500);
      return;
    }
    window.requestIdleCallback(
      (deadline) => {
        if (deadline.didTimeout || deadline.timeRemaining() >= 25) synth.warm();
        else warmWhenIdle();
      },
      { timeout: 6000 },
    );
  };
  if (document.readyState === 'complete') warmWhenIdle();
  else window.addEventListener('load', warmWhenIdle, { once: true });

  const panOf = (el: Element | null): number => {
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    return panAt(rect.left + rect.width / 2, window.innerWidth);
  };

  const syncSoundButtons = () => {
    const enabled = synth.isEnabled();
    document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(enabled));
    });
  };

  const keyOf = (target: EventTarget | null): HTMLElement | null =>
    target instanceof Element ? target.closest<HTMLElement>(KEY_SELECTOR) : null;

  const isDisabled = (el: HTMLElement) =>
    el.matches(':disabled, [aria-disabled="true"], .like.is-pending');

  // --- Key travel: one sound going down, a lighter one coming back up.
  //     A finger that lands on a key may be starting a scroll, so touch keys
  //     click once on lift instead, and stay silent if the touch is cancelled.
  let heldKey: HTMLElement | null = null;
  let touchKey: HTMLElement | null = null;

  const pressKey = (key: HTMLElement, own: boolean) => {
    if (isDisabled(key)) return;
    heldKey = key;
    synth.play(key.matches(SOLID_PRESS_SELECTOR) ? 'press-solid' : 'press', panOf(key), 1, own);
  };

  const releaseKey = (own: boolean) => {
    if (!heldKey) return;
    const key = heldKey;
    heldKey = null;
    if (!key.isConnected) return;
    synth.play(key.matches(SOLID_SELECTOR) ? 'release-solid' : 'release', panOf(key), 1, own);
  };

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.isTrusted) synth.prime();
      if (e.button !== 0) return;
      const key = keyOf(e.target);
      if (!key) return;
      if (e.pointerType === 'touch') touchKey = key;
      else pressKey(key, e.isTrusted);
    },
    { passive: true },
  );
  document.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType === 'touch') {
        const key = touchKey;
        touchKey = null;
        if (!key || !key.isConnected || isDisabled(key) || keyOf(e.target) !== key) return;
        synth.play(key.matches(SOLID_PRESS_SELECTOR) ? 'press-solid' : 'press', panOf(key), 1, e.isTrusted);
        if (synth.isEnabled() && (e.isTrusted || !hushed) && 'vibrate' in navigator) navigator.vibrate(6);
        return;
      }
      releaseKey(e.isTrusted);
    },
    { passive: true },
  );
  document.addEventListener(
    'pointercancel',
    () => {
      heldKey = null;
      touchKey = null;
    },
    { passive: true },
  );

  document.addEventListener('keydown', (e) => {
    if (e.isTrusted) synth.prime();
    if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
    const key = keyOf(e.target);
    if (!key) return;
    if (e.key === ' ' && key.tagName === 'A') return;
    pressKey(key, e.isTrusted);
  });
  document.addEventListener('keyup', (e) => {
    if (e.key === 'Enter' || e.key === ' ') releaseKey(e.isTrusted);
  });

  document.addEventListener(TACTILE_EVENT, (e) => {
    if (!synth.ready()) return;
    const { voice, amount, pan } = (e as CustomEvent<TactileDetail>).detail;
    synth.play(voice, pan ?? panOf(e.target instanceof Element ? e.target : null), amount);
  });

  // --- Sound key ------------------------------------------------------------
  document.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-sound-toggle]') : null;
    if (!btn) return;
    synth.setEnabled(!synth.isEnabled(), panOf(btn));
    syncSoundButtons();
  });

  // --- Latching parts: the sound belongs to the state change, so it also
  //     fires for keyboard and assistive-tech activation -----------------------
  document.addEventListener('change', (e) => {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'checkbox') return;
    if (input.closest('.pm-switch')) {
      synth.play(input.checked ? 'switch-on' : 'switch-off', panOf(input.closest('.pm-switch')));
    } else if (input.closest('.pm-tray-check')) {
      synth.play(input.checked ? 'check-on' : 'check-off', panOf(input));
    }
  });

  // --- Slider detents: one tick per step, pitched by position, rate-limited ---
  let lastDetentAt = 0;
  let lastRangeValue = '';
  document.addEventListener('input', (e) => {
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'range') return;
    if (input.value === lastRangeValue) return;
    lastRangeValue = input.value;
    const now = performance.now();
    if (now - lastDetentAt < 26) return;
    lastDetentAt = now;
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 100;
    const step = Number(input.step) || 1;
    const val = Number(input.value);
    const position = (val - min) / Math.max(1, max - min);
    const stepIndex = Math.round((val - min) / step);
    const totalSteps = Math.max(1, Math.round((max - min) / step));
    const major =
      val === min || val === max || (totalSteps >= 10 ? stepIndex % 5 === 0 : stepIndex % 2 === 0);
    synth.play('detent', panOf(input), (major ? 1.25 : 0.8) * (0.9 + position * 0.2));
  });

  // --- State you can hear: the Like pop lands when the interface actually
  //     changes (at once with optimism, late without it), and the menu ticks
  //     each time a submenu swaps under the pointer ----------------------------
  let lastSelectAt = 0;
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      const el = record.target;
      if (!(el instanceof HTMLElement)) continue;
      if (record.attributeName === 'aria-pressed' && el.matches('.like')) {
        const pressed = el.getAttribute('aria-pressed') === 'true';
        if (String(pressed) !== record.oldValue) {
          synth.play(pressed ? 'like-on' : 'like-off', panOf(el));
        }
      } else if (
        record.attributeName === 'aria-expanded' &&
        el.matches('.menu-item') &&
        el.getAttribute('aria-expanded') === 'true' &&
        record.oldValue === 'false' &&
        el !== heldKey
      ) {
        const now = performance.now();
        if (now - lastSelectAt < 40) continue;
        lastSelectAt = now;
        synth.play('select', panOf(el));
      }
    }
  });

  const observePair = () => {
    observer.disconnect();
    const stage = document.querySelector('.pm-stage');
    if (!stage) return;
    observer.observe(stage, {
      subtree: true,
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['aria-pressed', 'aria-expanded'],
    });
  };

  // --- Back to deck restores scroll and focus on the home page ------
  let openedFromDeck = false;
  let pendingReturnSlug: string | null = null;
  document.addEventListener('astro:before-preparation', ({ from, navigationType }) => {
    openedFromDeck = navigationType === 'push' && from.pathname === '/';
  });

  document.addEventListener('click', (e) => {
    const back =
      e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('[data-back-to-deck]') : null;
    if (!back) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if ((window.history.state as { afterDeck?: boolean } | null)?.afterDeck) {
      e.preventDefault();
      pendingReturnSlug = back.dataset.backToDeck ?? null;
      window.history.back();
    }
  });

  // --- Pause off-screen card miniatures and lock all visible ones to t=0 --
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
        .catch(() => {});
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
        const links = document.querySelectorAll<HTMLElement>(`[data-deck-slug="${slug}"], #card-${slug} .pm-mobile-link`);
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
    touchKey = null;
    syncSoundButtons();
    observePair();
    observeMiniatures();
  };

  document.addEventListener('astro:page-load', onPageLoad);
  onPageLoad();
}
