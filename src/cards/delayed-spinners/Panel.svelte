<script lang="ts">
  import { onDestroy } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { DELAY_MS, FLASH_MS, MIN_SHOW_MS, PEOPLE, statusOf, time } from './team';

  interface Props {
    mode: 'instant' | 'delayed';
    showState?: boolean;
    /** How long this card's nth load takes, asked for when Refresh is pressed. */
    nextLoad: (nth: number) => number;
  }

  /** waiting: loading, spinner not yet shown. holding: data in, spinner kept up to its minimum. */
  type Phase = 'idle' | 'waiting' | 'spinning' | 'holding';

  interface Plan {
    id: number;
    load: number;
    spinFrom: number | null;
    spinTo: number | null;
    end: number;
  }

  interface Result {
    load: number;
    shown: number | null;
  }

  const PHASE: Record<Phase, string> = {
    idle: 'Idle',
    waiting: 'Waiting',
    spinning: 'Spinner',
    holding: 'Holding',
  };

  let { mode, showState = false, nextLoad }: Props = $props();

  let panelEl: HTMLElement | undefined = $state();
  let phase = $state<Phase>('idle');
  let busy = $state(false);
  let version = $state(0);
  let updated = $state('');
  let loads = $state(0);
  let flashes = $state(0);
  let last = $state<Result | null>(null);
  let plan = $state<Plan | null>(null);
  let announcement = $state('');

  let shownAt = 0;
  let delayTimer: ReturnType<typeof setTimeout> | undefined;
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const delayed = $derived(mode === 'delayed');
  const spinning = $derived(phase === 'spinning' || phase === 'holding');
  const scale = $derived(Math.max(1200, plan?.end ?? 0));
  const at = (ms: number) => `${((ms / scale) * 100).toFixed(2)}%`;

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } => {
    if (!last) return { text: '' };
    const { load, shown } = last;
    if (!delayed) {
      if (shown !== null && shown < FLASH_MS) return { text: `The spinner flashed for ${time(shown)}.`, tone: 'miss' };
      return { text: `The spinner showed for ${time(shown ?? load)}, as long as the load took.` };
    }
    if (shown === null) return { text: `Done in ${time(load)}, too quick to need a spinner.`, tone: 'hit' };
    if (load < DELAY_MS + MIN_SHOW_MS) {
      return { text: `The data came at ${time(load)}. The spinner stayed ${time(shown)} so it would not blink.` };
    }
    return { text: `No spinner for ${time(DELAY_MS)}, then one until the data came at ${time(load)}.`, tone: 'hit' };
  });

  function later(run: () => void, ms: number) {
    const id = setTimeout(() => {
      timers.delete(id);
      run();
    }, ms);
    timers.add(id);
    return id;
  }

  function showSpinner() {
    phase = 'spinning';
    shownAt = performance.now();
  }

  function load() {
    if (busy) return;
    const ms = nextLoad(loads);
    busy = true;
    // Equal timeouts fire in the order they were set, so a load of exactly DELAY_MS shows the spinner.
    const spins = !delayed || ms >= DELAY_MS;
    const spinFrom = delayed ? DELAY_MS : 0;
    const spinTo = delayed ? Math.max(ms, DELAY_MS + MIN_SHOW_MS) : ms;
    plan = {
      id: (plan?.id ?? 0) + 1,
      load: ms,
      spinFrom: spins ? spinFrom : null,
      spinTo: spins ? spinTo : null,
      end: spins ? spinTo : ms,
    };

    if (delayed) {
      phase = 'waiting';
      delayTimer = later(() => {
        showSpinner();
        announcement = 'Still loading the team…';
      }, DELAY_MS);
    } else {
      showSpinner();
      announcement = 'Loading the team…';
    }
    later(arrive, ms);
  }

  function arrive() {
    if (delayed && phase === 'spinning') {
      const left = MIN_SHOW_MS - (performance.now() - shownAt);
      if (left > 0) {
        phase = 'holding';
        later(finish, left);
        return;
      }
    }
    finish();
  }

  function finish() {
    clearTimeout(delayTimer);
    if (delayTimer !== undefined) timers.delete(delayTimer);
    const shown = spinning ? Math.round(performance.now() - shownAt) : null;
    const flashed = shown !== null && shown < FLASH_MS;

    version += 1;
    updated = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    loads += 1;
    if (flashed) flashes += 1;
    last = { load: plan?.load ?? 0, shown };
    phase = 'idle';
    busy = false;
    announcement = 'Team updated.';
    if (panelEl) playTactile(panelEl, flashed ? 'miss' : 'select', flashed ? 0.6 : 0.9);
  }

  onDestroy(() => {
    timers.forEach((id) => clearTimeout(id));
    timers.clear();
  });
</script>

<section class="ds-panel ui-well" aria-labelledby={`ds-${mode}-title`} bind:this={panelEl}>
  <div class="ds-bar">
    <span class="ds-title">
      <span id={`ds-${mode}-title`}>Team</span>
      <span class="ds-note">{updated ? `Updated ${updated}` : 'Not refreshed yet'}</span>
    </span>
    <button
      type="button"
      class="ui-btn ui-btn-sm ds-refresh"
      class:is-pending={delayed && busy}
      aria-disabled={busy ? 'true' : undefined}
      onclick={load}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Refresh
    </button>
  </div>

  <div class="ds-body" aria-busy={spinning}>
    <ul class="ds-list" class:is-hidden={spinning}>
      {#each PEOPLE as person (person.name)}
        {@const status = statusOf(person, version)}
        <li class="ds-row">
          <span class="ds-avatar" aria-hidden="true">{person.initials}</span>
          <span class="ds-name">{person.name}</span>
          <span class="ds-status" data-status={status}>
            <span class="ds-dot" aria-hidden="true"></span>{status}
          </span>
        </li>
      {/each}
    </ul>
    {#if spinning}
      <div class="ds-wait">
        <span class="ds-spinner" aria-hidden="true"></span>
        Loading…
      </div>
    {/if}
  </div>

  <p class="vh" aria-live="polite">{announcement}</p>
</section>

<!-- The Without window holds an unseen copy, so both windows keep the same layout at every width. -->
<div
  class="ds-timing"
  class:is-off={delayed && !showState}
  class:is-ghost={!delayed}
  aria-hidden={delayed ? undefined : 'true'}
>
  <div class="ui-meter ds-meter">
    <span class="ui-meter-dot" class:is-lit={delayed && spinning}></span>
    <span class="ui-meter-label ds-phase">{busy || !last ? PHASE[phase] : 'Done'}</span>
    <span class="ds-track" aria-hidden="true">
      <span class="ds-lane ds-lane-load"></span>
      <span class="ds-lane ds-lane-spin"></span>
      {#if delayed && plan}
        <span class="ds-seg ds-load" style:width={at(plan.load)}></span>
      {/if}
      <span class="ds-seg ds-window" style:left={at(DELAY_MS)} style:width={at(MIN_SHOW_MS)}></span>
      {#if delayed && plan && plan.spinFrom !== null && plan.spinTo !== null}
        <span
          class="ds-seg ds-spin"
          style:left={at(plan.spinFrom)}
          style:width={at(plan.spinTo - plan.spinFrom)}
        ></span>
      {/if}
      <span class="ds-mark" style:left={at(DELAY_MS)}></span>
      {#if delayed && plan}
        {#key plan.id}
          <span class="ds-shade" style:--run={`${plan.end}ms`}></span>
        {/key}
      {/if}
    </span>
    <span class="ui-meter-value ds-value">
      {#if delayed && plan}
        <span class="vh">{'Load '}</span>{time(plan.load)}
      {:else}
        <span class="vh">No load yet</span><span aria-hidden="true">–</span>
      {/if}
    </span>
  </div>
  <p class="ds-legend">
    <span class="ds-key"><span class="ds-swatch ds-swatch-load" aria-hidden="true"></span>Load</span>
    <span class="ds-key"><span class="ds-swatch ds-swatch-mark" aria-hidden="true"></span>Delay {time(DELAY_MS)}</span>
    <span class="ds-key"><span class="ds-swatch ds-swatch-window" aria-hidden="true"></span>Minimum {time(MIN_SHOW_MS)}</span>
  </p>
</div>

<p class="ui-stats">
  <span class="ui-stat">Loads <span class="ui-count">{loads}</span></span>
  <span class="ui-stat">
    Flashes
    <span class="ui-count" class:is-error={flashes > 0} class:is-ok={delayed && loads > 0 && flashes === 0}>
      {flashes}
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Pick a load time, then press Refresh.</span>
    <span class="ui-hint-touch">Pick a load time, then tap Refresh.</span>
  {/if}
</p>

<style>
  .ds-panel {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .ds-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 56px;
    padding: 0 var(--well-pad) 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .ds-title {
    display: grid;
    min-width: 0;
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: -0.014em;
  }

  .ds-note {
    overflow: hidden;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-weight: 500;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .ds-refresh {
    flex: none;
    touch-action: manipulation;
  }

  .ds-refresh[aria-disabled='true'] {
    cursor: progress;
  }

  .ds-refresh[aria-disabled='true']:active {
    transform: none;
  }

  .ds-refresh.is-pending {
    background: var(--ui-accent-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
    color: var(--ui-accent-ink);
    filter: none;
  }

  /* The spinner sits over the list, which keeps its size, so the panel never changes height. */
  .ds-body {
    position: relative;
    flex: 1 1 auto;
    display: grid;
  }

  .ds-list {
    display: grid;
    grid-auto-rows: minmax(46px, 1fr);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .ds-list.is-hidden {
    visibility: hidden;
  }

  .ds-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 14px;
    font-size: var(--fs-small);
  }

  .ds-row + .ds-row {
    border-top: 1px solid var(--ui-line);
  }

  .ds-avatar {
    flex: none;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--ui-accent-strong);
    color: var(--ui-accent-ink);
    font-size: var(--fs-micro);
    font-weight: 600;
  }

  .ds-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-weight: 500;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .ds-status {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--ui-muted);
    font-size: var(--fs-label);
  }

  .ds-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--ui-line);
  }

  .ds-status[data-status='Online'] .ds-dot {
    background: var(--ui-ok);
  }

  .ds-status[data-status='In a meeting'] .ds-dot {
    background: var(--ui-accent-vivid);
  }

  .ds-wait {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--s-2);
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 500;
  }

  .ds-spinner {
    width: 24px;
    height: 24px;
    border: 2.5px solid var(--ui-line);
    border-top-color: var(--ui-ink);
    border-radius: 50%;
    animation: ds-spin 760ms linear infinite;
  }

  .ds-timing {
    display: grid;
    gap: 2px;
    transition:
      opacity var(--t-quick) ease,
      visibility var(--t-quick);
  }

  .ds-timing.is-off {
    visibility: hidden;
    opacity: 0;
  }

  .ds-timing.is-ghost {
    display: none;
    visibility: hidden;
  }

  @media (min-width: 720px) {
    .ds-timing.is-ghost {
      display: grid;
    }
  }

  .ds-phase {
    min-width: 4.4em;
  }

  .ds-value {
    min-width: 3.6em;
    text-align: right;
  }

  .ds-track {
    position: relative;
    flex: 1;
    min-width: 40px;
    height: 18px;
  }

  .ds-lane,
  .ds-seg {
    position: absolute;
    left: 0;
    border-radius: var(--r-pill);
  }

  .ds-lane {
    right: 0;
    background: var(--ui-line);
  }

  .ds-lane-load,
  .ds-load {
    top: 1px;
    height: 6px;
  }

  .ds-lane-spin,
  .ds-spin,
  .ds-window {
    top: 10px;
    height: 7px;
  }

  .ds-load {
    background: color-mix(in srgb, var(--ui-ink) 46%, transparent);
  }

  .ds-spin {
    background: var(--ui-accent-vivid);
  }

  .ds-window {
    box-shadow: 0 0 0 1.5px var(--ui-accent);
  }

  .ds-mark {
    position: absolute;
    top: -3px;
    bottom: -3px;
    width: 2px;
    margin-left: -1px;
    border-radius: 1px;
    background: var(--ui-ink);
  }

  /* Dims what has not happened yet, and sweeps off as the load runs. */
  .ds-shade {
    position: absolute;
    inset: -4px -1px;
    background: color-mix(in srgb, var(--ui-surface) 72%, transparent);
    transform-origin: right center;
    animation: ds-sweep var(--run) linear both;
  }

  .ds-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 2px var(--s-3);
    padding-left: 18px;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    line-height: 1.3;
  }

  .ds-key {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    white-space: nowrap;
  }

  .ds-swatch {
    flex: none;
    width: 12px;
    height: 6px;
    border-radius: var(--r-pill);
  }

  .ds-swatch-load {
    background: color-mix(in srgb, var(--ui-ink) 46%, transparent);
  }

  .ds-swatch-mark {
    width: 2px;
    height: 11px;
    border-radius: 1px;
    background: var(--ui-ink);
  }

  .ds-swatch-window {
    height: 7px;
    box-shadow: inset 0 0 0 1.5px var(--ui-accent);
  }

  @keyframes ds-spin {
    to {
      transform: rotate(1turn);
    }
  }

  @keyframes ds-sweep {
    from {
      transform: scaleX(1);
    }
    to {
      transform: scaleX(0);
    }
  }

  /* The ring holds still beside its label, and the timing is drawn whole from the start. */
  @media (prefers-reduced-motion: reduce) {
    .ds-spinner {
      animation: none;
      border-color: var(--ui-ink);
      border-right-color: var(--ui-line);
    }

    .ds-shade {
      display: none;
    }

    .ds-timing {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .ds-lane {
      border: 1px solid CanvasText;
    }

    .ds-load,
    .ds-mark,
    .ds-swatch-load,
    .ds-swatch-mark {
      forced-color-adjust: none;
      background: CanvasText;
    }

    .ds-spin {
      forced-color-adjust: none;
      background: Highlight;
    }

    .ds-window,
    .ds-swatch-window {
      border: 1.5px solid Highlight;
    }
  }
</style>
