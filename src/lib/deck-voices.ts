/**
 * The voices of the deck itself, made rather than recorded: a tick for each card dealt, a run
 * of them for a riffle, and a soft stop. The turned hand mixes them with the recorded cards.
 */

/** In the order they are made. Lengths are in milliseconds. */
export const MADE_VOICES = [
  { voice: 'deal', label: 'Card dealt', length: 30 },
  { voice: 'riffle', label: 'Deck riffled', length: 230 },
  { voice: 'rest', label: 'Deck at rest', length: 105 },
  { voice: 'deal-press', label: 'Deal, press', length: 36 },
  { voice: 'deal-release', label: 'Deal, release', length: 26 },
  { voice: 'turn', label: 'Hand turned', length: 360 },
  { voice: 'turn-press', label: 'Turn, press', length: 60 },
  { voice: 'turn-release', label: 'Turn, release', length: 40 },
] as const;

export type MadeVoice = (typeof MADE_VOICES)[number]['voice'];

const TAKES = 3;
const RATE = 44100;
/** Every take is stored at four times its playback amplitude, like the recordings. */
const STORED = 4;
const GAP = 0.02;

const gainOf = (db: number): number => 10 ** (db / 20);

/** Three takes of each made voice. `cut` gives a take of a recorded one, to mix in. */
export async function makeVoices(
  cut: (voice: 'fan' | 'press' | 'release', take: number) => AudioBuffer,
): Promise<Map<MadeVoice, AudioBuffer[]>> {
  const total = MADE_VOICES.reduce((sum, { length }) => sum + TAKES * (length / 1000 + GAP), 0);
  const ctx = new OfflineAudioContext(1, Math.ceil(total * RATE), RATE);

  const out = ctx.createGain();
  out.gain.value = STORED;
  out.connect(ctx.destination);

  // Rolls off the fizz, so a tick reads as card and not as static.
  const body = ctx.createBiquadFilter();
  body.type = 'lowpass';
  body.frequency.value = 7200;
  body.Q.value = 0.4;
  const plain = ctx.createGain();
  plain.gain.value = 1.3;
  plain.connect(body).connect(out);

  // The same with most of its thump taken out, to lie over a recorded card.
  const light = ctx.createGain();
  light.gain.value = 0.8;
  const shelf = ctx.createBiquadFilter();
  shelf.type = 'lowshelf';
  shelf.frequency.value = 320;
  shelf.gain.value = -12;
  light.connect(shelf).connect(plain);

  const noise = ctx.createBuffer(1, Math.floor(RATE * 0.3), RATE);
  const hiss = noise.getChannelData(0);
  for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1;

  let bus: AudioNode = plain;

  const envelope = (at: number, gain: number, rise: number, decay: number): GainNode => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    g.connect(bus);
    return g;
  };
  // Band-limited noise loses level with its bandwidth. This keeps a gain near the peak that is heard.
  const bandGain = (freq: number, q: number) => Math.min(8, 1 / (1.45 * Math.sqrt(freq / (q * (RATE / 2)))));

  /** The low bottom-out of a part reaching its stop. */
  const thump = (at: number, from: number, to: number, gain: number, decay: number) => {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + decay * 0.8);
    osc.connect(envelope(at, gain, 0.0015, decay));
    osc.start(at);
    osc.stop(at + decay + 0.01);
  };
  /** The short, broad contact. */
  const tick = (at: number, freq: number, q: number, gain: number, decay: number) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = freq;
    band.Q.value = q;
    src.connect(band).connect(envelope(at, gain * bandGain(freq, q), 0.0008, decay));
    src.start(at, Math.random() * 0.2);
    src.stop(at + decay + 0.01);
  };
  /** One damped note of the card itself. */
  const ring = (at: number, freq: number, gain: number, decay: number, glideTo?: number) => {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(freq, at);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, at + decay * 0.7);
    osc.connect(envelope(at, gain, 0.001, decay));
    osc.start(at);
    osc.stop(at + decay + 0.01);
  };
  const slide = (at: number, freq: number, gain: number, length: number) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(freq * 0.8, at);
    band.frequency.linearRampToValueAtTime(freq * 1.25, at + length);
    band.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain * bandGain(freq, 0.9), at + length * 0.55);
    g.gain.linearRampToValueAtTime(0.0001, at + length);
    src.connect(band).connect(g).connect(bus);
    src.start(at, Math.random() * 0.2);
    src.stop(at + length + 0.01);
  };
  /** A recorded take, already stored loud. */
  const recorded = (at: number, buffer: AudioBuffer, db: number, size = 1) => {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = 1 / size;
    const g = ctx.createGain();
    g.gain.value = gainOf(db);
    src.connect(g).connect(ctx.destination);
    src.start(at);
  };

  const riffle = (at: number) => {
    for (let k = 0; k < 6; k++) {
      const f = 1950 + k * 210;
      tick(at + k * 0.022, f, 2.3, 0.085, 0.013);
      ring(at + k * 0.022, f * 0.48, 0.012, 0.014, f * 0.36);
    }
    thump(at + 0.15, 160, 62, 0.14, 0.065);
  };
  const press = (at: number) => {
    thump(at, 190, 72, 0.17, 0.024);
    tick(at, 2900, 1.1, 0.085, 0.005);
    ring(at, 1180, 0.022, 0.016);
  };
  const release = (at: number) => {
    tick(at, 4300, 1.4, 0.04, 0.004);
    ring(at, 1760, 0.012, 0.011);
    thump(at, 260, 150, 0.03, 0.012);
  };

  const make: Record<MadeVoice, (at: number, take: number) => void> = {
    deal: (at) => {
      tick(at, 2250, 2.4, 0.11, 0.014);
      tick(at, 5600, 0.9, 0.035, 0.008);
      ring(at, 1125, 0.016, 0.016, 855);
    },
    riffle,
    rest: (at) => {
      thump(at, 172, 60, 0.24, 0.09);
      slide(at, 760, 0.045, 0.055);
      tick(at, 2500, 1.8, 0.04, 0.01);
    },
    'deal-press': press,
    'deal-release': release,
    turn: (at, take) => {
      bus = light;
      riffle(at);
      recorded(at, cut('fan', take), 1, 0.9);
    },
    'turn-press': (at, take) => {
      bus = light;
      press(at);
      recorded(at, cut('press', take), 5);
    },
    'turn-release': (at, take) => {
      bus = light;
      release(at);
      recorded(at, cut('release', take), 5);
    },
  };

  const places: { voice: MadeVoice; from: number; frames: number }[] = [];
  let at = 0;
  for (const { voice, length } of MADE_VOICES) {
    for (let take = 0; take < TAKES; take++) {
      bus = plain;
      make[voice](at, take);
      places.push({ voice, from: Math.round(at * RATE), frames: Math.round((length / 1000) * RATE) });
      at += length / 1000 + GAP;
    }
  }

  const samples = (await ctx.startRendering()).getChannelData(0);
  const made = new Map<MadeVoice, AudioBuffer[]>();
  for (const { voice, from, frames } of places) {
    const buffer = new AudioBuffer({ length: frames, numberOfChannels: 1, sampleRate: RATE });
    buffer.copyToChannel(samples.subarray(from, from + frames), 0);
    made.set(voice, [...(made.get(voice) ?? []), buffer]);
  }
  return made;
}
