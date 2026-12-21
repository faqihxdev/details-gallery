<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import {
    GOAL,
    LINEAR_STEP,
    MAX,
    PRODUCTS,
    STOPS,
    UNDER_GOAL,
    dollars,
    matching,
    nearestStop,
    pairs,
    positionOf,
  } from './shop';

  interface Props {
    /** linear: $0 to $5,000 in equal steps of $10. spaced: the track is spaced by where prices are. */
    mode: 'linear' | 'spaced';
    showProducts?: boolean;
  }

  type Note = { text: string; tone?: 'hit' | 'miss' };

  let { mode, showProducts = false }: Props = $props();

  const spaced = $derived(mode === 'spaced');
  const id = $derived(`sp-${mode}`);

  let rangeEl: HTMLInputElement | undefined = $state();
  let max = $state(MAX);
  /** What the typed field shows: the price while it is not being typed in, else what was typed. */
  let fieldText = $state(String(MAX));
  let typing = $state(false);
  let moves = $state(0);
  let dragging = $state(false);
  let said = $state('');
  let sayTimer = 0;
  let lastSettled = MAX;

  const index = $derived(nearestStop(max));
  /** Where the thumb sits, from 0 to 1. */
  const at = $derived(spaced ? index / (STOPS.length - 1) : max / MAX);
  const shown = $derived(matching(max).length);
  const over = $derived(PRODUCTS.filter((product) => product.price >= GOAL && product.price <= max).length);
  const hidden = $derived(PRODUCTS.filter((product) => product.price < GOAL && product.price > max).length);

  const marks = $derived(
    spaced
      ? [0, 100, 200, 500, MAX].map((price) => ({ price, at: positionOf(price) }))
      : [0, MAX / 2, MAX].map((price) => ({ price, at: price / MAX })),
  );

  const hint = $derived.by((): Note => {
    if (moves === 0) return { text: '' };
    const set = `Set to ${dollars(max)}`;
    if (over > 0) return { text: `${set}: ${pairs(over)} over ${dollars(GOAL)} still ${over === 1 ? 'shows' : 'show'}.`, tone: 'miss' };
    if (hidden > 0) return { text: `${set}: ${pairs(hidden)} under ${dollars(GOAL)} ${hidden === 1 ? 'is' : 'are'} hidden.`, tone: 'miss' };
    return { text: `${set}: all ${UNDER_GOAL} pairs under ${dollars(GOAL)}, and nothing more.`, tone: 'hit' };
  });

  /** Empties the live region first, so the same words said twice are read out twice. */
  function say(text: string, wait = 0) {
    clearTimeout(sayTimer);
    said = '';
    if (text) sayTimer = window.setTimeout(() => (said = text), Math.max(wait, 60));
  }

  function setMax(next: number) {
    const before = max;
    max = Math.min(MAX, Math.max(0, next));
    if (!typing) fieldText = String(max);
    if (max !== before && rangeEl) playTactile(rangeEl, 'detent', 0.6);
  }

  function onRangeInput(e: Event) {
    const n = Number((e.currentTarget as HTMLInputElement).value);
    setMax(spaced ? STOPS[n] : n);
  }

  /** A move is done when the thumb is let go, a key steps it, or a typed price is committed. */
  function settled() {
    lastSettled = max;
    moves += 1;
    const note = hint;
    if (note.tone === 'hit' && rangeEl) playTactile(rangeEl, 'select');
    // Each arrow key is a move, so the result waits until the keys stop before it is read out.
    say(note.text, 700);
  }

  /** Page Up and Page Down jump ten stops, as Home and End jump to the ends. */
  function onRangeKeydown(e: KeyboardEvent) {
    if (!spaced || (e.key !== 'PageUp' && e.key !== 'PageDown')) return;
    e.preventDefault();
    const next = Math.min(STOPS.length - 1, Math.max(0, index + (e.key === 'PageUp' ? 10 : -10)));
    if (STOPS[next] === max) return;
    setMax(STOPS[next]);
    settled();
  }

  function onFieldInput(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '');
    if (digits !== input.value) {
      // Keep the caret where it was, less the characters dropped before it.
      const caret = input.value.slice(0, input.selectionStart ?? input.value.length).replace(/\D/g, '').length;
      input.value = digits;
      input.setSelectionRange(caret, caret);
    }
    fieldText = digits;
    if (digits === '') return;
    setMax(Number(digits));
  }

  /** A typed price counts as a move once it is committed with Enter or by leaving the field. */
  function commitField() {
    fieldText = String(max);
    if (max !== lastSettled) settled();
  }

  function onFieldKeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    commitField();
  }

  onMount(() => {
    const up = () => (dragging = false);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      clearTimeout(sayTimer);
    };
  });

  export function reset() {
    max = MAX;
    fieldText = String(MAX);
    typing = false;
    moves = 0;
    lastSettled = MAX;
    dragging = false;
    say('');
  }
</script>

<div class="head">
  <p class="title">Headphones</p>
  <p class="count">{shown} of {PRODUCTS.length} shown</p>
</div>

<div class="filter">
  <div class="filter-head">
    <label class="ui-label" for={`${id}-range`} id={`${id}-label`}>Max price</label>
    {#if spaced}
      <span class="price-field">
        <span class="price-sign" aria-hidden="true">$</span>
        <input
          class="ui-field price-input"
          id={`${id}-typed`}
          type="text"
          inputmode="numeric"
          autocomplete="off"
          enterkeyhint="done"
          aria-label="Max price in dollars"
          value={fieldText}
          onfocus={() => (typing = true)}
          oninput={onFieldInput}
          onkeydown={onFieldKeydown}
          onblur={() => {
            typing = false;
            commitField();
          }}
        />
      </span>
    {:else}
      <output class="price-out" for={`${id}-range`} aria-hidden="true">{dollars(max)}</output>
    {/if}
  </div>

  <div class="rail" style:--p={at}>
    {#if spaced}
      <div class="ticks" class:is-off={!showProducts} aria-hidden="true">
        {#each PRODUCTS as product (product.name)}
          <i class="tick" class:is-in={product.price <= max} style:--at={positionOf(product.price)}></i>
        {/each}
      </div>
    {/if}
    <input
      class="range"
      id={`${id}-range`}
      type="range"
      min="0"
      max={spaced ? STOPS.length - 1 : MAX}
      step={spaced ? 1 : LINEAR_STEP}
      value={spaced ? index : max}
      aria-valuetext={spaced ? dollars(max) : undefined}
      bind:this={rangeEl}
      oninput={onRangeInput}
      onchange={settled}
      onkeydown={onRangeKeydown}
      onpointerdown={(e) => {
        if (e.isPrimary && e.button === 0) dragging = true;
      }}
    />
    {#if spaced && dragging}
      <span class="bubble" aria-hidden="true">{dollars(max)}</span>
    {/if}
    <div class="marks" aria-hidden="true">
      {#each marks as mark (mark.price)}
        <span class="mark" style:--at={mark.at}>{dollars(mark.price)}</span>
      {/each}
    </div>
  </div>
</div>

<ul class="grid" aria-label={`Headphones up to ${dollars(max)}`}>
  {#each PRODUCTS as product (product.name)}
    {@const out = product.price > max}
    <li class="item" class:is-out={out} aria-hidden={out ? 'true' : undefined}>
      <span class="name">{product.name}</span>
      <span class="price">{dollars(product.price)}</span>
    </li>
  {/each}
</ul>
<p class="vh" role="status">{said}</p>

<p class="ui-stats">
  <span class="ui-stat">
    Over {dollars(GOAL)}
    <span class="ui-count" class:is-error={moves > 0 && over > 0} class:is-ok={moves > 0 && over === 0 && hidden === 0}>{over}</span>
  </span>
  <span class="ui-stat">
    Moves
    <span class="ui-count">{moves}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    Set Max price to {dollars(GOAL)}, so only the pairs under {dollars(GOAL)} show.
  {/if}
</p>

<style>
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-3);
  }

  .title {
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .count {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-variant-numeric: tabular-nums;
  }

  .filter {
    display: grid;
    gap: 2px;
  }

  .filter-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 44px;
  }

  .price-out {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .price-field {
    position: relative;
    display: block;
    width: 6.4em;
  }

  .price-sign {
    position: absolute;
    left: 12px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--ui-muted);
    pointer-events: none;
  }

  .price-input {
    height: 44px;
    padding-left: 26px;
    font-weight: 600;
  }

  /* The thumb's centre runs from half a thumb in to half a thumb short of each end, so the
     fill, the ticks and the marks are placed along the same stretch. */
  .rail {
    --thumb: 22px;
    position: relative;
    margin-top: 12px;
    padding-bottom: 20px;
  }

  .range {
    -webkit-appearance: none;
    appearance: none;
    display: block;
    width: 100%;
    height: 44px;
    margin: 0;
    background: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    touch-action: pan-y;
  }

  .range::-webkit-slider-runnable-track {
    height: 6px;
    border-radius: var(--r-pill);
    background:
      linear-gradient(var(--ui-accent-vivid), var(--ui-accent-vivid)) 0 0 /
        calc(var(--thumb) / 2 + (100% - var(--thumb)) * var(--p)) 100% no-repeat,
      var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  .range::-moz-range-track {
    height: 6px;
    border-radius: var(--r-pill);
    background:
      linear-gradient(var(--ui-accent-vivid), var(--ui-accent-vivid)) 0 0 /
        calc(var(--thumb) / 2 + (100% - var(--thumb)) * var(--p)) 100% no-repeat,
      var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  .range::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: var(--thumb);
    height: var(--thumb);
    margin-top: -8px;
    border: 0;
    border-radius: 50%;
    background: #ffffff;
    box-shadow:
      inset 0 0 0 1.5px var(--ui-accent-vivid),
      0 1px 3px rgba(17, 25, 34, 0.24);
    transition: transform var(--t-quick) var(--ease-settle);
  }

  .range::-moz-range-thumb {
    width: var(--thumb);
    height: var(--thumb);
    border: 0;
    border-radius: 50%;
    background: #ffffff;
    box-shadow:
      inset 0 0 0 1.5px var(--ui-accent-vivid),
      0 1px 3px rgba(17, 25, 34, 0.24);
  }

  .range:active::-webkit-slider-thumb {
    transform: scale(1.12);
  }

  .ticks,
  .marks {
    position: absolute;
    left: calc(var(--thumb) / 2);
    right: calc(var(--thumb) / 2);
    pointer-events: none;
  }

  /* One dot under the track for each pair of headphones, where its price sits. */
  .ticks {
    top: 36px;
    height: 6px;
    transition: opacity var(--t-quick) ease;
  }

  .ticks.is-off {
    opacity: 0;
  }

  .tick {
    position: absolute;
    left: calc(var(--at) * 100%);
    top: 0;
    width: 6px;
    height: 6px;
    margin-left: -3px;
    border-radius: 50%;
    box-shadow: inset 0 0 0 1.5px var(--ui-accent-vivid);
  }

  .tick.is-in {
    background: var(--ui-accent-vivid);
  }

  .marks {
    bottom: 0;
    height: 16px;
  }

  .mark {
    position: absolute;
    left: calc(var(--at) * 100%);
    transform: translateX(-50%);
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-variant-numeric: tabular-nums;
    line-height: 16px;
    white-space: nowrap;
  }

  .mark:first-child {
    transform: translateX(calc(var(--thumb) / -2));
  }

  .mark:last-child {
    transform: translateX(calc(-100% + var(--thumb) / 2));
  }

  /* The price over the thumb while it is held, where a finger does not cover it. It leans
     inward along the track, so at either end it stays inside the window. */
  .bubble {
    position: absolute;
    z-index: 1;
    left: calc(var(--thumb) / 2 + (100% - var(--thumb)) * var(--p));
    bottom: calc(100% - 9px);
    padding: 3px 8px;
    border-radius: var(--r-chip);
    background: var(--ui-ink);
    color: #ffffff;
    font-size: var(--fs-label);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.3;
    white-space: nowrap;
    transform: translateX(calc(-100% * var(--p)));
    box-shadow: 0 2px 6px rgba(17, 25, 34, 0.24);
    pointer-events: none;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .item {
    display: grid;
    min-width: 0;
    padding: 5px 8px;
    border-radius: var(--r-chip);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    line-height: 1.25;
    transition: opacity var(--t-quick) ease;
  }

  .item.is-out {
    opacity: 0.3;
  }

  .name {
    overflow: hidden;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .price {
    font-size: var(--fs-small);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 380px) {
    .grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
</style>
