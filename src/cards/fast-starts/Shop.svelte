<script lang="ts">
  import { onDestroy } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { CLOSE_MS, EASE_IN_OUT, MARK, OPEN_MS, cssOf, pathOf, shareAt, type Curve } from './curves';

  interface Props {
    curve: Curve;
    /** The With card. */
    quick?: boolean;
    /** Playback rate: 1 is real time, 0.25 is quarter speed. */
    speed: number;
    showCurves: boolean;
    open?: boolean;
    id: string;
  }

  const GOODS = [
    { name: 'Shirt', price: '$48', icon: 'M9 4 4 6.5l1.5 4L8 9.8V20h8V9.8l2.5.7L20 6.5 15 4a3 3 0 0 1-6 0Z' },
    { name: 'Tote', price: '$22', icon: 'M5 9h14l-1 11H6ZM8.5 9V7.5a3.5 3.5 0 0 1 7 0V9' },
    { name: 'Mug', price: '$16', icon: 'M5 6h11v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3ZM16 9h1.5a2.5 2.5 0 0 1 0 5H16' },
    { name: 'Cap', price: '$30', icon: 'M4 15a7.5 7.5 0 0 1 15 0ZM4 15v2.5h17.5c0-1.7-1-2.5-2.5-2.5' },
  ];
  const IN_CART = GOODS.slice(0, 2);

  let { curve, quick = false, speed, showCurves, open = $bindable(false), id }: Props = $props();

  let rootEl: HTMLDivElement | undefined = $state();
  let buttonEl: HTMLButtonElement | undefined = $state();
  let panelEl: HTMLDivElement | undefined = $state();
  let dotEl: HTMLElement | undefined = $state();

  let statusText = $state('');
  let statusState = $state<'hit' | 'miss' | null>(null);
  let spoken = $state('');

  let frame = 0;
  /** How far open the panel was when this move began. */
  let from = 0;
  let turned = false;
  /** What to say when this move ends. */
  let outcome = '';
  /** Tells whoever asked for this move how it ended, or null when another took over. */
  let settle: ((result: string | null) => void) | undefined;
  let moving = $state(false);
  /** The rate the last move set off at. Speed can change while it runs. */
  let movingRate = $state(1);

  const still = $derived(prefersReducedMotion.current);
  const markShare = $derived(shareAt(curve, MARK));
  const markPercent = $derived(Math.round(markShare * 100));

  const rate = $derived(moving ? movingRate : speed);
  const played = (ms: number) => `${Math.round(ms / rate)} ms`;

  /** Read from the screen, so it is where the panel really is. */
  function shareOpen(): number {
    if (!panelEl) return 0;
    return 1 - new DOMMatrixReadOnly(getComputedStyle(panelEl).transform).m41 / panelEl.offsetWidth;
  }

  function placeDot(time: number, share: number) {
    if (!dotEl) return;
    dotEl.style.left = `${time * 100}%`;
    dotEl.style.bottom = `${share * 100}%`;
  }

  function report(text: string, state: 'hit' | 'miss' | null) {
    statusText = text;
    statusState = state;
    settle?.(text);
    settle = undefined;
  }

  function land() {
    frame = 0;
    moving = false;
    if (open) placeDot(1, 1);
    if (turned) report('Turned back part way, from where it was.', null);
    else report(outcome, open ? (quick ? 'hit' : 'miss') : null);
  }

  function follow() {
    const slide = panelEl
      ?.getAnimations()
      .find((run) => run instanceof CSSTransition && run.transitionProperty === 'transform');
    if (!slide) {
      land();
      return;
    }
    if (open) {
      const time = Number(slide.currentTime) / Number(slide.effect?.getComputedTiming().duration);
      placeDot(Math.min(1, time), (shareOpen() - from) / (1 - from));
    }
    frame = requestAnimationFrame(follow);
  }

  /** Opens or closes the cart, and says how that went once it has landed. */
  export function set(next: boolean): Promise<string | null> {
    if (next === open) return Promise.resolve(null);
    settle?.(null);
    spoken = '';
    const landed = new Promise<string | null>((resolve) => (settle = resolve));
    turned = frame !== 0;
    from = turned ? shareOpen() : 0;
    cancelAnimationFrame(frame);
    frame = 0;
    open = next;
    moving = !still;
    if (still) {
      placeDot(1, 1);
      report(`Reduced motion is on, so the cart ${next ? 'appeared' : 'closed'} at once.`, null);
      return landed;
    }
    movingRate = speed;
    outcome = next
      ? `Opened in ${played(OPEN_MS)}. After ${played(OPEN_MS * MARK)} it was ${quick ? 'already' : 'only'} ${markPercent}% open.`
      : `Closed in ${played(CLOSE_MS)}, on the same curve.`;
    placeDot(0, 0);
    frame = requestAnimationFrame(follow);
    return landed;
  }

  async function toggle() {
    const next = !open;
    if (buttonEl) playTactile(buttonEl, next ? 'panel-open' : 'panel-close', 0.45);
    const result = await set(next);
    if (result) spoken = result;
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !open || !rootEl?.contains(document.activeElement)) return;
    void toggle();
  }

  onDestroy(() => {
    if (frame) cancelAnimationFrame(frame);
  });
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div
  class="shop ui-well"
  role="group"
  aria-label={quick ? 'Shop, cart with a fast start' : 'Shop, cart with a slow start'}
  bind:this={rootEl}
  style:--rate={speed}
  style:--curve={cssOf(curve)}
  style:--open={`${OPEN_MS}ms`}
  style:--close={`${CLOSE_MS}ms`}
>
  <div class="bar">
    <span class="name">Shop</span>
    <button
      type="button"
      class="ui-btn ui-btn-primary ui-btn-sm"
      aria-expanded={open}
      aria-controls={`${id}-cart`}
      bind:this={buttonEl}
      onclick={toggle}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M1.5 2.5h2L5.2 10h7l1.5-5.5H4M6 13.2h.01M11.5 13.2h.01" />
      </svg>
      Cart
    </button>
  </div>

  <div class="floor">
    <ul class="goods" aria-label="For sale">
      {#each GOODS as { name, price, icon } (name)}
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
          <span>{name}</span>
          <span class="price">{price}</span>
        </li>
      {/each}
    </ul>

    <div class="cart" class:is-open={open} id={`${id}-cart`} role="region" aria-label="Cart" inert={!open} bind:this={panelEl}>
      <p class="cart-name">In your cart</p>
      <ul>
        {#each IN_CART as { name, price, icon } (name)}
          <li>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
            <span>{name}</span>
            <span class="price">{price}</span>
          </li>
        {/each}
      </ul>
      <p class="total"><span>Total</span><span class="price">$70</span></p>
    </div>
  </div>
</div>

<!-- Distance against time. The dot is the real panel, read on every frame. -->
<div class="plot" class:is-off={!showCurves} aria-hidden="true">
  <svg viewBox="0 0 100 100" preserveAspectRatio="none">
    <path class="area" d={`${pathOf(curve)}V100Z`} />
    {#if quick}<path class="line is-other" d={pathOf(EASE_IN_OUT)} />{/if}
    <path class="line" d={pathOf(curve)} />
  </svg>
  {#if quick}<span class="other">Without</span>{/if}
  <i class="rule" style:left={`${MARK * 100}%`} style:height={`${markShare * 100}%`}></i>
  <i class="ring" style:left={`${MARK * 100}%`} style:bottom={`${markShare * 100}%`}></i>
  <i class="dot" class:is-on={open} bind:this={dotEl}></i>
  <span class="tick">Press</span>
  <span class="tick is-mark" style:left={`${MARK * 100}%`}>{played(OPEN_MS * MARK)}</span>
  <span class="tick is-end">{played(OPEN_MS)}</span>
</div>

<p class="ui-stats">
  <span class="ui-stat">Opens in <span class="ui-count">{played(OPEN_MS)}</span></span>
  <span class="ui-stat">After {played(OPEN_MS * MARK)} <span class="ui-count">{markPercent}% open</span></span>
</p>

<p
  class="ui-hint"
  class:is-hit={statusState === 'hit'}
  class:is-miss={statusState === 'miss'}
  aria-hidden={spoken ? 'true' : undefined}
>
  {statusText || 'Press Cart here, then on the other card. Both take the same time.'}
</p>
<p class="vh" aria-live="polite">{spoken}</p>

<style>
  .shop {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 200px;
    overflow: hidden;
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 6px 6px 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .name {
    font-weight: 700;
    letter-spacing: -0.014em;
  }

  .floor {
    position: relative;
    flex: 1 1 auto;
    display: grid;
    overflow: hidden;
  }

  .goods {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--s-2);
    padding: var(--s-2);
  }

  li {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-width: 0;
    font-size: var(--fs-small);
    font-weight: 500;
  }

  .goods li {
    padding: var(--s-2) 10px;
    border-radius: var(--r-control);
    background: var(--ui-surface);
  }

  li svg {
    flex: none;
    width: 24px;
    height: 24px;
    fill: none;
    stroke: var(--ui-muted);
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .price {
    margin-left: auto;
    font-variant-numeric: tabular-nums;
  }

  /* Both cards share the distance and the two lengths. Only --curve differs. */
  .cart {
    position: absolute;
    inset: 0 0 0 auto;
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
    width: 74%;
    padding: 10px 14px;
    background: var(--ui-accent);
    color: #ffffff;
    visibility: hidden;
    transform: translateX(100%);
    transition:
      transform calc(var(--close) / var(--rate)) var(--curve),
      visibility 0s linear calc(var(--close) / var(--rate));
  }

  .cart.is-open {
    visibility: visible;
    transform: translateX(0);
    transition:
      transform calc(var(--open) / var(--rate)) var(--curve),
      visibility 0s;
  }

  .cart-name {
    font-weight: 700;
  }

  .cart ul {
    display: grid;
    gap: var(--s-1);
  }

  .cart li svg {
    stroke: currentColor;
  }

  .total {
    display: flex;
    margin-top: auto;
    padding-top: 6px;
    border-top: 1px solid rgba(255, 255, 255, 0.4);
    font-size: var(--fs-small);
    font-weight: 700;
  }

  .plot {
    position: relative;
    height: 48px;
    margin: 2px 6px 18px;
    border-bottom: 1px solid var(--ui-line);
  }

  .plot.is-off {
    visibility: hidden;
  }

  .plot svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .area {
    fill: var(--ui-accent-soft);
  }

  .line {
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 2;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }

  /* The Without card's curve, so one card is enough to compare them on a phone. */
  .line.is-other {
    stroke: var(--ui-muted);
    stroke-width: 1.5;
    stroke-dasharray: 3 4;
  }

  .other {
    position: absolute;
    left: 58%;
    bottom: 4px;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    line-height: 16px;
  }

  .rule {
    position: absolute;
    bottom: 0;
    margin-left: -1px;
    border-left: 1.5px dashed var(--ui-accent);
  }

  .ring,
  .dot {
    position: absolute;
    width: 10px;
    height: 10px;
    margin: 0 0 -5px -5px;
    border-radius: 50%;
  }

  .ring {
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 2px var(--ui-accent);
  }

  .dot {
    left: 0;
    bottom: 0;
    background: var(--ui-ink);
    box-shadow: 0 0 0 2px var(--ui-surface);
    opacity: 0;
  }

  .dot.is-on {
    opacity: 1;
  }

  .tick {
    position: absolute;
    top: calc(100% + 3px);
    left: -6px;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    line-height: 16px;
    font-variant-numeric: tabular-nums;
  }

  .tick.is-mark {
    transform: translateX(-50%);
    color: var(--ui-ink);
    font-weight: 600;
  }

  .tick.is-end {
    left: auto;
    right: -6px;
  }

  @media (prefers-reduced-motion: reduce) {
    .cart,
    .cart.is-open {
      transition: none;
    }
  }
</style>
