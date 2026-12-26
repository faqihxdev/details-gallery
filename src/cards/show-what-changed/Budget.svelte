<script lang="ts">
  import { onDestroy } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { FETCH_MS, GLOW_MS, TRAIL_MS, amountsAt, changesBetween, count, listOf, money, nameAt, type Change } from './budget';

  interface Props {
    /** silent: the new numbers replace the old ones. marked: each number that changed says so for a moment. */
    mode: 'silent' | 'marked';
  }

  let { mode }: Props = $props();

  const marks = $derived(mode === 'marked');
  const still = $derived(prefersReducedMotion.current);

  let buttonEl: HTMLButtonElement | undefined = $state();
  let round = 0;
  let amounts = $state.raw(amountsAt(0));
  let out = $state(false);
  let updated = $state(false);
  let changed = $state.raw<ReadonlyMap<number, Change>>(new Map());
  /** What the last update changed, by name. */
  let names = $state.raw<string[] | null>(null);
  let said = $state('');

  const result = $derived.by(() => {
    if (!names) return '';
    if (!marks) return `${count(names.length)} changed. Nothing showed which.`;
    return `${listOf(names)} changed. ${still && changed.size ? 'Each stays marked until the next update.' : 'Each showed what it was.'}`;
  });

  let fetchTimer = 0;

  // A mark leaves by itself, unless nothing may fade: then it waits for the next press. Turning
  // reduced motion off starts the fade again, and the wait with it.
  $effect(() => {
    if (still || !changed.size) return;
    const timer = setTimeout(() => (changed = new Map()), TRAIL_MS);
    return () => clearTimeout(timer);
  });

  function get() {
    if (out) return;
    out = true;
    changed = new Map();
    names = null;
    said = '';
    fetchTimer = window.setTimeout(land, FETCH_MS);
  }

  function land() {
    const before = amounts;
    round += 1;
    amounts = amountsAt(round);
    out = false;
    updated = true;

    const changes = changesBetween(before, amounts);
    const all = [...changes.values()];
    names = all.map(({ name }) => name);
    if (marks) {
      changed = changes;
      said = `${count(all.length)} changed. ${all.map(({ name, was, now }) => `${name} went ${now > was ? 'up' : 'down'} from ${money(was)} to ${money(now)}`).join('. ')}.`;
    } else {
      said = result;
    }
    if (buttonEl && !marks) playTactile(buttonEl, 'dud', { level: -3.1 });
  }

  onDestroy(() => clearTimeout(fetchTimer));
</script>

<div class="head">
  <div class="titles">
    <h2 class="title">Lisbon trip</h2>
    <p class="state">{out ? 'Getting updates' : updated ? 'Updated just now' : 'Shared with Sam'}</p>
  </div>
  <button type="button" class="ui-btn ui-btn-sm ui-btn-primary get" aria-disabled={out ? 'true' : undefined} bind:this={buttonEl} onclick={get}>
    <svg viewBox="0 0 16 16" class:is-out={out} aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" /></svg>
    Get updates
  </button>
</div>

<dl class="list ui-well" class:is-out={out} aria-busy={out} style:--glow={`${GLOW_MS}ms`} style:--trail={`${TRAIL_MS}ms`}>
  {#each amounts as amount, i (i)}
    {@const change = changed.get(i)}
    <div class="row" class:is-total={i === amounts.length - 1}>
      <dt>{nameAt(i)}</dt>
      <dd class:is-changed={change}>
        {#if change}
          {@const up = change.now > change.was}
          <span class="trail">
            <span class="vh">{'Was '}</span><s class="was">{money(change.was)}</s><svg viewBox="0 0 16 16" aria-hidden="true">
              <path d={up ? 'M8 13V3.5M3.8 7.6 8 3.4l4.2 4.2' : 'M8 3v9.5M3.8 8.4 8 12.6l4.2-4.2'} />
            </svg><span class="vh">{`, went ${up ? 'up' : 'down'} to`}</span>
          </span>
        {/if}
        <span class="now">{money(amount)}</span>
      </dd>
    </div>
  {/each}
</dl>

<p class="ui-hint" class:is-hit={result && marks} class:is-miss={result && !marks}>
  {out ? 'Getting Sam’s edits.' : result || 'Press Get updates, then find the numbers Sam changed.'}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
  }

  .titles {
    min-width: 0;
    line-height: 1.25;
  }

  .title {
    font-size: var(--fs-body);
    font-weight: 700;
    line-height: inherit;
    letter-spacing: -0.014em;
  }

  .state {
    overflow: hidden;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .get {
    flex: none;
  }

  .get[aria-disabled='true'] {
    cursor: default;
  }

  .get svg.is-out {
    animation: swc-turn 760ms linear infinite;
  }

  /* Dimmed while it refreshes, as a list that is being fetched again often is. Both windows do it. */
  .list {
    display: grid;
    margin: 0;
    padding: var(--s-1) var(--s-3);
    transition: opacity 120ms ease;
  }

  .list.is-out {
    opacity: 0.45;
  }

  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-2);
    height: 28px;
    font-size: var(--fs-small);
    font-weight: 500;
    line-height: 1.2;
  }

  .row.is-total {
    height: 36px;
    margin-top: var(--s-1);
    border-top: 1px solid var(--ui-line);
    font-size: var(--fs-body);
    font-weight: 700;
  }

  dt {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* The number keeps its place at the right edge. Its mark uses the empty space to its left, so nothing moves. */
  dd {
    position: relative;
    isolation: isolate;
    flex: none;
    display: flex;
    align-items: center;
    gap: 5px;
    height: 22px;
    margin: 0 -6px 0 0;
    padding: 0 6px;
    border-radius: var(--r-chip);
    font-variant-numeric: tabular-nums;
  }

  .is-total dd {
    height: 26px;
  }

  /* The glow is a layer behind the number, so the number itself stays as dark as ever. */
  dd::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    background: color-mix(in srgb, var(--ui-accent-vivid) 42%, var(--ui-surface));
    box-shadow: inset 0 0 0 1.5px var(--ui-accent);
    opacity: 0;
  }

  dd.is-changed::before {
    animation: swc-glow var(--glow) ease-out both;
  }

  .trail {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    animation: swc-leave var(--t-spring) ease calc(var(--trail) - var(--t-spring)) both;
  }

  .was {
    color: var(--ui-muted);
    font-weight: 500;
    text-decoration: line-through;
  }

  .trail svg {
    flex: none;
    width: 14px;
    height: 14px;
    fill: none;
    stroke: var(--ui-accent-ink);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @keyframes swc-glow {
    0%,
    25% {
      opacity: 1;
    }

    100% {
      opacity: 0;
    }
  }

  @keyframes swc-leave {
    to {
      opacity: 0;
    }
  }

  @keyframes swc-turn {
    to {
      transform: rotate(1turn);
    }
  }

  /* Without motion nothing fades: the mark holds still until the next update takes it away. */
  @media (prefers-reduced-motion: reduce) {
    dd.is-changed::before {
      animation: none;
      opacity: 1;
    }

    .trail,
    .get svg.is-out {
      animation: none;
    }
  }

  @media (forced-colors: active) {
    dd.is-changed::before {
      border: 1.5px solid Highlight;
    }
  }
</style>
