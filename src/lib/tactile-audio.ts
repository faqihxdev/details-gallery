type SoundVoice = 'keycap' | 'toggle' | 'like-on' | 'like-off' | 'detent';

const STORAGE_KEY = 'dg-tactile-sound';

class HardwareAudioSynth {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;

  constructor() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'off') this.enabled = false;
    } catch {
      // Ignore storage restrictions.
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(next: boolean): void {
    this.enabled = next;
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // Ignore storage restrictions.
    }
    if (next) this.play('toggle');
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.015);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  play(voice: SoundVoice): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const jitter = 0.96 + Math.random() * 0.08;

    const master = ctx.createGain();
    master.gain.setValueAtTime(1, now);
    master.connect(ctx.destination);

    if (voice === 'detent') {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400 * jitter, now);
      bp.Q.setValueAtTime(4.2, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.065, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.006);
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(now);
      src.stop(now + 0.008);
      return;
    }

    if (voice === 'toggle') {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(215 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.026);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(860 * jitter, now);
      bp.Q.setValueAtTime(2.4, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

      osc.connect(bp);
      bp.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.036);

      this.playSnap(ctx, master, now, 3200 * jitter, 0.055, 0.007);
      return;
    }

    if (voice === 'like-on' || voice === 'like-off') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const startFreq = (voice === 'like-on' ? 280 : 195) * jitter;
      const endFreq = (voice === 'like-on' ? 420 : 115) * jitter;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.024);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.036);

      this.playSnap(ctx, master, now, 3800 * jitter, 0.04, 0.006);
      return;
    }

    // Default: crisp molded hardware keycap press
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.015);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.13, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.02);

    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.024);

    this.playSnap(ctx, master, now, 3600 * jitter, 0.05, 0.007);
  }

  private playSnap(
    ctx: AudioContext,
    out: AudioNode,
    now: number,
    freq: number,
    gainLevel: number,
    duration: number,
  ): void {
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(freq, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(gainLevel, now);
    ng.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(out);
    noise.start(now);
    noise.stop(now + duration + 0.003);
  }
}

declare global {
  interface Window {
    __dgPrecisionInit?: boolean;
  }
}

export function initPrecisionHardware(): void {
  if (typeof window === 'undefined') return;
  if (window.__dgPrecisionInit) {
    syncSoundButtons();
    return;
  }
  window.__dgPrecisionInit = true;

  const synth = new HardwareAudioSynth();
  let lastRangeValue = '';

  function syncSoundButtons() {
    const enabled = synth.isEnabled();
    document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(enabled));
      btn.setAttribute('aria-label', enabled ? 'Mute hardware clicks' : 'Enable hardware clicks');
      const label = btn.querySelector('.fn-sound-label');
      if (label) label.textContent = enabled ? 'Sound on' : 'Sound off';
    });
  }

  // Delegated hardware click & toggle audio
  document.addEventListener('pointerdown', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    if (target.closest('[data-sound-toggle]')) return;

    const likeBtn = target.closest<HTMLButtonElement>('.like');
    if (likeBtn) {
      const pressed = likeBtn.getAttribute('aria-pressed') === 'true';
      synth.play(pressed ? 'like-off' : 'like-on');
      return;
    }

    if (target.closest('.switch, .control-check, .fn-spec-summary')) {
      synth.play('toggle');
      return;
    }

    if (
      target.closest(
        '.fn-module-card, .fn-brand-link, .fn-paddle, .sample, .save, .sub-item, .menu-item, .retry',
      )
    ) {
      synth.play('keycap');
    }
  });

  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    const soundBtn = target?.closest<HTMLButtonElement>('[data-sound-toggle]');
    if (!soundBtn) return;
    synth.setEnabled(!synth.isEnabled());
    syncSoundButtons();
  });

  // Rotary detent tick as the user drags the simulated network delay slider
  document.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement | null;
    if (!input || input.type !== 'range') return;
    if (input.value === lastRangeValue) return;
    lastRangeValue = input.value;
    synth.play('detent');
  });

  // Pointer-tracked overhead studio sheen on catalog cards (fine pointer + motion allowed)
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let rafId = 0;
  let pendingCard: HTMLElement | null = null;
  let pendingX = 50;
  let pendingY = 0;

  document.addEventListener(
    'pointermove',
    (e) => {
      if (!finePointer.matches || reducedMotion.matches) return;
      const target = e.target as HTMLElement | null;
      const card = target?.closest<HTMLElement>('.fn-module-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      pendingCard = card;
      pendingX = ((e.clientX - rect.left) / rect.width) * 100;
      pendingY = ((e.clientY - rect.top) / rect.height) * 100;
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (!pendingCard) return;
        pendingCard.style.setProperty('--mx', `${pendingX.toFixed(1)}%`);
        pendingCard.style.setProperty('--my', `${pendingY.toFixed(1)}%`);
      });
    },
    { passive: true },
  );

  document.addEventListener('astro:page-load', syncSoundButtons);
  syncSoundButtons();
}
