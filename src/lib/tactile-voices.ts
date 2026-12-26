/**
 * Cards and cloth, made with arithmetic, plus the playback engine that draws takes
 * while idle and schedules them on the audio clock with panning, variation, repeat
 * attenuation, polyphony capping and touch haptics.
 */

interface Take {
  x: Float32Array<ArrayBuffer>;
  lead: number;
}

export interface PlayOptions {
  /** When the moment happens, on performance.now()'s clock. Defaults to starting now. */
  at?: number;
  /** Offset in dB from the voice's own level. */
  level?: number;
  /** Above 1 is a bigger, lower object; below 1 is smaller and higher. */
  size?: number;
  /** Stereo position, -1 left to 1 right. Defaults to the target element's place on screen. */
  pan?: number;
}

export interface InternalPlayOptions extends PlayOptions {
  own?: boolean;
  touch?: boolean;
}

// Temporary compatibility table for deck.ts and pair.ts; deleted in part 2.
export type LegacyVoice =
  | 'card-flick'
  | 'card-riffle'
  | 'card-thwip'
  | 'card-thuck'
  | 'card-shimmer'
  | 'panel-open'
  | 'panel-close'
  | 'lift'
  | 'drop';

const LEGACY: Record<LegacyVoice, { voice: Voice; level?: number; size?: number; delay?: number } | null> = {
  'card-flick': { voice: 'edge', level: -3 },
  'card-riffle': { voice: 'fan', level: -4, size: 0.9 },
  'card-thwip': { voice: 'pick' },
  'card-thuck': { voice: 'land' },
  'card-shimmer': null,
  'panel-open': { voice: 'sheet', delay: 150 },
  'panel-close': { voice: 'tidy', delay: 118 },
  lift: { voice: 'ribbon' },
  drop: { voice: 'ribbon', size: 1.2, level: -3 },
};

interface Dice {
  (): number;
  in(lo: number, hi: number): number;
  some(v: number, share: number): number;
}

const db = (v: number): number => 10 ** (v / 20);

function dice(seed: number): Dice {
  let a = seed >>> 0;
  const next = (() => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Dice;
  next.in = (lo, hi) => lo + (hi - lo) * next();
  next.some = (v, share) => v * (1 + (next() * 2 - 1) * share);
  return next;
}

/** One second-order filter, run over a buffer in place. */
function filter(x: Float32Array, sr: number, type: 'high' | 'low', f: number, q = 0.707): void {
  const w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr;
  const c = Math.cos(w);
  const a = Math.sin(w) / (2 * q);
  const k = type === 'high' ? 1 + c : 1 - c;
  const a0 = 1 + a;
  const b0 = k / 2 / a0;
  const b1 = (type === 'high' ? -k : k) / a0;
  const a1 = (-2 * c) / a0;
  const a2 = (1 - a) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!;
    const y = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
}

function board(sr: number, ms: number, rand: Dice) {
  const x = new Float32Array(Math.ceil((ms / 1000) * sr));
  const at = (t: number) => Math.max(0, Math.round((t / 1000) * sr));

  /** Friction and air: noise between two pitches, shaped over its length (0 to 1). */
  const rub = (
    t: number,
    length: number,
    lo: number,
    hi: number,
    level: number,
    shape: (p: number) => number,
    grain = 0.5,
  ) => {
    const from = at(t);
    const n = Math.min(at(length), x.length - from);
    if (n < 8) return;
    const run = at(4);
    const y = new Float32Array(n + run);
    for (let i = 0; i < y.length; i++) y[i] = rand() * 2 - 1;
    filter(y, sr, 'high', lo);
    filter(y, sr, 'low', hi);
    let sum = 0;
    for (let i = run; i < y.length; i++) {
      const sample = y[i]!;
      sum += sample * sample;
    }
    const rms = Math.sqrt(sum / n);
    if (rms === 0) return;
    const g = db(level) / rms;
    let hold = 0;
    let want = 1;
    let rough = 1;
    for (let i = 0; i < n; i++) {
      if (--hold <= 0) {
        hold = Math.round(sr * rand.in(0.0004, 0.0035));
        want = Math.exp((rand() + rand() - 1) * 1.6 * grain);
      }
      rough += (want - rough) * 0.04;
      x[from + i]! += y[run + i]! * g * rough * shape(i / n);
    }
  };

  /** A contact: noise between two pitches, all there in `rise` ms and 20 dB down `fall` ms later. */
  const hit = (t: number, lo: number, hi: number, level: number, rise: number, fall: number) => {
    const span = rise + fall * 2.2;
    const up = rise / span;
    rub(
      t,
      span,
      lo,
      hi,
      level,
      (p) => {
        if (p < up) return 0.5 - 0.5 * Math.cos((Math.PI * p) / up);
        return 10 ** (-((p - up) * span) / fall) * Math.min(1, (1 - p) * 8);
      },
      0.15,
    );
  };

  /** Something that gives way and is still: a low knock, or one short note of the card's own stiffness. */
  const knock = (t: number, f: number, level: number, rise: number, fall: number) => {
    const from = at(t);
    const n = Math.min(at(rise + fall * 2.4), x.length - from);
    if (n <= 0) return;
    const phase = rand() * 0.9;
    const step = (2 * Math.PI * f) / sr;
    const up = Math.max(1, at(rise));
    const drop = 10 ** (-1 / Math.max(1, at(fall)));
    let g = db(level) * Math.SQRT2;
    for (let i = 0; i < n; i++) {
      if (i > up) g *= drop;
      const edge = i < up ? 0.5 - 0.5 * Math.cos((Math.PI * i) / up) : Math.min(1, (n - i) / 64);
      x[from + i]! += Math.sin(phase + step * i) * g * edge;
    }
  };

  return { x, rub, hit, knock };
}

/** Rises late, into what it leads to. */
const into = (power: number) => (p: number) => (p < 0.94 ? (p / 0.94) ** power : (1 - p) / 0.06);
/** Rises to a peak at `top` and dies away. */
const hump = (top: number, up = 1.3, down = 1.6) => (p: number) =>
  p < top ? (p / top) ** up : ((1 - p) / (1 - top)) ** down;

/** Each voice by what it is. `r` rolls its small differences. */
const VOICES = {
  /** One card comes to rest on the knit mat: a whisper into it, an edge, then the flat of the card. */
  land(sr: number, r: Dice): Take {
    const lead = 92;
    const { x, rub, hit, knock } = board(sr, lead + 130, r);
    const glide = r.in(34, 88);
    rub(lead - glide, glide + 3, r.some(1700, 0.2), r.some(8200, 0.2), r.in(-26, -19), into(r.in(1, 2.6)), 0.9);
    // Nearly always one edge touches first, and now and then well before the rest.
    if (r() < 0.85) {
      const edge = lead - (r() < 0.3 ? r.in(24, 46) : r.in(6, 22));
      const level = r.in(-18, -8);
      hit(edge, r.some(900, 0.2), r.some(5600, 0.2), level, 0.5, r.in(3, 6));
      knock(edge, r.some(210, 0.2), level - 2, 1, 10);
    }
    // One in three settles twice.
    if (r() < 0.33) hit(lead + r.in(9, 22), r.some(420, 0.2), r.some(2400, 0.25), r.in(-16, -11), 0.8, r.in(6, 11));
    hit(lead, r.some(520, 0.2), r.some(3300, 0.25), r.in(-12, -8), 0.7, r.in(6, 11));
    hit(lead, r.some(170, 0.15), r.some(820, 0.2), r.in(-6.5, -3.5), 1.6, r.in(17, 29));
    hit(lead, r.some(2600, 0.2), r.some(11500, 0.15), r.in(-23, -18), 0.25, r.in(1.6, 3.2));
    knock(lead, r.some(122, 0.14), r.in(-8.5, -5.5), 1.6, r.in(17, 26));
    rub(lead + 5, r.in(60, 100), r.some(900, 0.2), r.some(4200, 0.2), r.in(-37, -32), hump(0.12, 1, 2.2), 0.9);
    return { x, lead };
  },

  /** A card flicked face up off the thumb. */
  snap(sr: number, r: Dice): Take {
    const lead = 34;
    const { x, rub, hit, knock } = board(sr, lead + 90, r);
    const bend = r.in(18, 32);
    rub(lead - bend, bend + 1, r.some(1500, 0.2), r.some(7000, 0.2), r.in(-29, -24), into(2.2), 0.8);
    hit(lead, r.some(1100, 0.2), r.some(10500, 0.12), r.in(-4, -1), 0.35, r.in(2.4, 4.4));
    hit(lead, r.some(320, 0.2), r.some(1300, 0.2), r.in(-13, -9), 0.6, r.in(6, 10));
    const modes = [
      [1280, -11],
      [2350, -13],
      [3900, -17],
    ] as const;
    for (const [f, level] of modes) {
      knock(lead + r.in(0, 0.5), r.some(f, 0.14), level + r.in(-3, 2), 0.25, r.in(3.5, 7.5));
    }
    for (let k = 0, t = lead; k < 3; k++) {
      t += r.in(5, 15);
      hit(t, r.some(1600, 0.2), r.some(9000, 0.2), r.in(-27, -20) - k * 3, 0.3, r.in(1.5, 3.5));
    }
    rub(lead + 3, r.in(45, 70), r.some(1400, 0.2), r.some(6500, 0.2), r.in(-33, -28), hump(0.1, 1, 2), 0.8);
    return { x, lead };
  },

  /** A finger gets under a card's edge and has it. */
  pick(sr: number, r: Dice): Take {
    const lead = 16;
    const { x, rub, hit, knock } = board(sr, lead + 100, r);
    rub(0, lead, r.some(2200, 0.2), r.some(8500, 0.2), r.in(-17, -13), into(1.4), 1);
    hit(lead, r.some(1500, 0.2), r.some(8000, 0.2), r.in(-7, -3), 0.3, r.in(2, 3.6));
    hit(lead, r.some(260, 0.2), r.some(1000, 0.2), r.in(-12, -8), 1, r.in(7, 11));
    knock(lead, r.some(1750, 0.15), r.in(-20, -15), 0.3, r.in(3, 6));
    rub(lead + 4, r.in(55, 80), r.some(1300, 0.2), r.some(5200, 0.2), r.in(-23, -18), hump(0.25, 1, 1.8), 0.7);
    return { x, lead };
  },

  /** A pair swept off the mat: it gathers speed, and is gone. */
  sweep(sr: number, r: Dice): Take {
    const lead = 0;
    const { x, rub } = board(sr, 390, r);
    const length = r.in(320, 350);
    rub(0, length, r.some(1500, 0.15), r.some(6000, 0.15), -4, hump(r.in(0.78, 0.88), 1.5, 1.4), 0.8);
    rub(r.in(20, 40), length - 30, r.some(380, 0.2), r.some(1500, 0.2), r.in(-12, -9), hump(0.8, 1.6, 1.5), 0.9);
    return { x, lead };
  },

  /** Cards running past each other's edges, as a hand is fanned out or closed. */
  fan(sr: number, r: Dice): Take {
    const lead = 0;
    const length = r.in(250, 310);
    const { x, rub, hit } = board(sr, length + 90, r);
    const n = Math.round(r.in(9, 13));
    let t = r.in(2, 8);
    const gap = length / n;
    for (let k = 0; k < n; k++) {
      const p = k / (n - 1);
      const level = -9 - 9 * (2 * p - 0.8) ** 2 + r.in(-5, 3);
      hit(t, r.some(1300, 0.25), r.some(6800, 0.25), level, 0.3, r.in(2, 4.5));
      hit(t, r.some(330, 0.2), r.some(1100, 0.25), level - r.in(1, 5), 0.7, r.in(5, 9));
      t += gap * r.in(0.62, 1.38) * (0.82 + 0.36 * p);
    }
    rub(0, length + 30, r.some(1500, 0.2), r.some(5600, 0.2), r.in(-24, -20), hump(0.4, 0.8, 1.3), 0.9);
    return { x, lead };
  },

  /** One card's edge slips past another. */
  edge(sr: number, r: Dice): Take {
    const lead = 0;
    const { x, hit, rub } = board(sr, 60, r);
    hit(0, r.some(1300, 0.25), r.some(6400, 0.25), r.in(-7, -4), 0.3, r.in(2, 4.2));
    hit(0, r.some(330, 0.2), r.some(1100, 0.25), r.in(-11, -7), 0.7, r.in(5, 9));
    if (r() < 0.6) hit(r.in(5, 13), r.some(1500, 0.25), r.some(6000, 0.25), r.in(-19, -13), 0.3, r.in(1.6, 3.4));
    rub(1, r.in(26, 44), r.some(1500, 0.2), r.some(5200, 0.2), r.in(-26, -21), hump(0.15, 1, 1.8), 0.9);
    return { x, lead };
  },

  /** A sheet of paper slid out on to the mat. */
  sheet(sr: number, r: Dice): Take {
    const lead = 128;
    const { x, rub, hit, knock } = board(sr, lead + 110, r);
    rub(0, lead + 34, r.some(1100, 0.15), r.some(5200, 0.15), r.in(-9, -6), hump(r.in(0.26, 0.4), 1, 1.7), 1);
    for (let k = 0, t = r.in(18, 40); k < 3; k++, t += r.in(16, 42)) {
      hit(t, r.some(1500, 0.25), r.some(5200, 0.3), r.in(-19, -12), 0.4, r.in(1.6, 4.5));
    }
    hit(lead, r.some(240, 0.2), r.some(1300, 0.2), r.in(-11, -8), 2.4, r.in(16, 26));
    knock(lead, r.some(128, 0.12), r.in(-13, -9), 2, 20);
    return { x, lead };
  },

  /** The sheet drawn back: shorter, and its edge taps as it stops. */
  tidy(sr: number, r: Dice): Take {
    const lead = 104;
    const { x, rub, hit } = board(sr, lead + 80, r);
    rub(0, lead + 8, r.some(1000, 0.15), r.some(4600, 0.15), r.in(-9, -6), hump(r.in(0.5, 0.66), 1.2, 1.2), 1);
    for (let k = 0, t = r.in(20, 40); k < 2; k++, t += r.in(18, 40)) {
      hit(t, r.some(1500, 0.25), r.some(5000, 0.3), r.in(-20, -14), 0.4, r.in(1.6, 4));
    }
    hit(lead, r.some(700, 0.2), r.some(3400, 0.2), r.in(-13, -9), 0.7, r.in(4, 7));
    hit(lead, r.some(200, 0.2), r.some(900, 0.2), r.in(-10, -7), 1.4, r.in(12, 18));
    return { x, lead };
  },

  /** A cloth ribbon drawn through the fingers. No click: there is nothing hard in it. */
  ribbon(sr: number, r: Dice): Take {
    const lead = 0;
    const { x, rub } = board(sr, 150, r);
    const length = r.in(88, 118);
    rub(0, length, r.some(480, 0.2), r.some(2500, 0.2), -4, hump(r.in(0.3, 0.45), 0.9, 1.3), 1.25);
    rub(length * 0.3, length * 0.8, r.some(1700, 0.2), r.some(5200, 0.2), r.in(-18, -14), hump(0.3, 1, 1.6), 1);
    return { x, lead };
  },

  /** A small soft thing tucked in where it is kept. */
  tuck(sr: number, r: Dice): Take {
    const lead = 10;
    const { x, rub, hit, knock } = board(sr, lead + 70, r);
    rub(0, lead + 2, 900, r.some(3600, 0.2), r.in(-20, -16), into(1.5), 0.8);
    hit(lead, r.some(330, 0.2), r.some(1700, 0.2), r.in(-6, -3), 1.2, r.in(9, 14));
    knock(lead, r.some(205, 0.14), r.in(-9, -6), 1.4, r.in(11, 16));
    return { x, lead };
  },

  /** A fingertip on a stiff card: the site's own keys. */
  press(sr: number, r: Dice): Take {
    const lead = 0;
    const { x, hit, knock } = board(sr, 60, r);
    hit(0, r.some(1100, 0.2), r.some(4300, 0.2), r.in(-11, -7), 0.5, r.in(2.4, 4));
    hit(0, r.some(260, 0.15), r.some(1050, 0.2), r.in(-6, -3), 1, r.in(7, 11));
    knock(0, r.some(168, 0.1), r.in(-6, -3), 1.2, r.in(11, 16));
    return { x, lead };
  },

  release(sr: number, r: Dice): Take {
    const lead = 0;
    const { x, hit } = board(sr, 40, r);
    hit(0, r.some(1500, 0.2), r.some(5600, 0.2), r.in(-9, -5), 0.4, r.in(1.8, 3));
    hit(0, r.some(420, 0.2), r.some(1400, 0.2), r.in(-10, -6), 0.8, r.in(4, 7));
    return { x, lead };
  },

  /** A small latch: the thumb runs along its slot and stops. */
  latch(sr: number, r: Dice): Take {
    const lead = 118;
    const { x, rub, hit, knock } = board(sr, lead + 60, r);
    rub(6, lead - 6, r.some(1300, 0.15), r.some(4200, 0.15), r.in(-23, -19), hump(0.45, 1, 1), 0.5);
    hit(lead, r.some(1500, 0.15), r.some(6000, 0.15), r.in(-7, -4), 0.3, r.in(2.2, 3.6));
    hit(lead, r.some(300, 0.15), r.some(1200, 0.15), r.in(-7, -4), 0.8, r.in(7, 10));
    knock(lead, r.some(205, 0.08), r.in(-8, -5), 1, r.in(11, 15));
    knock(lead, r.some(1480, 0.08), r.in(-19, -15), 0.3, r.in(4, 7));
    return { x, lead };
  },

  /** One notch of a slider, or a small mark going in. */
  notch(sr: number, r: Dice): Take {
    const lead = 0;
    const { x, hit } = board(sr, 30, r);
    hit(0, r.some(1500, 0.2), r.some(5200, 0.2), r.in(-6, -3), 0.3, r.in(1.8, 3));
    hit(0, r.some(420, 0.2), r.some(1300, 0.2), r.in(-11, -7), 0.6, r.in(4, 6));
    return { x, lead };
  },

  /** Nothing there to press: a finger on bare cloth. */
  dud(sr: number, r: Dice): Take {
    const lead = 0;
    const { x, hit, knock } = board(sr, 110, r);
    hit(0, r.some(190, 0.15), r.some(900, 0.15), r.in(-6, -3), 2.6, r.in(24, 34));
    knock(0, r.some(112, 0.1), r.in(-7, -4), 2.4, r.in(20, 28));
    return { x, lead };
  },
} as const;

export type Voice = keyof typeof VOICES;

/** How loud each voice is against one card landing on its page, in dB (A-weighted, 125 ms). */
const LEVELS: Record<Voice, number> = {
  land: 0,
  snap: -5,
  pick: -8,
  sweep: -9,
  fan: -5,
  edge: -13,
  sheet: -5,
  tidy: -7,
  ribbon: -8,
  tuck: -8,
  press: -9,
  release: -15,
  latch: -8,
  notch: -14,
  dud: -10,
};

/** What brings each voice, as drawn, to the loudness of one landing: -34 dBA with 125 ms averaging. */
const TRIM: Record<Voice, number> = {
  land: -14.6,
  snap: -12.2,
  pick: -11.8,
  sweep: -29.6,
  fan: -14.1,
  edge: -10.0,
  sheet: -23.8,
  tidy: -23.6,
  ribbon: -28.1,
  tuck: -13.8,
  press: -12.2,
  release: -8.7,
  latch: -13.3,
  notch: -8.9,
  dud: -15.1,
};

/** Voices shown on /design-language, kept beside the synth so the page cannot drift. */
export const VOICE_SAMPLES: readonly { voice: Voice; label: string }[] = [
  { voice: 'land', label: 'Card lands' },
  { voice: 'snap', label: 'Card turns' },
  { voice: 'pick', label: 'Card picked up' },
  { voice: 'sweep', label: 'Pair swept away' },
  { voice: 'fan', label: 'Hand fanned' },
  { voice: 'edge', label: 'Card edge' },
  { voice: 'sheet', label: 'Notes open' },
  { voice: 'tidy', label: 'Notes close' },
  { voice: 'ribbon', label: 'Bookmark' },
  { voice: 'tuck', label: 'Tuck' },
  { voice: 'press', label: 'Press' },
  { voice: 'release', label: 'Release' },
  { voice: 'latch', label: 'Switch' },
  { voice: 'notch', label: 'Notch' },
  { voice: 'dud', label: 'Miss' },
];

const TAKES = 6;
/** A sound more than this late, in ms, is left out. */
const TOO_LATE = 70;
const MAX_VOICES = 8;
const REST_MS = 5_000;
const REPEAT_WINDOW = 20_000;
const REPEAT_STEP = 1.5;
const REPEAT_MAX = 6;
const LAND_BURST_MS = 350;

/** Interactive voices first so the earliest idle moments cover presses and landings. */
const DRAW_ORDER: readonly Voice[] = [
  'press',
  'release',
  'pick',
  'land',
  'latch',
  'sheet',
  'tidy',
  'notch',
  'dud',
  'tuck',
  'ribbon',
  'snap',
  'sweep',
  'fan',
  'edge',
];

/** Haptics tied to the voice for touch with Sound on, in ms. */
const BUZZ: Partial<Record<Voice, number>> = {
  press: 8,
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

interface StoredTake {
  buffer?: AudioBuffer;
  raw?: Float32Array<ArrayBuffer>;
  sr: number;
  lead: number;
}

const toBuffer = (x: Float32Array<ArrayBuffer>, sr: number, ctx?: AudioContext | null): AudioBuffer | null => {
  if (typeof AudioBuffer === 'function') {
    try {
      const buffer = new AudioBuffer({ length: x.length, numberOfChannels: 1, sampleRate: sr });
      buffer.copyToChannel(x, 0);
      return buffer;
    } catch {
      // Fall back to ctx.createBuffer where the AudioBuffer constructor is not supported.
    }
  }
  if (!ctx) return null;
  const buffer = ctx.createBuffer(1, x.length, sr);
  buffer.copyToChannel(x, 0);
  return buffer;
};

interface Plan {
  off: boolean;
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
  private takes = new Map<Voice, StoredTake[]>();
  private order = new Map<Voice, { left: number[]; last?: number }>();
  private planned = new Set<Plan>();
  private active = new Set<Plan>();
  private recent = new Map<Voice, number[]>();
  private lastLandBurst = -Infinity;
  private seed = (Math.random() * 2 ** 32) >>> 0;
  private restTimer = 0;
  private drawCursor = 0;
  private idleDeadline = 0;
  private idleHandle = 0;
  private idleIsTimer = false;

  hasMoreToDraw(): boolean {
    return this.drawCursor < DRAW_ORDER.length * TAKES;
  }

  stopWarming(): void {
    if (!this.idleHandle) return;
    if (this.idleIsTimer) window.clearTimeout(this.idleHandle);
    else window.cancelIdleCallback?.(this.idleHandle);
    this.idleHandle = 0;
  }

  /** Draws one take per idle slice, bounded by a single 6 s deadline. */
  startWarming(canRun: () => boolean, fresh = true): void {
    if (this.idleHandle || !canRun() || !this.hasMoreToDraw()) return;
    if (fresh) this.idleDeadline = performance.now() + 6000;
    const step = () => {
      if (!canRun()) return;
      if (this.drawOne()) this.startWarming(canRun, false);
    };
    if (typeof window.requestIdleCallback !== 'function') {
      this.idleIsTimer = true;
      this.idleHandle = window.setTimeout(() => {
        this.idleHandle = 0;
        step();
      }, 50);
      return;
    }
    this.idleIsTimer = false;
    const remaining = Math.max(50, this.idleDeadline - performance.now());
    this.idleHandle = window.requestIdleCallback(
      (deadline) => {
        this.idleHandle = 0;
        if (!canRun()) return;
        if (deadline.didTimeout || deadline.timeRemaining() >= 8 || performance.now() >= this.idleDeadline) step();
        else this.startWarming(canRun, false);
      },
      { timeout: remaining },
    );
  }

  /** Resolves legacy deck.ts / pair.ts voice names until part 2 removes them. */
  playAny(
    voice: Voice | LegacyVoice,
    opts: InternalPlayOptions,
    isEnabled: () => boolean,
    existing: AudioContext | null,
    target: Element | null,
    reducedMotion: boolean,
  ): () => void {
    if (voice in LEGACY) {
      const mapped = LEGACY[voice as LegacyVoice];
      if (!mapped) return noop;
      const at =
        mapped.delay !== undefined ? performance.now() + (reducedMotion ? 0 : mapped.delay) : opts.at;
      const cancelMain = this.play(
        mapped.voice,
        {
          ...opts,
          at,
          level: (mapped.level ?? 0) + (opts.level ?? 0),
          size: opts.size ?? mapped.size ?? 1,
        },
        isEnabled,
        existing,
      );
      const cancelTuck =
        voice === 'lift' && target && !reducedMotion ? this.planDeckBookmarkTuck(target, opts, isEnabled, existing) : null;
      return cancelTuck
        ? () => {
            cancelMain();
            cancelTuck();
          }
        : cancelMain;
    }
    return this.play(voice as Voice, opts, isEnabled, existing);
  }

  private planDeckBookmarkTuck(
    target: Element,
    opts: InternalPlayOptions,
    isEnabled: () => boolean,
    existing: AudioContext | null,
  ): (() => void) | null {
    if (!target.matches('.pm-mark, .pm-mobile-mark')) return null;
    const slug = (target as HTMLElement).dataset.mark;
    const slot = slug ? document.getElementById(`card-${slug}`) : target.closest('.pm-slot');
    const ribbon = slot?.querySelector<HTMLElement>('.pm-ribbon');
    const marksPill = document.querySelector<HTMLElement>('.pm-pill[data-cat="Bookmarked"]');
    if (!ribbon || !marksPill) return null;
    const from = ribbon.getBoundingClientRect();
    const pill = marksPill.getBoundingClientRect();
    const row = (marksPill.closest<HTMLElement>('[data-pm-scroll]') ?? marksPill.parentElement)?.getBoundingClientRect();
    if (!row) return null;
    const fx = from.left + from.width / 2;
    const fy = from.top + from.height / 2;
    const px = Math.min(row.right - 12, Math.max(row.left + 12, pill.left + pill.width / 2));
    const duration = Math.min(640, Math.max(380, Math.hypot(px - fx, pill.top + pill.height / 2 - fy) * 0.5 + 300));
    return this.play(
      'tuck',
      {
        at: performance.now() + duration,
        pan: (px / Math.max(1, window.innerWidth) - 0.5) * 0.7,
        touch: opts.touch,
      },
      isEnabled,
      existing,
    );
  }

  /** Attaches an already-opened AudioContext (from a gesture) or opens one on demand. */
  attach(existing?: AudioContext | null): AudioContext | null {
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

  /** Draws one take in round-robin order without opening an AudioContext. Returns true while more takes remain. */
  drawOne(): boolean {
    const total = DRAW_ORDER.length * TAKES;
    while (this.drawCursor < total) {
      const round = Math.floor(this.drawCursor / DRAW_ORDER.length);
      const voice = DRAW_ORDER[this.drawCursor % DRAW_ORDER.length]!;
      this.drawCursor++;
      const have = this.takes.get(voice) ?? [];
      if (have.length > round) continue;
      have.push(this.make(voice, this.ctx));
      this.takes.set(voice, have);
      return this.drawCursor < total;
    }
    return false;
  }

  private make(voice: Voice, ctx?: AudioContext | null): StoredTake {
    const sr = ctx?.sampleRate ?? 48000;
    const { x, lead } = VOICES[voice](sr, dice(this.seed++));
    const buffer = toBuffer(x, sr, ctx);
    return buffer ? { buffer, sr, lead } : { raw: x, sr, lead };
  }

  /** Shuffled order per voice, never the same take twice running. */
  private next(ctx: AudioContext, voice: Voice): { buffer: AudioBuffer; lead: number } {
    let have = this.takes.get(voice);
    if (!have?.length) {
      have = [this.make(voice, ctx)];
      this.takes.set(voice, have);
    }
    let state = this.order.get(voice);
    if (!state) {
      state = { left: [] };
      this.order.set(voice, state);
    }
    if (!state.left.length) {
      const last = state.last;
      const nextOrder = have.map((_, i) => i).sort(() => Math.random() - 0.5);
      if (nextOrder.length > 1 && nextOrder.at(-1) === last) nextOrder.reverse();
      state.left = nextOrder;
    }
    const index = state.left.pop()!;
    state.last = index;
    const take = have[index]!;
    if (!take.buffer && take.raw) {
      take.buffer = toBuffer(take.raw, take.sr, ctx)!;
      take.raw = undefined;
    }
    return { buffer: take.buffer!, lead: take.lead };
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

  /** Cancels everything still to come: tab hidden, page left, or muted. */
  hush(): void {
    const now = this.ctx?.currentTime ?? 0;
    for (const plan of Array.from(this.planned)) {
      if (plan.contact > now) plan.cancel();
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

    const plan: Plan = { off: false, contact: Infinity, startAt: Infinity, endAt: 0, cancel: noop };
    this.planned.add(plan);

    const buzzMs = opts.touch ? BUZZ[voice] : undefined;
    if (buzzMs && level > -5) {
      const waitMs = hasExplicitAt ? at - requestedAt : voice === 'land' ? 92 : voice === 'latch' ? 118 : 0;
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
      const { buffer, lead } = this.next(ctx, voice);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const rate = (0.95 + Math.random() * 0.1) / size;
      src.playbackRate.value = rate;

      const penalty = this.oftenPenalty(voice, hasExplicitAt ? at : performance.now());
      const targetGain = 10 ** ((LEVELS[voice] + TRIM[voice] + level + penalty + (Math.random() * 3 - 1.5)) / 20);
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
