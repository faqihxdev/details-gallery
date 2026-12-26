<script lang="ts">
  import { flushSync, onDestroy, tick, untrack } from 'svelte';

  interface Props {
    /** plain: the font's own digits. steady: digits of one width, in a box with room for the longest time. */
    mode: 'plain' | 'steady';
    /** What the clock shows at the start, in ms. */
    from: number;
    showWidths?: boolean;
  }

  let { mode, from, showWidths = false }: Props = $props();

  const steady = $derived(mode === 'steady');

  /** The longest time the timer can show, and so the room it needs. */
  const LONGEST = '00:00.0';
  const LIMIT = 99 * 60_000 + 59_900;
  /** The trace gains one step for each tenth of a second. */
  const STEP = 4;
  const STEPS = 90;
  /** Less than this is rounding, not movement. */
  const STILL = 0.5;

  let traceEl: SVGSVGElement | undefined = $state();
  let spotEl: HTMLSpanElement | undefined = $state();

  let running = $state(false);
  let tenths = $state(untrack(() => Math.floor(from / 100)));
  /** Where the button's left edge was at each tenth, newest first. */
  let edges = $state.raw<number[]>([]);
  let moves = $state(0);
  let least = $state(0);
  let most = $state(0);
  let result = $state<{ text: string; tone?: 'hit' | 'miss' }>();
  let said = $state('');
  let calm = $state(false);

  let frame = 0;
  let startedAt = 0;
  let width = 0;
  /** The tenth the counts below the time start from. */
  let since = 0;

  const time = $derived(
    `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, '0')}.${tenths % 10}`,
  );
  const shift = $derived(Math.round(most - least));
  const trace = $derived(edges.length ? `M${edges[0]} 0` + edges.map((x) => `H${x}v${STEP}`).join('') : '');

  function forget() {
    edges = [];
    moves = least = most = 0;
    since = tenths;
  }

  function measure() {
    if (!traceEl || !spotEl) return;
    const box = traceEl.getBoundingClientRect();
    // The button shrinks under a press, so its place is measured and not the button.
    const edge = spotEl.getBoundingClientRect().left - box.left;
    // A window that changes size moves the button too, and that is not the digits' doing.
    if (box.width !== width) {
      width = box.width;
      forget();
    }
    if (!edges.length) least = most = edge;
    else if (Math.abs(edge - edges[0]) >= STILL) moves += 1;
    least = Math.min(least, edge);
    most = Math.max(most, edge);
    edges = [edge, ...edges.slice(0, STEPS - 1)];
  }

  /** Once stopped, a new size leaves the line and the counts describing a button that is no longer there. */
  $effect(() => {
    if (!traceEl) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (running || !edges.length || Math.abs(contentRect.width - width) < STILL) return;
      forget();
      result = undefined;
    });
    observer.observe(traceEl);
    return () => observer.disconnect();
  });

  function run() {
    const now = Math.min(LIMIT, from + performance.now() - startedAt);
    const next = Math.floor(now / 100);
    if (next !== tenths) {
      tenths = next;
      flushSync();
      measure();
    }
    if (now === LIMIT) void onPress();
    else frame = requestAnimationFrame(run);
  }

  function start() {
    cancelAnimationFrame(frame);
    calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    startedAt = performance.now();
    tenths = Math.floor(from / 100);
    forget();
    result = undefined;
    said = '';
    running = true;
    flushSync();
    measure();
    frame = requestAnimationFrame(run);
  }

  function stop(): string {
    cancelAnimationFrame(frame);
    running = false;
    const ran = tenths - since;
    const seconds = `${(ran / 10).toFixed(1)}\u00a0s`;
    if (ran < 10) result = { text: 'Let it run for a few seconds, then press Stop.' };
    else if (moves) {
      result = { text: `The button moved ${moves} ${moves === 1 ? 'time' : 'times'} in ${seconds}, across ${shift}\u00a0px.`, tone: 'miss' };
    } else result = { text: `The button stayed where it was for ${seconds}.`, tone: 'hit' };
    return result.text;
  }

  async function onPress() {
    if (!running) return start();
    const text = stop();
    await tick();
    said = text;
  }

  onDestroy(() => {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
  });
</script>

<div class="head">
  <p class="name">Plank</p>
  <p class="aim">Hold as long as you can</p>
</div>

<div class="ui-well face">
  <div class="row">
    <span class="spot" bind:this={spotEl}>
      <button type="button" class="ui-btn ui-btn-primary go" onclick={onPress}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d={running ? 'M4.5 4.5h7v7h-7Z' : 'M5.5 3.5 12 8l-6.5 4.5Z'} />
        </svg>
        {running ? 'Stop' : 'Start'}
      </button>
    </span>
    <div class="time" class:is-steady={steady}>
      <span role="timer" aria-label="Plank">{time}</span>
      {#if steady}
        <span class="room" class:is-shown={showWidths} aria-hidden="true"
          >{#each LONGEST as sign, i (i)}<span class:digit={sign === '0'}>{sign}</span>{/each}</span
        >
      {/if}
    </div>
  </div>

  <div class="trace">
    <svg aria-hidden="true" bind:this={traceEl}>
      {#if edges.length && !(calm && running)}
        {#if most - least >= STILL}
          <path class="span" d={`M${least} 0V400M${most} 0V400`} />
        {/if}
        <path class="edge" d={trace} />
      {/if}
    </svg>
    <p class="caption">The button’s left edge, newest at the top</p>
  </div>
</div>

<p class="ui-stats">
  <span class="ui-stat">Moves <span class="ui-count moves">{moves}</span></span>
  <span class="ui-stat"
    >Shift <span class="ui-count" class:is-error={moves > 0} class:is-ok={edges.length > 1 && !moves}>{shift} px</span></span
  >
</p>

<p class={['ui-hint', result?.tone && `is-${result.tone}`]}>
  {result?.text ?? (running ? 'Watch the Stop button, then press it.' : 'Press Start and watch the button beside the time.')}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 var(--s-3);
  }

  .name {
    font-weight: 700;
    letter-spacing: -0.014em;
  }

  .aim {
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .face {
    container-type: inline-size;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    padding: var(--s-4) var(--s-4) var(--s-3);
  }

  .row {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--s-3);
  }

  .time {
    display: grid;
    font-size: clamp(28px, 13.5cqi, 44px);
    font-weight: 600;
    line-height: 1.3;
    white-space: nowrap;
  }

  /* The time and the longest time share one cell, so the box is as wide as the longest. */
  .time > span {
    grid-area: 1 / 1;
  }

  .time.is-steady {
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .room {
    color: transparent;
    pointer-events: none;
    user-select: none;
  }

  .room.is-shown .digit {
    border-radius: 4px;
    outline: 1px dashed color-mix(in srgb, var(--ui-accent-vivid) 55%, transparent);
    outline-offset: -1.5px;
  }

  .spot {
    display: flex;
  }

  .go {
    min-width: 92px;
    padding: 0 var(--s-3);
  }

  .go svg {
    fill: currentColor;
  }

  /* Room for four digits, so the count does not push Shift along. */
  .moves {
    min-width: 3.8em;
  }

  .trace {
    flex: 1 1 96px;
    display: flex;
    flex-direction: column;
    min-height: 96px;
    margin-top: var(--s-2);
  }

  .trace svg {
    flex: 1 1 0;
    width: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .trace path {
    fill: none;
  }

  .edge {
    stroke: var(--ui-accent-vivid);
    stroke-width: 2;
    stroke-linejoin: round;
  }

  .span {
    stroke: color-mix(in srgb, var(--ui-ink) 30%, transparent);
    stroke-dasharray: 3 4;
  }

  .caption {
    padding-top: var(--s-2);
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.3;
  }
</style>
