<script lang="ts">
  import { tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { boardFor, listOf, ME, ordinal, PERIODS, TOP, type Period } from './board';
  import { slideMs, slideRows, stopRows, whereRowsAre } from './slide';

  interface Props {
    /** cut: rows are in their new places in the next frame. slide: each row travels there. */
    mode: 'cut' | 'slide';
    /** Playback rate: 1 is real time, 0.25 is quarter speed. */
    speed: number;
    showPath?: boolean;
  }

  let { mode, speed, showPath = false }: Props = $props();

  const slides = $derived(mode === 'slide');
  const still = $derived(prefersReducedMotion.current);

  let listEl: HTMLOListElement | undefined = $state();
  let period = $state<Period>('today');
  let note = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });
  let said = $state('');
  /** The way the visitor's row went, in places from the top, and how long it took: from wherever it was on screen. */
  let path = $state.raw<{ from: number; to: number; ms: number } | null>(null);
  /** With reduced motion, how many places each row moved up, or null for one that was not on the board. */
  let moved = $state.raw<ReadonlyMap<string, number | null>>(new Map());

  const people = $derived(boardFor(period));

  export const shown = (): Period => period;

  let lastAt = -Infinity;

  // Reduced motion can be turned on halfway through a slide.
  $effect(() => {
    if (still && listEl) stopRows(listEl);
  });

  /** Sorts the list and returns the result. Quiet leaves saying it to whoever asked. */
  export async function show(next: Period, quiet = false): Promise<string> {
    const row = listEl?.querySelector<HTMLElement>('.is-me');
    if (!listEl || !row || next === period) return '';

    const midway = row.getAnimations().length > 0;
    const before = whereRowsAre(listEl);
    const was = people.map((person) => person.name);
    const ms = slideMs((performance.now() - lastAt) * speed) / speed;
    lastAt = performance.now();
    period = next;
    const now = people.map((person) => person.name);
    moved = new Map(
      still
        ? now.slice(0, TOP).map((name, i) => {
            const old = was.indexOf(name);
            return [name, old < TOP ? old - i : null];
          })
        : [],
    );
    const result = report(was, now, midway);
    said = quiet ? '' : result;

    await tick();
    if (slides && !still) slideRows(before, listEl, ms);
    const second = listEl.children[1];
    if (second instanceof HTMLElement) {
      path = { from: (before.get(row)?.top ?? row.offsetTop) / second.offsetTop, to: row.offsetTop / second.offsetTop, ms };
    }
    return result;
  }

  function report(was: string[], now: string[], midway: boolean): string {
    const from = was.indexOf(ME);
    const to = now.indexOf(ME);
    const way = to < from ? 'up' : 'down';
    const here = ordinal(to + 1);
    const there = ordinal(from + 1);
    if (!slides) {
      note = { text: `You were ${there} and now you are ${here}. Nothing showed the way there.`, tone: 'miss' };
    } else if (still) {
      note = { text: `You went ${way} from ${there} to ${here}. Reduced motion is on, so arrows show who moved.`, tone: 'hit' };
    } else if (midway) {
      note = { text: `Pressed mid-slide, so your row went on to ${here} from where it was.`, tone: 'hit' };
    } else {
      const passed =
        to < from
          ? was.slice(0, from).filter((name) => now.indexOf(name) > to)
          : now.slice(0, to).filter((name) => was.indexOf(name) > from);
      note = {
        text: `You slid ${way} from ${there} to ${here}, ${to < from ? `past ${listOf(passed)}` : `behind ${listOf(passed)}`}.`,
        tone: 'hit',
      };
    }
    return `Sorted by ${PERIODS.find(({ id }) => id === period)?.name}. You are ${here}, ${way} from ${there}.`;
  }
</script>

<div class="head">
  <h2 class="heading">Steps</h2>
  <div class="periods" role="group" aria-label="Sort by steps">
    {#each PERIODS as { id, label } (id)}
      <button type="button" class="ui-btn ui-btn-sm" aria-pressed={period === id} onclick={() => show(id)}>{label}</button>
    {/each}
  </div>
</div>

<div class="board">
  <div class="places" aria-hidden="true">
    {#each { length: TOP }, i}
      <span>{i + 1}</span>
    {/each}
  </div>

  <div class="gutter" aria-hidden="true">
    {#if slides && path && path.from !== path.to}
      {#key path}
        <span
          class="path"
          class:is-off={!showPath}
          class:is-up={path.to < path.from}
          style:--from={Math.min(path.from, path.to)}
          style:--long={Math.abs(path.to - path.from)}
          style:--slide={`${path.ms}ms`}
        ></span>
      {/key}
    {/if}
  </div>

  <ol class="list" aria-label="Most steps" bind:this={listEl}>
    {#each people as person, i (person.name)}
      {@const change = moved.get(person.name)}
      <li class="row" class:is-me={person.name === ME} class:is-out={i >= TOP} aria-hidden={i >= TOP || undefined}>
        <span class="face" aria-hidden="true">{person.name[0]}</span>
        <span class="name">{person.name}</span>
        {#if slides && change === null}
          <span class="change">New</span>
        {:else if slides && change}
          <span class="change">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d={change > 0 ? 'M8 13V3.5M3.8 7.6 8 3.4l4.2 4.2' : 'M8 3v9.5M3.8 8.4 8 12.6l4.2-4.2'} />
            </svg>
            <span class="vh">{change > 0 ? 'up' : 'down'}</span>
            {Math.abs(change)}
          </span>
        {/if}
        <span class="steps">{person.steps[period].toLocaleString('en')}</span>
      </li>
    {/each}
  </ol>
</div>

<p
  class="ui-hint"
  class:is-hit={note.tone === 'hit'}
  class:is-miss={note.tone === 'miss'}
  aria-hidden={note.text ? 'true' : undefined}
>
  {note.text || 'Keep your eye on your row, You, and press Week.'}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-2) var(--s-3);
  }

  .heading {
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .periods {
    display: flex;
    gap: 6px;
  }

  .board {
    --row-h: 40px;
    --row-gap: 4px;
    display: grid;
    grid-template-columns: 14px 20px minmax(0, 1fr);
    height: calc((var(--row-h) + var(--row-gap)) * 6 - var(--row-gap));
  }

  @media (min-width: 720px) and (min-height: 860px) {
    .board {
      --row-h: 44px;
    }
  }

  /* The places belong to the board and hold still, so the rows have something to move against. */
  .places {
    display: grid;
    gap: var(--row-gap);
    grid-auto-rows: var(--row-h);
    align-items: center;
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-weight: 500;
    text-align: center;
  }

  .gutter {
    position: relative;
  }

  .list {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--row-gap);
  }

  /* Opaque, so two rows that cross never mix their words. */
  .row {
    position: relative;
    z-index: 1;
    flex: none;
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: var(--row-h);
    padding: 0 var(--s-3) 0 7px;
    border-radius: var(--r-control);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  .row.is-out {
    position: absolute;
    top: 0;
    z-index: 0;
    visibility: hidden;
  }

  .row.is-me {
    z-index: 2;
    background: color-mix(in srgb, var(--ui-accent-vivid) 14%, var(--ui-surface));
    box-shadow: inset 0 0 0 1.5px var(--ui-accent);
    color: var(--ui-accent-ink);
  }

  .face {
    flex: none;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-weight: 600;
  }

  .is-me .face {
    background: var(--ui-accent);
    box-shadow: none;
    color: #ffffff;
  }

  .name {
    flex: 1;
    min-width: 0;
    font-weight: 500;
    letter-spacing: -0.01em;
  }

  .is-me .name {
    font-weight: 700;
  }

  .steps {
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  /* What says a row moved when nothing may travel. */
  .change {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-weight: 600;
  }

  .is-me .change {
    color: inherit;
  }

  .change svg {
    width: 13px;
    height: 13px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* The overlay: a dashed line from where your row was to where it went, drawn downwards. */
  .path {
    --step: calc(var(--row-h) + var(--row-gap));
    position: absolute;
    left: 50%;
    top: calc(var(--from) * var(--step));
    width: 2px;
    height: calc(var(--long) * var(--step));
    margin: calc(var(--row-h) / 2) 0 0 -1px;
    background: repeating-linear-gradient(to bottom, var(--ui-accent) 0 5px, transparent 5px 9px);
    animation: sr-path var(--slide) cubic-bezier(0.3, 0, 0.2, 1);
    transition: opacity 120ms ease;
  }

  .path.is-up {
    transform: scaleY(-1);
  }

  .path.is-off {
    opacity: 0;
  }

  .path::before,
  .path::after {
    content: '';
    position: absolute;
    left: -3px;
    width: 8px;
    height: 8px;
  }

  .path::before {
    top: -4px;
    border-radius: 50%;
    background: var(--ui-accent);
  }

  .path::after {
    bottom: 0;
    border: solid var(--ui-accent);
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }

  @keyframes sr-path {
    from {
      clip-path: inset(-6px -6px calc(100% - 6px));
    }

    to {
      clip-path: inset(-6px);
    }
  }
</style>
