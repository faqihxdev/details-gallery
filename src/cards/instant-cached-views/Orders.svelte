<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { flip } from 'svelte/animate';
  import { playTactile } from '../../lib/tactile-audio';
  import { fetchOrders, news, span, type Order } from './orders';

  interface Props {
    /** clear: Back empties the list and loads it again. keep: Back shows the copy in memory and refreshes it. */
    mode: 'clear' | 'keep';
    delay: number;
    fails: boolean;
  }

  type Trip = 'out' | 'back' | 'failed';
  type Note = { text: string; tone?: 'hit' | 'miss' };

  let { mode, delay, fails }: Props = $props();

  const keeps = $derived(mode === 'keep');

  let stageEl: HTMLDivElement | undefined = $state();
  let titleEl: HTMLHeadingElement | undefined = $state();
  let backEl: HTMLButtonElement | undefined = $state();

  /** The newest answer. An order in it that is not in `placed` waits behind the button at the top. */
  let copy = $state<Order[] | null>(null);
  let placed = $state<number[]>([]);
  let changed = $state<number[]>([]);
  let asOf = $state('');
  let openId = $state<number | null>(null);
  let trip = $state<Trip>('out');
  let tripMs = $state(0);
  let trips = $state(0);
  let returns = $state(0);
  let waited = $state(0);
  let note = $state<Note>({ text: '' });
  let said = $state('');
  let still = $state(false);

  let step = 0;
  /** The list has been on screen before, so any wait for it now is a wait for something already seen. */
  let seen = false;
  let controller = new AbortController();
  let request: Promise<void> = Promise.resolve();

  const opened = $derived(copy?.find((order) => order.id === openId));
  const rows = $derived(copy?.filter((order) => placed.includes(order.id)) ?? []);
  const held = $derived((copy?.length ?? 0) - rows.length);
  const status = $derived.by(() => {
    if (trip === 'out') return copy ? 'Updating' : 'Loading';
    if (trip === 'failed') return copy ? `Not updated since ${asOf}` : 'Could not load';
    return `Updated ${asOf}`;
  });

  const inWindow = <T extends HTMLElement>(selector: string) => stageEl?.querySelector<T>(selector);

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    said = '';
    await tick();
    said = text;
  }

  function sound(voice: 'select' | 'miss' | 'panel-open', amount: number) {
    if (stageEl) playTactile(stageEl, voice, amount);
  }

  /** Until what just changed has been painted, which is by the second frame. A hidden tab draws no frames. */
  async function drawn() {
    await tick();
    if (!document.hidden) await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }

  /** Asks the server for the list. The wait counts only if the list was seen before and is not on screen now. */
  async function load(from: number, quiet: boolean, shownIn = 0) {
    controller.abort();
    controller = new AbortController();
    const { signal } = controller;
    const before = copy;
    const counts = seen && before === null;
    trip = 'out';
    tripMs = delay;
    trips += 1;
    changed = [];

    let answer: Order[] | null = null;
    try {
      answer = await fetchOrders(step, delay, fails, signal);
    } catch {
      // The failure is shown and said below.
    }
    if (signal.aborted) return;

    if (answer) {
      const statuses = new Map(before?.map((order) => [order.id, order.status]));
      changed = answer.filter((order) => statuses.has(order.id) && statuses.get(order.id) !== order.status).map((order) => order.id);
      if (!before) placed = answer.map((order) => order.id);
      copy = answer;
      asOf = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    trip = answer ? 'back' : 'failed';
    await drawn();
    if (signal.aborted) return;

    if (before) {
      const change = answer ? news(before, answer) : '';
      const opening = shownIn ? `On screen in ${span(shownIn)}. ` : '';
      note = answer
        ? { text: `${opening}${change || 'Nothing had changed.'}`, tone: 'hit' }
        : { text: `The update failed. The list stays, and says it is from ${asOf}.` };
      if (!quiet && (change || !answer) && openId === null) void say(note.text);
    } else if (counts) {
      const wait = performance.now() - from;
      waited += wait;
      note = {
        text: answer ? `Waited ${span(wait)} for a list already seen.` : `Waited ${span(wait)}, and the list did not load.`,
        tone: 'miss',
      };
      if (!quiet) {
        void say(note.text);
        sound('miss', 0.7);
      }
    } else {
      note = { text: answer ? '' : 'The orders did not load. Press Try again.' };
      if (!quiet) void say(note.text || 'Orders loaded.');
    }
    if (answer) seen = true;
  }

  async function open(id: number, quiet = false) {
    openId = id;
    step += 1;
    said = '';
    if (quiet) return;
    await tick();
    backEl?.focus();
    sound('panel-open', 0.45);
  }

  async function back(quiet = false) {
    if (openId === null) return;
    const from = performance.now();
    const id = openId;
    openId = null;
    returns += 1;

    if (!keeps) {
      copy = null;
      note = { text: 'The list is gone while it loads again.' };
      request = load(from, quiet);
      if (quiet) return;
      void say('Loading orders.');
      await tick();
      titleEl?.focus({ preventScroll: true });
      return;
    }

    // Drawn afresh, so an order that was waiting can take its place without moving a row in use.
    placed = copy?.map((order) => order.id) ?? [];
    await drawn();
    const shownIn = performance.now() - from;
    waited += shownIn;
    note = { text: `On screen in ${span(shownIn)}, from the copy in memory.`, tone: 'hit' };
    request = load(from, quiet, shownIn);
    if (quiet || openId !== null) return;
    inWindow(`[data-id="${id}"]`)?.focus({ preventScroll: true });
    sound('select', 0.7);
  }

  function retry() {
    note = { text: '' };
    request = load(performance.now(), false);
    titleEl?.focus({ preventScroll: true });
  }

  async function showNew() {
    placed = copy?.map((order) => order.id) ?? [];
    said = '';
    note = { text: 'The new order moved in when you asked for it.', tone: 'hit' };
    await tick();
    inWindow('.row')?.focus({ preventScroll: true });
    sound('select', 0.7);
  }

  /** The tray's walk: it opens a row and goes back. The tray reads out both results, so this card does not. */
  export function openRow(index: number) {
    if (rows.length > 0) void open(rows[index % rows.length].id, true);
  }

  export async function goBack(): Promise<string> {
    if (openId !== null) await back(true);
    else if (copy === null && trip === 'failed') request = load(performance.now(), true);
    await request;
    return note.text || 'Orders loaded.';
  }

  export const settled = () => request;

  // Opening moves focus to Back and going back moves it to a row, so a held Enter
  // would otherwise flip between the two views for as long as it repeats.
  function blockHeldEnter(e: KeyboardEvent) {
    if (e.repeat && e.key === 'Enter') e.preventDefault();
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented || openId === null) return;
    if (!stageEl?.contains(document.activeElement)) return;
    e.preventDefault();
    void back();
  }

  onMount(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (still = query.matches);
    update();
    query.addEventListener('change', update);
    request = load(performance.now(), true);
    return () => {
      query.removeEventListener('change', update);
      controller.abort();
    };
  });
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div class="stage ui-well" bind:this={stageEl}>
  {#if opened}
    <article class="view is-order" aria-label={`Order ${opened.id}`} tabindex="-1">
      <div class="bar is-back">
        <button
          type="button"
          class="ui-btn ui-btn-sm back"
          aria-keyshortcuts="Escape"
          bind:this={backEl}
          onkeydown={blockHeldEnter}
          onclick={() => back()}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.75 3.5 5.25 8l4.5 4.5" /></svg>
          Back
        </button>
        <span class="num">{opened.id}</span>
      </div>
      <div class="order">
        <p class="order-name">{opened.name}</p>
        <p>{opened.items}</p>
        <p class="order-note">{opened.note}</p>
        <p><span class="status" data-status={opened.status}>{opened.status}</span></p>
      </div>
    </article>
  {:else}
    <div class="view">
      <div class="bar">
        <div class="head">
          <h2 class="title" tabindex="-1" bind:this={titleEl}>Orders</h2>
          <p class="state" class:is-out={trip === 'out'} class:is-failed={trip === 'failed'}>{status}</p>
        </div>
        {#if copy && trip === 'failed'}
          <button type="button" class="ui-btn ui-btn-sm" onclick={retry}>Try again</button>
        {:else if held > 0}
          <button type="button" class="ui-btn ui-btn-sm new" onclick={showNew}>
            Show {held} new {held === 1 ? 'order' : 'orders'}
          </button>
        {/if}
      </div>
      {#if copy}
        <ul class="list" aria-label="Orders">
          {#each rows as order (order.id)}
            <li animate:flip={{ duration: still ? 0 : 240 }}>
              <button
                type="button"
                class="row"
                data-id={order.id}
                onkeydown={blockHeldEnter}
                onclick={() => open(order.id)}
              >
                <span class="num">{order.id}</span>
                <span class="name">{order.name}</span>
                <span class="status" class:is-new={changed.includes(order.id)} data-status={order.status}>{order.status}</span>
              </button>
            </li>
          {/each}
        </ul>
      {:else if trip === 'failed'}
        <div class="empty">
          <p>The orders did not load.</p>
          <button type="button" class="ui-btn ui-btn-sm" onclick={retry}>Try again</button>
        </div>
      {:else}
        <div class="empty">
          <span class="spinner" aria-hidden="true"></span>
          <p>Loading orders</p>
        </div>
      {/if}
    </div>
  {/if}
</div>

<div class="ui-meter">
  <span class="ui-meter-dot" class:is-lit={trip === 'out'}></span>
  <span class="ui-meter-label">{trip === 'out' ? 'Request sent' : trip === 'back' ? 'Answer back' : 'No answer'}</span>
  <span class="ui-meter-track" aria-hidden="true">
    {#key trips}
      <span class="ui-meter-fill trip" class:is-failed={trip === 'failed'} style:--ms={`${tripMs}ms`} data-trip={trip}></span>
    {/key}
  </span>
  <span class="ui-meter-value">{((tripMs || delay) / 1000).toFixed(1)} s</span>
</div>

<p class="ui-stats">
  <span class="ui-stat">Returns <span class="ui-count">{returns}</span></span>
  <span class="ui-stat">
    Time waited
    <span class="ui-count" class:is-ok={keeps && returns > 0} class:is-error={!keeps && waited > 0}>
      {waited > 0 ? span(waited) : '0 ms'}
    </span>
  </span>
</p>

<p
  class="ui-hint"
  class:is-hit={openId === null && note.tone === 'hit'}
  class:is-miss={openId === null && note.tone === 'miss'}
  aria-hidden={openId === null && said && said === note.text ? 'true' : undefined}
>
  {#if openId !== null}
    <span class="ui-hint-pointer">Press Back or Escape to return to the list.</span>
    <span class="ui-hint-touch">Press Back to return to the list.</span>
  {:else}
    {note.text || 'Open an order, go back, then do it again.'}
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  /* Room for the five orders there can be, so nothing under the list moves. */
  .stage {
    --row: 44px;
    flex: none;
    display: flex;
    flex-direction: column;
    height: calc(52px + 5 * var(--row));
    overflow: hidden;
  }

  .view {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .view.is-order {
    animation: icv-enter var(--t-settle) var(--ease-settle);
  }

  .bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-2);
    height: 52px;
    padding: 0 var(--s-2) 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .bar.is-back {
    padding: 0 14px 0 var(--s-2);
  }

  .back {
    padding: 0 var(--s-3) 0 var(--s-2);
  }

  .head {
    min-width: 0;
    line-height: 1.25;
  }

  .title {
    margin: 0;
    font-size: var(--fs-body);
    font-weight: 600;
    line-height: inherit;
    letter-spacing: -0.014em;
  }

  .title:focus,
  .is-order:focus {
    outline: none;
  }

  .state {
    overflow: hidden;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .state.is-out {
    color: var(--ui-accent-ink);
  }

  .state.is-failed {
    color: var(--ui-error);
  }

  .new {
    background: var(--ui-accent);
    box-shadow: none;
    color: #ffffff;
  }

  .list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .row {
    display: grid;
    grid-template-columns: 5ch minmax(0, 1fr) 5.2em;
    align-items: center;
    gap: var(--s-3);
    width: 100%;
    height: var(--row);
    padding: 0 var(--s-3) 0 14px;
    border: 0;
    border-bottom: 1px solid var(--ui-line);
    background: transparent;
    color: var(--ui-ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: background-color var(--t-quick) ease;
  }

  .row:focus-visible {
    outline-offset: -2px;
    border-radius: var(--r-chip);
  }

  .row:active {
    background: var(--ui-surface);
    transition-duration: var(--t-press);
  }

  .num {
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-label);
  }

  .name {
    overflow: hidden;
    font-weight: 500;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* A fixed width, so a new status never moves anything beside it. */
  .status {
    display: inline-block;
    width: 5.2em;
    padding: 3px 0;
    border-radius: var(--r-chip);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-weight: 600;
    line-height: 1.3;
    text-align: center;
  }

  .status[data-status='Sent'] {
    background: transparent;
    box-shadow: none;
  }

  .status.is-new {
    animation: icv-new 2.4s ease;
  }

  .order {
    display: grid;
    gap: var(--s-1);
    padding: 14px;
    font-size: var(--fs-small);
  }

  .order-name {
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .order-note {
    margin-bottom: var(--s-2);
    color: var(--ui-muted);
  }

  .empty {
    flex: 1 1 auto;
    display: grid;
    align-content: center;
    justify-items: center;
    gap: var(--s-3);
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .spinner {
    width: 22px;
    height: 22px;
    border: 2.5px solid var(--ui-line);
    border-top-color: var(--ui-ink);
    border-radius: 50%;
    animation: icv-spin 760ms linear infinite;
  }

  .ui-meter-label {
    min-width: 6.2em;
  }

  .trip {
    transform: none;
  }

  .trip[data-trip='out'] {
    animation: icv-trip var(--ms) linear both;
  }

  .trip.is-failed {
    background: var(--ui-error);
  }

  @media (hover: hover) and (pointer: fine) {
    .row:hover {
      background: var(--ui-surface);
    }

    .new:hover {
      background: color-mix(in oklab, var(--ui-accent) 90%, #000000);
      box-shadow: none;
    }
  }

  @keyframes icv-enter {
    from {
      opacity: 0;
      transform: translateX(10px);
    }
  }

  @keyframes icv-new {
    0%,
    45% {
      background: var(--ui-accent-strong);
      box-shadow: inset 0 0 0 1px var(--ui-accent);
      color: var(--ui-ink);
    }
  }

  @keyframes icv-trip {
    from {
      transform: scaleX(0);
    }
  }

  @keyframes icv-spin {
    to {
      transform: rotate(1turn);
    }
  }

  /* Without motion the words alone say a request is out, and its bar appears when the answer lands. */
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      display: none;
    }

    .view.is-order,
    .status.is-new {
      animation: none;
    }

    .status.is-new {
      background: var(--ui-accent-strong);
      box-shadow: inset 0 0 0 1px var(--ui-accent);
      color: var(--ui-ink);
    }

    .trip[data-trip='out'] {
      visibility: hidden;
    }
  }
</style>
