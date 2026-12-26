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
  const trace: number[] = Array.from({ length: PLOT.points }, () => 0);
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

<div class="stage ui-well" aria-hidden="true">
  <div class="rail" style:--share={SHUTTER_SHARE} bind:this={railEl}>
    <div class="backdrop">
      <span class="backdrop-tile"></span>
      <span class="backdrop-tile"></span>
      <span class="backdrop-tile"></span>
      <span class="backdrop-tile"></span>
      <span class="backdrop-tile is-accent"></span>
      <span class="backdrop-tile"></span>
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
  <div class="ui-meter" class:is-off={!showTrace}>
    <span class="ui-meter-dot" class:is-lit={moving}></span>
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
    <span class="ui-meter-value">{velocity > 0 ? '+' : ''}{velocity} px/s</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<div class="actions">
  <button
    type="button"
    class="ui-btn ui-btn-primary toggle"
    aria-label={isSpring ? 'Toggle panel, interruptible' : 'Toggle panel, locked'}
    aria-pressed={open}
    bind:this={keyEl}
    onclick={toggle}
  >
    Toggle
  </button>

  <p class="ui-stats">
    <span class="ui-stat">
      {isSpring ? 'Reversals' : 'Ignored clicks'}
      <span class="ui-count" class:is-ok={isSpring && count > 0} class:is-error={!isSpring && count > 0}>{count}</span>
    </span>
  </p>
</div>

<p
  class="ui-hint"
  class:is-hit={statusState === 'hit'}
  class:is-miss={statusState === 'miss'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {statusText || 'Press Toggle twice quickly while the panel is moving.'}
</p>
<p class="vh" aria-live="polite">{statusText}</p>

<style>
  /* A full-height app drawer sliding over a grid of content. */
  .stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 172px;
    overflow: hidden;
  }

  .rail {
    position: absolute;
    inset: 0;
  }

  .backdrop {
    position: absolute;
    inset: 12px;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .backdrop-tile {
    border-radius: 8px;
    background: var(--ui-surface);
  }

  .backdrop-tile.is-accent {
    background: var(--ui-accent-strong);
  }

  .shutter {
    position: absolute;
    inset: 0 auto 0 0;
    display: flex;
    flex-direction: column;
    gap: 9px;
    width: calc(var(--share) * 100%);
    padding: 16px 22px 16px 15px;
    border-radius: var(--r-well);
    background: var(--ui-accent);
    box-shadow: 6px 0 18px -6px rgba(16, 26, 40, 0.34);
    transform: translateX(0%);
    will-change: transform;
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

  .ui-meter {
    min-height: 44px;
  }

  @media (min-width: 720px) {
    .ui-meter-gap {
      min-height: 44px;
    }
  }

  .plot {
    flex: 1;
    min-width: 0;
    height: 30px;
    overflow: visible;
  }

  .plot-rule {
    stroke: var(--ui-line);
    stroke-width: 1;
    stroke-dasharray: 2 3;
    vector-effect: non-scaling-stroke;
  }

  .plot-line {
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }

  .ui-meter-value {
    min-width: 6.2em;
    text-align: right;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
  }

  .toggle {
    flex: 1 1 130px;
  }
</style>
