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
      <span class="window-tile"></span>
      <span class="window-tile"></span>
      <span class="window-tile"></span>
      <span class="window-tile"></span>
      <span class="window-tile is-accent"></span>
      <span class="window-tile"></span>
    </div>
    <div class="shutter" bind:this={shutterEl}>
      <span class="shutter-lines">
        <i></i>
        <i></i>
        <i></i>
      </span>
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
  /* Full-height app drawer preview inside the portrait card window. */
  .stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 214px;
    border-radius: 13px;
    background: #dfe2e4;
    box-shadow: inset 0 0 0 1px #cdd1d4;
    overflow: hidden;
  }

  :global(.specimen-with) .stage {
    background: #e9eef4;
    box-shadow: inset 0 0 0 1px #d6dde6;
  }

  .rail {
    position: absolute;
    inset: 0;
  }

  .window {
    position: absolute;
    inset: 12px;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .window-tile {
    border-radius: 8px;
    background: #f1f2f3;
  }

  :global(.specimen-with) .window-tile {
    background: #ffffff;
    box-shadow: 0 1px 2px rgba(20, 34, 54, 0.08);
  }

  :global(.specimen-with) .window-tile:nth-child(3n + 1) {
    background: linear-gradient(160deg, #ffffff, color-mix(in srgb, var(--pm-c) 15%, #ffffff));
  }

  :global(.specimen-with) .window-tile.is-accent {
    background: linear-gradient(
      160deg,
      color-mix(in srgb, var(--pm-hi) 38%, #ffffff),
      color-mix(in srgb, var(--pm-c) 24%, #ffffff)
    );
  }

  .shutter {
    position: absolute;
    inset: 0 auto 0 0;
    display: flex;
    flex-direction: column;
    gap: 9px;
    width: calc(var(--share) * 100%);
    padding: 16px 22px 16px 15px;
    border-radius: 13px;
    background: linear-gradient(155deg, #a7afb4, #828a90);
    box-shadow:
      4px 0 12px rgba(16, 30, 48, 0.18),
      inset 0 0 0 1px rgba(255, 255, 255, 0.34);
    transform: translateX(0%);
    will-change: transform;
  }

  :global(.specimen-with) .shutter {
    background: linear-gradient(155deg, var(--pm-hi), var(--pm-c) 54%, var(--pm-k));
    box-shadow:
      6px 0 22px rgba(16, 30, 48, 0.26),
      inset 0 0 0 1px rgba(255, 255, 255, 0.42);
  }

  .shutter-lines {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }

  .shutter-lines i {
    display: block;
    height: 7px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.78);
  }

  .shutter-lines i:nth-child(1) {
    width: 62%;
    height: 9px;
    margin-bottom: 4px;
  }

  .shutter-lines i:nth-child(2) {
    width: 88%;
    opacity: 0.62;
  }

  .shutter-lines i:nth-child(3) {
    width: 70%;
    opacity: 0.62;
  }

  .shutter-grip {
    position: absolute;
    right: 8px;
    top: 50%;
    width: 4px;
    height: 36px;
    margin-top: -18px;
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.84);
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
    stroke: #cfd8e3;
    stroke-width: 1;
    stroke-dasharray: 2 3;
    vector-effect: non-scaling-stroke;
  }

  .plot-line {
    fill: none;
    stroke: var(--pm-k);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }

  .gauge-value {
    min-width: 6.2em;
    text-align: right;
  }

  .gauge-gap {
    display: none;
  }

  @media (min-width: 820px) {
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
    gap: 10px 14px;
  }

  .shutter-key {
    flex: 1 1 130px;
    gap: 9px;
    border: 0;
    border-radius: 12px;
    color: #ffffff;
    background: #596268;
    box-shadow: 0 3px 0 #3d454a;
  }

  :global(.specimen-without) .shutter-key:hover {
    background: #626c73;
    box-shadow: 0 3px 0 #3d454a;
  }

  :global(.specimen-without) .shutter-key:active {
    transform: translateY(2px);
    box-shadow: 0 1px 0 #3d454a;
  }

  :global(.specimen-with) .shutter-key {
    background: var(--pm-k);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.3),
      0 3px 0 var(--pm-lo),
      0 9px 18px color-mix(in srgb, var(--pm-c) 34%, transparent);
  }

  :global(.specimen-with) .shutter-key:hover {
    background: var(--pm-k);
    filter: brightness(1.07);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.3),
      0 3px 0 var(--pm-lo),
      0 9px 18px color-mix(in srgb, var(--pm-c) 34%, transparent);
  }

  :global(.specimen-with) .shutter-key:active {
    transform: translateY(2px);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.3),
      0 1px 0 var(--pm-lo),
      0 4px 8px color-mix(in srgb, var(--pm-c) 28%, transparent);
  }

  .key-lamp {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.35);
    box-shadow: none;
  }

  .shutter-key[aria-pressed='true'] .key-lamp {
    background: #ffffff;
    box-shadow: 0 0 8px rgba(255, 255, 255, 0.9);
  }

  .tally {
    color: var(--muted);
    font-size: 0.84rem;
    font-weight: 500;
  }

  .tally-item {
    display: inline-flex;
    align-items: center;
    gap: 8px;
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
