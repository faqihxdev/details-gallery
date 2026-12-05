<script lang="ts">
  import { onDestroy } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { easeInOut, isSettled, stepSpring, TWEEN_MS, type Body } from './spring';

  interface Props {
    mode: 'locked' | 'spring';
    /** Playback rate: 1 is real time, 0.25 is quarter speed. */
    speed: number;
    showTrace?: boolean;
  }

  /** The shutter is this share of the rail wide, and travels across the rest. */
  const SHUTTER_SHARE = 0.46;
  const PLOT = { points: 140, height: 30, inset: 3 };

  let { mode, speed, showTrace = false }: Props = $props();

  let railEl: HTMLDivElement | undefined = $state();
  let shutterEl: HTMLDivElement | undefined = $state();
  let keyEl: HTMLButtonElement | undefined = $state();
  let plotEl: SVGPolylineElement | undefined = $state();

  let open = $state(false);
  let moving = $state(false);
  let velocity = $state(0);
  let count = $state(0);
  let statusText = $state('');
  let statusState = $state<'hit' | 'miss' | null>(null);

  const body: Body = { x: 0, v: 0 };
  const trace: number[] = new Array(PLOT.points).fill(0);
  let target = 0;
  let tweenFrom = 0;
  let tweenTime = 1;
  let travel = 0;
  let frame = 0;
  let lastFrameAt = 0;

  const isSpring = $derived(mode === 'spring');

  const plotY = (x: number) => PLOT.height - PLOT.inset - x * (PLOT.height - PLOT.inset * 2);

  const TRAVEL_RATIO = ((1 - SHUTTER_SHARE) / SHUTTER_SHARE) * 100;

  function render() {
    if (shutterEl) {
      shutterEl.style.transform = `translateX(${(body.x * TRAVEL_RATIO).toFixed(3)}%)`;
    }
    if (!plotEl) return;
    trace.push(body.x);
    trace.shift();
    plotEl.setAttribute('points', trace.map((x, i) => `${i},${plotY(x).toFixed(2)}`).join(' '));
  }

  function step(now: number) {
    // The cap stops a background tab from landing the panel in one giant step.
    const seconds = (Math.min(now - lastFrameAt, 64) / 1000) * speed;
    lastFrameAt = now;

    let done: boolean;
    if (isSpring) {
      stepSpring(body, target, seconds);
      done = isSettled(body, target);
    } else {
      tweenTime = Math.min(1, tweenTime + (seconds * 1000) / TWEEN_MS);
      const next = tweenFrom + (target - tweenFrom) * easeInOut(tweenTime);
      body.v = seconds > 0 ? (next - body.x) / seconds : 0;
      body.x = next;
      done = tweenTime >= 1;
    }
    if (done) {
      body.x = target;
      body.v = 0;
    }

    render();
    velocity = Math.round((body.v * speed * travel) / 10) * 10;

    if (done) {
      frame = 0;
      moving = false;
      if (shutterEl) playTactile(shutterEl, 'drop', 0.55);
      return;
    }
    frame = requestAnimationFrame(step);
  }

  function start() {
    if (frame) return;
    travel = (railEl?.clientWidth ?? 0) * (1 - SHUTTER_SHARE);
    moving = true;
    lastFrameAt = performance.now();
    frame = requestAnimationFrame(step);
  }

  function toggle() {
    if (prefersReducedMotion.current) {
      open = !open;
      target = open ? 1 : 0;
      body.x = target;
      body.v = 0;
      render();
      statusState = null;
      statusText = 'Reduced motion is on, so the panel moves at once.';
      return;
    }

    const at = Math.round(body.x * 100);
    if (moving && !isSpring) {
      count += 1;
      statusState = 'miss';
      statusText = `Press ignored at ${at}%. Locked until it stops.`;
      if (keyEl) playTactile(keyEl, 'miss');
      return;
    }
    if (moving) {
      count += 1;
      statusState = 'hit';
      statusText = `Reversed at ${at}% without stopping.`;
      if (keyEl) playTactile(keyEl, 'detent', 0.9);
    }

    open = !open;
    target = open ? 1 : 0;
    tweenFrom = body.x;
    tweenTime = 0;
    start();
  }

  onDestroy(() => {
    if (frame) cancelAnimationFrame(frame);
  });
</script>

<div class="stage" aria-hidden="true">
  <div class="rail" style:--share={SHUTTER_SHARE} bind:this={railEl}>
    <div class="window">
      <span class="window-lens"></span>
      <span class="window-lens"></span>
      <span class="window-lens"></span>
    </div>
    <div class="shutter" bind:this={shutterEl}>
      <span class="shutter-grip"></span>
    </div>
  </div>
</div>

{#if isSpring}
  <div class="gauge" class:is-off={!showTrace}>
    <span class="gauge-led" class:is-lit={moving}></span>
    <svg
      class="plot"
      viewBox={`0 0 ${PLOT.points - 1} ${PLOT.height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <line class="plot-rule" x1="0" x2={PLOT.points - 1} y1={plotY(1)} y2={plotY(1)} />
      <line class="plot-rule" x1="0" x2={PLOT.points - 1} y1={plotY(0)} y2={plotY(0)} />
      <polyline
        class="plot-line"
        points={`0,${plotY(0)} ${PLOT.points - 1},${plotY(0)}`}
        bind:this={plotEl}
      />
    </svg>
    <span class="gauge-value">{velocity > 0 ? '+' : ''}{velocity} px/s</span>
  </div>
{:else}
  <div class="gauge-gap" aria-hidden="true"></div>
{/if}

<div class="deck">
  <button
    type="button"
    class="key shutter-key"
    aria-label={isSpring ? 'Toggle panel, interruptible' : 'Toggle panel, locked'}
    aria-pressed={open}
    bind:this={keyEl}
    onclick={toggle}
  >
    <span class="key-lamp" aria-hidden="true"></span>
    Toggle
  </button>

  <p class="tally">
    <span class="tally-item">
      {isSpring ? 'Reversals' : 'Ignored clicks'}
      <span class="readout">{count}</span>
    </span>
  </p>
</div>

<p
  class="status"
  class:is-hit={statusState === 'hit'}
  class:is-miss={statusState === 'miss'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {statusText || 'Press Toggle twice quickly while the panel is moving.'}
</p>
<p class="vh" aria-live="polite">{statusText}</p>

<style>
  /* A milled channel. The window on its floor is uncovered as the shutter
     slides to the far stop. */
  .stage {
    position: relative;
    height: 88px;
    border-radius: 14px;
    background: linear-gradient(180deg, #dfdbd1 0%, #e6e2da 32%, #ebe8e0 100%);
    box-shadow: var(--fn-shadow-well-shallow);
  }

  :global(.specimen-with) .stage {
    background: linear-gradient(180deg, #e8e4db 0%, #efece5 32%, #f3f0e9 100%);
  }

  .rail {
    position: absolute;
    inset: 8px;
  }

  .window {
    position: absolute;
    inset: 4px auto 4px 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    width: calc(var(--share) * 100% - 8px);
    border-radius: 8px;
    background: linear-gradient(180deg, #17181b 0%, #26282c 100%);
    box-shadow:
      inset 0 2px 4px rgb(0 0 0 / 0.6),
      inset 0 0 0 1px rgb(0 0 0 / 0.5),
      0 1px 0 rgb(255 255 255 / 0.85);
  }

  .window-lens {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--fn-led-coral-bg);
    box-shadow:
      inset 0 0.5px 0.5px rgb(255 255 255 / 0.6),
      0 0 0 1px rgb(90 14 4 / 0.7),
      0 0 6px 1px rgb(220 59 36 / 0.6),
      0 0 14px 3px rgb(220 59 36 / 0.3);
  }

  .shutter {
    position: absolute;
    inset: 0 auto 0 0;
    display: grid;
    place-items: center;
    width: calc(var(--share) * 100%);
    border-radius: 10px;
    background:
      url("/grain-satin.png") 0 0 / 128px 128px repeat,
      radial-gradient(92% 74% at 54% 90%, rgb(255 255 255 / 0.78) 0%, rgb(255 255 255 / 0) 64%),
      linear-gradient(180deg, #fdfcf8 0%, #f8f6f0 56%, #eeeae1 100%);
    box-shadow:
      inset 0 1px 0.5px #ffffff,
      inset 0 -1px 1px hsl(var(--fn-shadow-hue) / 0.065),
      0 0 0 0.75px hsl(var(--fn-shadow-hue) / 0.16),
      0 1.5px 0 0.5px hsl(34deg 14% 70% / 0.85),
      0 3px 2px hsl(var(--fn-shadow-hue) / 0.22),
      0 7px 10px -3px hsl(var(--fn-shadow-hue) / 0.18),
      0 15px 18px -12px hsl(var(--fn-shadow-hue) / 0.22);
    transform: translateX(0%);
    will-change: transform;
  }

  /* Three debossed CNC-milled grip grooves: deep shadow channel + lit catchlight lip */
  .shutter-grip {
    width: 19px;
    height: 26px;
    background: repeating-linear-gradient(
      90deg,
      hsl(var(--fn-shadow-hue) / 0.42) 0 1px,
      hsl(var(--fn-shadow-hue) / 0.14) 1px 2px,
      rgb(255 255 255 / 0.98) 2px 3px,
      transparent 3px 8px
    );
    mask-image: linear-gradient(180deg, transparent 0%, #000 10%, #000 90%, transparent 100%);
    -webkit-mask-image: linear-gradient(180deg, transparent 0%, #000 10%, #000 90%, transparent 100%);
  }

  .gauge {
    min-height: 44px;
  }

  .plot {
    flex: 1;
    min-width: 0;
    height: 30px;
    overflow: visible;
  }

  .plot-rule {
    stroke: rgb(32 40 28 / 0.2);
    stroke-width: 1;
    stroke-dasharray: 2 3;
    vector-effect: non-scaling-stroke;
  }

  .plot-line {
    fill: none;
    stroke: var(--fn-lcd-aim);
    stroke-width: 1.75;
    stroke-linecap: round;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
    filter: drop-shadow(0.9px 1.25px 0.5px rgb(24 32 20 / 0.22));
  }

  .gauge-value {
    min-width: 6.4em;
    text-align: right;
  }

  .gauge-gap {
    display: none;
  }

  @media (min-width: 720px) {
    .gauge-gap {
      display: block;
      min-height: 44px;
    }
  }

  .deck {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 16px;
  }

  .shutter-key {
    gap: 9px;
    padding-left: 13px;
  }

  .key-lamp {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--fn-led-off-bg);
    box-shadow: var(--fn-led-off-shadow);
  }

  .shutter-key[aria-pressed='true'] .key-lamp {
    background: var(--fn-led-coral-bg);
    box-shadow: var(--fn-led-coral-shadow);
  }

  .tally {
    color: var(--muted);
    font-size: 0.84rem;
    font-weight: 500;
  }

  .tally-item {
    display: inline-flex;
    align-items: center;
    gap: 9px;
  }

  .status {
    min-height: 36px;
    color: var(--muted);
  }

  .status.is-hit {
    color: var(--ok);
  }

  .status.is-miss {
    color: var(--error);
  }
</style>
