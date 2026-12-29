/**
 * Card cuts from https://kenney.nl/assets/casino-audio and cloth and page turns
 * from https://kenney.nl/assets/rpg-audio by Kenney, both CC0 1.0.
 * https://creativecommons.org/publicdomain/zero/1.0/
 */
import paper from '@/assets/paper.mp3?url';
import { makeVoices, type MadeVoice } from './deck-voices';

export interface PlayOptions {
  /** When the moment happens, on performance.now()'s clock. Defaults to starting now. */
  at?: number;
  /** Offset in dB from the voice's own level. */
  level?: number;
  /** Above 1 is a bigger, lower object; below 1 is smaller and higher. */
  size?: number;
  /** Stereo position, -1 left to 1 right. Defaults to the target element's place on screen. */
  pan?: number;
  /** The visitor pressed for it, so it is heard while a demo plays too. */
  own?: boolean;
}

export interface InternalPlayOptions extends PlayOptions {
  touch?: boolean;
  /** The press itself, heard to its end when it opens another page. */
  keep?: boolean;
}

/** In file order. Length and time to contact are in milliseconds. */
export const VOICE_SAMPLES = [
  { voice: 'land', label: 'Card lands', length: 168, lead: 92, takes: 6 },
  { voice: 'snap', label: 'Card turns', length: 104, lead: 34, takes: 3 },
  { voice: 'pick', label: 'Card picked up', length: 98, lead: 16, takes: 3 },
  { voice: 'sweep', label: 'Pair swept away', length: 319, lead: 0, takes: 3 },
  { voice: 'fan', label: 'Hand fanned', length: 304, lead: 0, takes: 3 },
  { voice: 'edge', label: 'Card edge', length: 39, lead: 0, takes: 3 },
  { voice: 'sheet', label: 'Notes open', length: 201, lead: 128, takes: 3 },
  { voice: 'tidy', label: 'Notes close', length: 166, lead: 104, takes: 3 },
  { voice: 'ribbon', label: 'Bookmark', length: 135, lead: 0, takes: 3 },
  { voice: 'tuck', label: 'Tuck', length: 66, lead: 10, takes: 3 },
  { voice: 'press', label: 'Press', length: 50, lead: 0, takes: 3 },
  { voice: 'release', label: 'Release', length: 33, lead: 0, takes: 3 },
  { voice: 'latch', label: 'Switch', length: 169, lead: 118, takes: 3 },
  { voice: 'notch', label: 'Notch', length: 24, lead: 0, takes: 3 },
  { voice: 'dud', label: 'Miss', length: 84, lead: 0, takes: 3 },
] as const;

type CutVoice = (typeof VOICE_SAMPLES)[number]['voice'];
export type Voice = CutVoice | MadeVoice;

/** A sound more than this late, in ms, is left out. */
const TOO_LATE = 70;
const MAX_VOICES = 8;
const REST_MS = 5_000;
const REPEAT_WINDOW = 20_000;
const REPEAT_STEP = 1.5;
const REPEAT_MAX = 6;
const LAND_BURST_MS = 350;

/** Haptics tied to the voice for touch with Sound on, in ms. */
const BUZZ: Partial<Record<Voice, number>> = {
  press: 8,
  'deal-press': 8,
  'turn-press': 8,
  pick: 8,
  latch: 10,
  ribbon: 8,
  tuck: 8,
  land: 14,
};

const noop = () => {};

const tryVibrate = (ms: number): void => {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(ms);
  } catch {
    // Vibration can be refused by the browser.
  }
};

interface Takes {
  lead: number;
  buffers: AudioBuffer[];
  left: AudioBuffer[];
  last?: AudioBuffer;
  /** Made voices are ticks of one run, so they repeat evenly and are not turned down for it. */
  made: boolean;
}

interface Plan {
  off: boolean;
  keep: boolean;
  contact: number;
  startAt: number;
  endAt: number;
  src?: AudioBufferSourceNode;
  gain?: GainNode;
  buzzTimer?: number;
  cancel: () => void;
}

export class ClothEngine {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private takes = new Map<Voice, Takes>();
  private planned = new Set<Plan>();
  private active = new Set<Plan>();
  private recent = new Map<Voice, number[]>();
  private lastLandBurst = -Infinity;
  private restTimer = 0;

  static async load(): Promise<ClothEngine> {
    const response = await fetch(paper);
    if (!response.ok) throw new Error('Could not load the card sounds');
    const bytes = await response.arrayBuffer();
    const decoder = new OfflineAudioContext(1, 1, 32000);
    const sound = await decoder.decodeAudioData(bytes);
    const engine = new ClothEngine(sound);
    try {
      const made = await makeVoices((voice, take) => engine.takes.get(voice)!.buffers[take]!);
      for (const [voice, buffers] of made) engine.takes.set(voice, { lead: 0, buffers, left: [], made: true });
    } catch {
      // The recordings still play where the browser cannot make the rest.
    }
    return engine;
  }

  private constructor(sound: AudioBuffer) {
    const samples = sound.getChannelData(0);
    const ms = sound.sampleRate / 1000;
    // MP3 decoders differ on leading padding. A pulse 64 ms before the first take
    // gives every decoder the same origin. The pulse itself never reaches a buffer.
    const head = samples.subarray(0, 144 * ms);
    const peak = Math.max(...head);
    if (peak < 0.6) throw new Error('Missing card sound marker');
    let start = head.indexOf(peak) + 64 * ms;
    for (const { voice, length, lead, takes } of VOICE_SAMPLES) {
      const buffers: AudioBuffer[] = [];
      for (let i = 0; i < takes; i++) {
        const end = start + length * ms;
        if (end > samples.length) throw new Error('Incomplete card sounds');
        // Lossy encoding can leave a step at a cut even when both ends were silent.
        const cut = samples.subarray(start, end);
        for (let j = 0; j < ms / 2; j++) {
          cut[j]! *= (2 * j) / ms;
          cut[cut.length - 1 - j]! *= (2 * j) / ms;
        }
        const buffer = new AudioBuffer({ length: cut.length, numberOfChannels: 1, sampleRate: sound.sampleRate });
        buffer.copyToChannel(cut, 0);
        buffers.push(buffer);
        start = end + 12 * ms;
      }
      this.takes.set(voice, { lead, buffers, left: [], made: false });
    }
  }

  /** Attaches an already-opened AudioContext (from a gesture) or opens one on demand. */
  private attach(existing?: AudioContext | null): AudioContext | null {
    if (this.ctx) return this.ctx;
    const ctx =
      existing ??
      (() => {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        return Ctor ? new Ctor({ latencyHint: 'interactive' }) : null;
      })();
    if (!ctx) return null;
    // Bends only what goes over -6 dBFS so pile-ups never clip, with zero look-ahead latency.
    const limit = ctx.createWaveShaper();
    limit.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const v = (i / 1024 - 1) * 2;
      const a = Math.abs(v);
      return Math.sign(v) * (a < 0.5 ? a : 0.5 + 0.45 * Math.tanh((a - 0.5) / 0.45));
    });
    const half = ctx.createGain();
    half.gain.value = 0.5;
    half.connect(limit).connect(ctx.destination);
    this.ctx = ctx;
    this.bus = half;
    return ctx;
  }

  private next(voice: Voice): AudioBuffer {
    const takes = this.takes.get(voice)!;
    const { left, buffers, last } = takes;
    if (!left.length) {
      left.push(...buffers);
      for (let i = left.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [left[i], left[j]] = [left[j]!, left[i]!];
      }
      if (left.at(-1) === last) left.reverse();
    }
    takes.last = left.pop()!;
    return takes.last;
  }

  wake(existing?: AudioContext | null): void {
    const ctx = this.attach(existing);
    if (!ctx) return;
    if (ctx.state !== 'running') {
      void ctx.resume().then(() => this.touchRest(), noop);
    } else {
      this.touchRest();
    }
  }

  suspend(): void {
    window.clearTimeout(this.restTimer);
    this.restTimer = 0;
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend().catch(noop);
  }

  /** Silences everything, or on a page swap (`all = false`) what is still to come but the tap's own sound. */
  hush(all = true): void {
    const now = this.ctx?.currentTime ?? 0;
    for (const plan of Array.from(this.planned)) {
      if (!all && plan.keep) continue;
      // What is only suspended would sound its tail when the sound comes back.
      if (all || plan.contact > now) plan.cancel();
    }
  }

  /** Each repeat of a voice within 20 s is 1.5 dB lower, down to -6 dB. */
  private oftenPenalty(voice: Voice, at: number): number {
    const cutoff = at - REPEAT_WINDOW;
    const list = (this.recent.get(voice) ?? []).filter((t) => t >= cutoff);
    if (voice === 'land') {
      // A pair's twin landings or a deal's patter belong to one event so the last landing keeps its weight.
      const sameBurst = at - this.lastLandBurst <= LAND_BURST_MS;
      const priorBursts = sameBurst ? Math.max(0, list.length - 1) : list.length;
      if (!sameBurst) list.push(at);
      this.lastLandBurst = Math.max(this.lastLandBurst, at);
      this.recent.set(voice, list);
      return -Math.min(REPEAT_MAX, priorBursts * REPEAT_STEP);
    }
    const penalty = -Math.min(REPEAT_MAX, list.length * REPEAT_STEP);
    list.push(at);
    this.recent.set(voice, list);
    return penalty;
  }

  private touchRest(): void {
    window.clearTimeout(this.restTimer);
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.restTimer = window.setTimeout(() => {
      this.restTimer = 0;
      if (!this.planned.size) this.suspend();
      else this.touchRest();
    }, REST_MS);
  }

  play(voice: Voice, opts: InternalPlayOptions, isEnabled: () => boolean, existing?: AudioContext | null): () => void {
    if (!isEnabled() || document.hidden) return noop;
    const takes = this.takes.get(voice);
    if (!takes) return noop;
    const requestedAt = performance.now();
    const hasExplicitAt = opts.at !== undefined;
    const at = opts.at ?? requestedAt;
    if (requestedAt - at > TOO_LATE) return noop;

    const ctx = this.attach(existing);
    if (!ctx || !this.bus) return noop;
    const resuming = ctx.state !== 'running' ? ctx.resume().catch(noop) : null;

    const level = opts.level ?? 0;
    const size = opts.size ?? 1;
    const pan = opts.pan ?? 0;

    const plan: Plan = {
      off: false,
      keep: opts.keep ?? false,
      contact: Infinity,
      startAt: Infinity,
      endAt: 0,
      cancel: noop,
    };
    this.planned.add(plan);

    const { lead, made } = takes;
    const buzzMs = opts.touch ? BUZZ[voice] : undefined;
    if (buzzMs && level > -5) {
      const waitMs = hasExplicitAt ? at - requestedAt : voice === 'land' || voice === 'latch' ? lead : 0;
      if (waitMs <= 4) tryVibrate(buzzMs);
      else {
        plan.buzzTimer = window.setTimeout(() => {
          plan.buzzTimer = undefined;
          if (!plan.off && isEnabled() && !document.hidden) tryVibrate(buzzMs);
        }, waitMs);
      }
    }

    const start = () => {
      if (plan.off || !isEnabled() || document.hidden || performance.now() - at > TOO_LATE) {
        this.planned.delete(plan);
        return;
      }
      const buffer = this.next(voice);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const vary = (by: number) => (Math.random() * 2 - 1) * by;
      const rate = (1 + vary(made ? 0.03 : 0.05)) / size;
      src.playbackRate.value = rate;

      const penalty = made ? 0 : this.oftenPenalty(voice, hasExplicitAt ? at : performance.now());
      // The takes are levelled together and stored at four times playback amplitude.
      const targetGain = 0.25 * 10 ** ((level + penalty + vary(made ? 0.7 : 1.5)) / 20);
      const gain = ctx.createGain();

      // Always pan, even at 0, so centred sounds are not 3 dB louder than slightly panned ones.
      if (typeof ctx.createStereoPanner === 'function') {
        const side = ctx.createStereoPanner();
        side.pan.value = Math.max(-1, Math.min(1, pan));
        src.connect(gain).connect(side).connect(this.bus!);
      } else {
        src.connect(gain).connect(this.bus!);
      }

      const now = ctx.currentTime;
      let when = now;
      let into = 0;
      let contact = now + lead / 1000 / rate;
      if (hasExplicitAt) {
        const ahead = (at - performance.now()) / 1000;
        // Start planned landings early by the output path's latency, capped at 60 ms.
        const latency = (ctx.baseLatency || 0) + (ctx.outputLatency || 0);
        const late = ahead > 0.02 ? Math.min(0.06, latency) : 0;
        const moment = now + ahead - late;
        when = moment - lead / 1000 / rate;
        if (when < now) {
          into = Math.min((now - when) * rate, Math.max(0, lead - 3) / 1000);
          when = now;
        }
        contact = Math.max(moment, when + (lead / 1000 - into) / rate);
      }

      const endAt = when + Math.max(0, buffer.duration - into) / rate;
      // Keep at most eight voices sounding at once by retiring the oldest overlapping one.
      const overlapping: Plan[] = [];
      for (const existingPlan of this.active) {
        if (existingPlan.endAt > when && existingPlan.startAt <= endAt) overlapping.push(existingPlan);
      }
      while (overlapping.length >= MAX_VOICES) {
        overlapping.shift()?.cancel();
      }

      if (into > 0.001) {
        gain.gain.setValueAtTime(0, when);
        gain.gain.linearRampToValueAtTime(targetGain, when + 0.002);
      } else {
        gain.gain.value = targetGain;
      }

      src.start(when, into);
      plan.src = src;
      plan.gain = gain;
      plan.contact = contact;
      plan.startAt = when;
      plan.endAt = endAt;
      this.active.add(plan);
      src.onended = () => {
        this.planned.delete(plan);
        this.active.delete(plan);
        this.touchRest();
      };
      this.touchRest();
    };

    if (ctx.state === 'running' && ctx.currentTime > 0) {
      start();
    } else {
      const wait = () => {
        if (plan.off) return;
        if (performance.now() - at > TOO_LATE) {
          this.planned.delete(plan);
          return;
        }
        if (ctx.state === 'running' && ctx.currentTime > 0) start();
        else window.setTimeout(wait, 8);
      };
      if (resuming) void resuming.then(wait);
      else wait();
    }

    plan.cancel = () => {
      plan.off = true;
      if (plan.buzzTimer !== undefined) {
        window.clearTimeout(plan.buzzTimer);
        plan.buzzTimer = undefined;
      }
      if (!plan.src) {
        this.planned.delete(plan);
        this.active.delete(plan);
        return;
      }
      if (!this.planned.has(plan) && !this.active.has(plan)) return;
      this.planned.delete(plan);
      this.active.delete(plan);
      const t = ctx.currentTime;
      plan.gain!.gain.cancelScheduledValues(t);
      plan.gain!.gain.setTargetAtTime(0, t, 0.006);
      try {
        plan.src.stop(t + 0.04);
      } catch {
        // Already ended.
      }
    };

    return plan.cancel;
  }
}
