<script lang="ts">
  import { onDestroy } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { DONE_MS, ITEM, REQUEST_MS, VISIBLE_ORDERS, count, money } from './order';

  interface Props {
    mode: 'unguarded' | 'guarded';
    showState?: boolean;
  }

  type Phase = 'idle' | 'sending' | 'placed';

  interface Order {
    id: number;
    duplicate: boolean;
  }

  /** A held Enter key repeats about 30 times a second; the thud should not. */
  const MISS_SOUND_GAP_MS = 90;

  let { mode, showState = false }: Props = $props();

  let buttonEl: HTMLButtonElement | undefined = $state();
  let listEl: HTMLUListElement | undefined = $state();
  let phase = $state<Phase>('idle');
  let presses = $state(0);
  let ignored = $state(0);
  let orders = $state<Order[]>([]);
  let announcement = $state('');

  let inFlight = 0;
  let ignoredThisOrder = 0;
  let lastMissAt = 0;
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const guarded = $derived(mode === 'guarded');
  const busy = $derived(guarded && phase !== 'idle');
  const duplicates = $derived(orders.filter((order) => order.duplicate).length);
  const visibleOrders = $derived(orders.slice(-VISIBLE_ORDERS));
  const placed = $derived(`Placed ${count(orders.length, 'order')}.`);
  const ignoredText = $derived(`Ignored ${count(ignored, 'extra press', 'extra presses')}.`);
  const outcome = $derived.by(() => {
    if (guarded) {
      if (ignored > 0) return orders.length > 0 ? `${placed} ${ignoredText}` : ignoredText;
    } else if (duplicates > 0) {
      return `${placed} ${duplicates === 1 ? '1 was a duplicate' : `${duplicates} were duplicates`}.`;
    }
    return '';
  });

  function later(run: () => void, ms: number) {
    const id = setTimeout(() => {
      timers.delete(id);
      run();
    }, ms);
    timers.add(id);
  }

  function receive(duplicate: boolean): Order {
    const order = { id: orders.length + 1, duplicate };
    orders.push(order);
    if (listEl) playTactile(listEl, 'tuck', { level: -4.4 });
    return order;
  }

  function sendUnguarded() {
    const duplicate = inFlight > 0;
    inFlight += 1;
    later(() => {
      receive(duplicate);
      inFlight -= 1;
      if (inFlight === 0) announcement = outcome || placed;
    }, REQUEST_MS);
  }

  function ignore() {
    ignored += 1;
    ignoredThisOrder += 1;
    const now = performance.now();
    if (!buttonEl || now - lastMissAt < MISS_SOUND_GAP_MS) return;
    lastMissAt = now;
    playTactile(buttonEl, 'dud', { level: -6 });
  }

  function sendGuarded() {
    phase = 'sending';
    ignoredThisOrder = 0;
    announcement = 'Placing order';
    later(() => {
      const order = receive(false);
      phase = 'placed';
      announcement =
        ignoredThisOrder > 0
          ? `Order ${order.id} placed. Ignored ${count(ignoredThisOrder, 'extra press', 'extra presses')}.`
          : `Order ${order.id} placed.`;
      later(() => (phase = 'idle'), DONE_MS);
    }, REQUEST_MS);
  }

  function press() {
    presses += 1;
    if (!guarded) sendUnguarded();
    else if (busy) ignore();
    else sendGuarded();
  }

  onDestroy(() => {
    timers.forEach((id) => clearTimeout(id));
    timers.clear();
  });
</script>

<div class="checkout">
  <div class="line ui-well">
    <span class="thumb" aria-hidden="true">
      <svg viewBox="0 0 16 16">
        <path d="M3.5 4.5h7V10A2.5 2.5 0 0 1 8 12.5H6A2.5 2.5 0 0 1 3.5 10zM10.5 6h1a1.75 1.75 0 0 1 0 3.5h-1" />
      </svg>
    </span>
    <span class="line-name">
      {ITEM.name}
      <span class="line-quantity">× {ITEM.quantity}</span>
    </span>
    <span class="line-price">{money(ITEM.pence)}</span>
  </div>

  <button
    type="button"
    class="ui-btn ui-btn-primary place"
    class:is-guarded={guarded}
    class:is-busy={busy}
    aria-disabled={busy ? 'true' : undefined}
    bind:this={buttonEl}
    onclick={press}
  >
    <span class="face" class:is-on={!busy} aria-hidden={busy}>
      {guarded && orders.length > 0 ? 'Order again' : 'Place order'}
    </span>
    {#if guarded}
      <span class="face" class:is-on={phase === 'sending'} aria-hidden={phase !== 'sending'}>
        <span class="spinner" aria-hidden="true"></span>
        Placing order…
      </span>
      <span class="face" class:is-on={phase === 'placed'} aria-hidden={phase !== 'placed'}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path class="tick" d="M3.5 8.4 6.6 11.4 12.5 5" pathLength="1" /></svg>
        Order placed
      </span>
    {/if}
  </button>
</div>

<div class="received" style:--rows={VISIBLE_ORDERS}>
  <p class="received-head">
    Server received
    <span class="received-total">
      Charged <span class="received-sum">{money(orders.length * ITEM.pence)}</span>
    </span>
  </p>
  <ul class="received-list ui-well" aria-label="Orders the server received" bind:this={listEl}>
    {#each visibleOrders as order (order.id)}
      <li class="order">
        <span class="order-name">Order {order.id}</span>
        {#if order.duplicate}
          <span class="order-tag">Duplicate</span>
        {/if}
        <span class="order-price">{money(ITEM.pence)}</span>
      </li>
    {:else}
      <li class="order is-empty">No orders yet.</li>
    {/each}
  </ul>
</div>

{#if guarded}
  <div
    class="ui-meter"
    class:is-off={!showState}
    data-phase={phase}
    style:--request={`${REQUEST_MS}ms`}
  >
    <span class="ui-meter-dot" class:is-lit={busy}></span>
    <span class="ui-meter-label">{busy ? 'Busy' : 'Idle'}</span>
    <span class="ui-meter-track"><span class="ui-meter-fill"></span></span>
    <span class="ui-meter-note">Ignored</span>
    {#key ignored}
      <span class="ui-meter-value" class:is-bumped={ignored > 0}>{ignored}</span>
    {/key}
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Presses <span class="ui-count">{presses}</span></span>
  <span class="ui-stat">
    Orders
    <span
      class="ui-count"
      class:is-error={duplicates > 0}
      class:is-ok={guarded && ignored > 0 && orders.length > 0}
    >
      {orders.length}
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={guarded && Boolean(outcome)} class:is-miss={!guarded && Boolean(outcome)}>
  {#if outcome}
    {outcome}
  {:else if orders.length > 0}
    <span>
      {placed}
      <span class="ui-hint-pointer">Now press twice, quickly.</span>
      <span class="ui-hint-touch">Now tap twice, quickly.</span>
    </span>
  {:else}
    <span class="ui-hint-pointer">Press Place order twice, quickly.</span>
    <span class="ui-hint-touch">Tap Place order twice, quickly.</span>
  {/if}
</p>

<p class="vh" aria-live="polite">{announcement}</p>

<style>
  .checkout {
    flex: none;
    display: grid;
    gap: 10px;
    user-select: none;
    -webkit-user-select: none;
  }

  .line {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    padding: 0 14px 0 var(--s-2);
  }

  .thumb {
    flex: none;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: var(--r-chip);
    background: var(--ui-accent-strong);
    color: var(--ui-accent-ink);
  }

  .thumb svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .line-name {
    flex: 1;
    min-width: 0;
    font-weight: 600;
    letter-spacing: -0.012em;
  }

  .line-quantity {
    color: var(--ui-muted);
    font-weight: 500;
  }

  .line-price,
  .order-price,
  .received-sum {
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
  }

  /* Every label shares one cell, so the widest sets the size and a change of label cannot move it. */
  .place {
    display: grid;
    place-items: center;
    width: 100%;
    touch-action: manipulation;
  }

  .face {
    grid-area: 1 / 1;
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
    visibility: hidden;
    opacity: 0;
    transform: translateY(8px);
    transition:
      opacity 110ms ease,
      transform 0s 110ms,
      visibility 0s 110ms;
  }

  /* The old label is on its way out before the new one rises into its place. */
  .face.is-on {
    visibility: visible;
    opacity: 1;
    transform: none;
    transition:
      opacity var(--t-quick) 30ms ease,
      transform var(--t-spring) 30ms var(--ease-spring),
      visibility 0s;
  }

  .place.is-guarded {
    transition:
      background-color var(--t-settle) ease,
      box-shadow var(--t-settle) ease,
      color var(--t-quick) ease,
      filter var(--t-quick) ease,
      transform var(--t-spring) var(--ease-pop);
  }

  .place.is-guarded:active {
    transform: scale(0.95);
    transition: transform var(--t-press) var(--ease-press);
  }

  /* While it is down, the button still reaches as far as it did, so a press at its edge is not lost. */
  .place.is-guarded:active::after {
    content: '';
    position: absolute;
    inset: -4px -12px;
  }

  .place.is-guarded.is-busy {
    background: var(--ui-accent-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
    color: var(--ui-accent-ink);
    filter: none;
    transform: none;
    cursor: progress;
  }

  .spinner {
    flex: none;
    width: 16px;
    height: 16px;
    border: 2px solid color-mix(in srgb, currentColor 26%, transparent);
    border-top-color: currentColor;
    border-radius: 50%;
    scale: 0.3;
    transition: scale 0s 110ms;
  }

  .face.is-on .spinner {
    scale: 1;
    transition: scale var(--t-spring) 30ms var(--ease-pop);
    animation: spin 760ms linear infinite;
  }

  .tick {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    transition: stroke-dashoffset 0s 110ms;
  }

  .face.is-on .tick {
    stroke-dashoffset: 0;
    transition: stroke-dashoffset var(--t-settle) 80ms var(--ease-settle);
  }

  .received {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .received-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-3);
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 500;
    line-height: 1.4;
  }

  .received-sum {
    color: var(--ui-ink);
  }

  /* A fixed number of slots, so the window is the same height however many orders arrive. */
  .received-list {
    flex: 1 1 auto;
    display: grid;
    grid-template-rows: repeat(var(--rows), minmax(28px, 1fr));
    overflow: hidden;
  }

  .order {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    padding: 0 14px;
    font-size: var(--fs-small);
    font-weight: 500;
    animation: order-in var(--t-settle) var(--ease-settle) both;
  }

  .order + .order {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .order.is-empty {
    color: var(--ui-muted);
    animation: none;
  }

  .order-tag {
    padding: 2px 6px;
    line-height: 1.3;
    border-radius: var(--r-chip);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-error) 45%, transparent);
    color: var(--ui-error);
    font-size: var(--fs-micro);
    font-weight: 600;
  }

  .order-price {
    margin-left: auto;
  }

  .ui-meter-label {
    min-width: 2.2em;
  }

  .ui-meter-value {
    min-width: 1.4em;
    text-align: right;
  }

  .ui-meter-value.is-bumped {
    animation: bump var(--t-spring) var(--ease-pop) both;
  }

  .ui-meter[data-phase='sending'] .ui-meter-fill {
    transform: scaleX(1);
    transition: transform var(--request) linear;
  }

  .ui-meter[data-phase='placed'] .ui-meter-fill {
    transform: scaleX(1);
  }

  @keyframes spin {
    to {
      transform: rotate(1turn);
    }
  }

  @keyframes order-in {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }

  @keyframes bump {
    from {
      transform: scale(1.5);
    }
  }

  /* Without motion the label alone says busy, and the bar steps from empty to full when the order lands. */
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      display: none;
    }

    .place.is-guarded:active {
      transform: none;
    }

    .face,
    .face.is-on,
    .tick,
    .face.is-on .tick {
      transition: none;
    }

    .order,
    .ui-meter-value.is-bumped {
      animation: none;
    }

    .ui-meter[data-phase='sending'] .ui-meter-fill {
      transform: scaleX(0);
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .order + .order {
      border-top: 1px solid CanvasText;
    }

    .order-tag {
      border: 1px solid CanvasText;
    }
  }
</style>
