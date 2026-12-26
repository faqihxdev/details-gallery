<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { fade, fly } from 'svelte/transition';
  import { ANSWER_MS, PRODUCTS, STACKED, type Mode, type Product } from './products';

  interface Props {
    mode: Mode;
    /** Blurs the window except around the button in use, the way sight falls off. */
    blur: boolean;
  }

  let { mode, blur }: Props = $props();

  const inPlace = $derived(mode === 'place');
  const uid = $props.id();

  let stageEl: HTMLDivElement | undefined = $state();
  let cornerEl: HTMLDivElement | undefined = $state();
  let added = $state(0);
  let announcement = $state('');
  let distance = $state<number | null>(null);
  /** Answers on screen when the last press was answered. */
  let together = $state(0);
  let gaze = $state<{ x: number; y: number } | null>(null);
  let gazeEl: HTMLElement | null = null;

  // Without: messages in the corner, newest first.
  let messages = $state<number[]>([]);
  // With: how often each button that is answering now has been pressed since it began.
  let answering = $state<Record<string, number>>({});

  const timers = new Map<string | number, ReturnType<typeof setTimeout>>();
  const hovered = new Set<string>();
  const focused = new Set<string>();
  const expired = new Set<string>();
  const ms = (duration: number) => (prefersReducedMotion.current ? 0 : duration);

  function release(id: string) {
    if (!expired.has(id) || hovered.has(id) || focused.has(id)) return;
    expired.delete(id);
    delete answering[id];
  }

  function endAfter(key: string | number, end: () => void) {
    clearTimeout(timers.get(key));
    timers.set(
      key,
      setTimeout(() => {
        timers.delete(key);
        end();
      }, ANSWER_MS),
    );
  }

  function centre(el: Element) {
    const { left, top, width, height } = el.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  }

  /** Where an answer comes to rest, whatever its arrival has shifted it by so far. */
  function restingCentre(el: Element) {
    const { x, y } = centre(el);
    const shift = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    return { x: x - shift.e, y: y - shift.f };
  }

  function look(button: HTMLElement) {
    gazeEl = button;
    if (!stageEl) return;
    const stage = stageEl.getBoundingClientRect();
    const at = centre(button);
    gaze = { x: at.x - stage.left, y: at.y - stage.top };
  }

  async function add(product: Product, button: HTMLButtonElement) {
    added += 1;
    announcement = `Added ${product.name}. ${added} in the basket.`;
    look(button);

    if (inPlace) {
      answering[product.id] = (answering[product.id] ?? 0) + 1;
      expired.delete(product.id);
      endAfter(product.id, () => {
        expired.add(product.id);
        release(product.id);
      });
      together = Object.keys(answering).length;
    } else {
      const id = added;
      messages.unshift(id);
      endAfter(id, () => (messages = messages.filter((message) => message !== id)));
      together = messages.length;
    }

    await tick();
    const answer = inPlace ? button.querySelector('.is-answer') : cornerEl;
    if (!answer) return;
    const from = centre(button);
    const to = restingCentre(answer);
    distance = Math.round(Math.hypot(to.x - from.x, to.y - from.y));
  }

  /** While the keyboard is on a button, that is where the eyes are, wherever the pointer rests. */
  function onPointerEnter(button: HTMLButtonElement) {
    if (!stageEl?.querySelector('.add:focus-visible')) look(button);
  }

  /** A held Enter would add thirty a second. */
  function onKeydown(e: KeyboardEvent) {
    if (e.repeat && e.key === 'Enter') e.preventDefault();
  }

  $effect(() => {
    if (!blur || !stageEl) return;
    const stage = stageEl;
    const place = () => {
      const button = gazeEl ?? stage.querySelectorAll<HTMLElement>('.add')[2];
      if (button) look(button);
    };
    const observer = new ResizeObserver(place);
    observer.observe(stage);
    return () => observer.disconnect();
  });

  onDestroy(() => {
    timers.forEach((id) => clearTimeout(id));
    timers.clear();
    hovered.clear();
    focused.clear();
    expired.clear();
  });
</script>

<div class="shop" bind:this={stageEl}>
  <p class="shop-title" id={`${uid}-title`}>Groceries</p>

  <ul class="rows ui-well" aria-labelledby={`${uid}-title`}>
    {#each PRODUCTS as product (product.id)}
      {@const presses = answering[product.id] ?? 0}
      <li class="row">
        <span class="row-text">
          <span class="row-name">{product.name}</span>
          <span class="row-size">{product.size}</span>
        </span>
        <button
          type="button"
          class="ui-btn ui-btn-sm add"
          class:is-added={presses > 0}
          onclick={(e) => add(product, e.currentTarget)}
          onkeydown={onKeydown}
          onfocus={(e) => {
            focused.add(product.id);
            look(e.currentTarget);
          }}
          onblur={() => {
            focused.delete(product.id);
            release(product.id);
          }}
          onpointerenter={(e) => {
            hovered.add(product.id);
            onPointerEnter(e.currentTarget);
          }}
          onpointerleave={() => {
            hovered.delete(product.id);
            release(product.id);
          }}
        >
          <span class="face" class:is-on={presses === 0} aria-hidden={presses > 0}>Add</span>
          {#if inPlace}
            <span class="face is-answer" class:is-on={presses > 0} aria-hidden={presses === 0}>
              {#key presses}
                <svg class:is-again={presses > 1} viewBox="0 0 16 16" aria-hidden="true">
                  <path pathLength="1" d="M3.5 8.4 6.6 11.4 12.5 5" />
                </svg>
              {/key}
              Added
            </span>
          {/if}
          <span class="vh">{product.name}</span>
        </button>
      </li>
    {/each}
  </ul>

  <div class="shop-foot">
    {#if !inPlace}
      <div class="corner" aria-hidden="true" bind:this={cornerEl}>
        {#each messages as id, depth (id)}
          <div
            class="message"
            class:is-buried={depth >= STACKED}
            style:--depth={Math.min(depth, STACKED)}
            in:fly={{ y: 14, duration: ms(240), easing: cubicOut }}
            out:fade={{ duration: ms(140) }}
          >
            <span class="message-face">
              <svg viewBox="0 0 16 16"><path d="M3.5 8.4 6.6 11.4 12.5 5" /></svg>
              Added
            </span>
          </div>
        {/each}
      </div>
    {/if}
    <span class="basket">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2 6.5h12l-1.2 6.2H3.2zM5 6.5 7 3M11 6.5 9 3" />
      </svg>
      Basket <span class="basket-count">{added}</span>
    </span>
  </div>

  {#if blur && gaze}
    <div class="haze" aria-hidden="true" style:--x={`${gaze.x}px`} style:--y={`${gaze.y}px`}></div>
  {/if}
</div>

<p class="ui-stats">
  <span class="ui-stat">
    From press to answer
    <span class="ui-count" class:is-ok={distance !== null && inPlace} class:is-error={distance !== null && !inPlace}>
      {distance === null ? '–' : `${distance} px`}
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={distance !== null && inPlace} class:is-miss={distance !== null && !inPlace}>
  {#if distance === null}
    Add a few things, keeping your eyes on the button.
  {:else if together > 1}
    {inPlace
      ? `${together} buttons said “Added”, each for its own item.`
      : `${together} messages in one corner, all saying “Added”.`}
  {:else}
    {inPlace
      ? '“Added” showed on the button you pressed.'
      : `“Added” showed ${distance}\u00a0px from the button you pressed.`}
  {/if}
</p>

<p class="vh" aria-live="polite">{announcement}</p>

<style>
  .shop {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
    user-select: none;
    -webkit-user-select: none;
  }

  .shop-title {
    padding-inline: 0;
    font-weight: 600;
    letter-spacing: -0.016em;
  }

  /* The corner message has this space to itself, so it covers nothing. */
  .shop-foot {
    display: flex;
    align-items: center;
    min-height: 36px;
  }

  .basket {
    margin-left: auto;
    padding-right: 6px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 500;
  }

  .basket svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .basket-count {
    min-width: 1.3em;
    color: var(--ui-ink);
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .rows {
    flex: 1 1 auto;
    display: grid;
    grid-auto-rows: minmax(48px, 1fr);
  }

  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    padding: 0 var(--well-pad) 0 14px;
  }

  .row + .row {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .row-text {
    display: flex;
    align-items: baseline;
    gap: var(--s-2);
    min-width: 0;
  }

  .row-name {
    font-weight: 500;
    letter-spacing: -0.01em;
  }

  .row-size {
    color: var(--ui-muted);
    font-size: var(--fs-label);
  }

  /* Both labels share one cell, so the wider sets the size and the answer moves nothing. */
  .add {
    flex: none;
    display: inline-grid;
    place-items: center;
    min-width: 96px;
    min-height: 36px;
    touch-action: manipulation;
  }

  .add::before {
    inset: -4px 0;
  }

  .face {
    grid-area: 1 / 1;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    visibility: hidden;
    opacity: 0;
    transform: translateY(-7px);
    transition:
      opacity 80ms ease,
      transform var(--t-quick) var(--ease-settle),
      visibility 0s 80ms;
  }

  .face.is-answer {
    transform: translateY(7px);
  }

  .face.is-on {
    visibility: visible;
    opacity: 1;
    transform: none;
    transition:
      opacity var(--t-quick) 80ms ease,
      transform var(--t-settle) 80ms var(--ease-settle),
      visibility 0s 80ms;
  }

  .add.is-added {
    background: var(--ui-accent);
    box-shadow: none;
    color: #ffffff;
  }

  .add svg {
    stroke-width: 2.2;
  }

  .add.is-added svg path {
    stroke-dasharray: 1;
    animation: draw var(--t-settle) 60ms var(--ease-settle) both;
  }

  .add.is-added svg.is-again {
    animation: again var(--t-spring) var(--ease-pop) both;
  }

  .add.is-added svg.is-again path {
    animation: none;
  }

  .corner {
    display: grid;
    pointer-events: none;
    /* An empty corner keeps its size, so the distance to it is the same for the first message. */
    width: 96px;
    height: 36px;
  }

  .message {
    grid-area: 1 / 1;
    z-index: calc(4 - var(--depth));
  }

  .message-face {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 100%;
    border-radius: var(--r-control);
    background: var(--ui-ink);
    box-shadow: var(--ui-float);
    color: #ffffff;
    font-size: var(--fs-small);
    font-weight: 600;
    letter-spacing: -0.012em;
    transform: translateY(calc(var(--depth) * -5px)) scale(calc(1 - var(--depth) * 0.07));
    transition:
      transform var(--t-settle) var(--ease-settle),
      opacity var(--t-quick) ease;
  }

  .message.is-buried .message-face {
    opacity: 0;
  }

  .message svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .haze {
    position: absolute;
    inset: calc(var(--s-2) * -1);
    z-index: 5;
    border-radius: var(--r-well);
    -webkit-backdrop-filter: blur(3.5px);
    backdrop-filter: blur(3.5px);
    -webkit-mask-image: radial-gradient(
      circle at calc(var(--x) + var(--s-2)) calc(var(--y) + var(--s-2)),
      transparent 64px,
      #000 130px
    );
    mask-image: radial-gradient(
      circle at calc(var(--x) + var(--s-2)) calc(var(--y) + var(--s-2)),
      transparent 64px,
      #000 130px
    );
    pointer-events: none;
  }

  @media (hover: hover) and (pointer: fine) {
    .add.is-added:hover {
      background: var(--ui-accent);
      box-shadow: none;
    }
  }

  @keyframes draw {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }

  @keyframes again {
    from {
      transform: scale(0.4);
    }
  }

  @keyframes blink {
    from,
    99% {
      opacity: 0;
    }
  }

  /* A repeat press still has to show without motion: the tick goes and comes back. */
  @media (prefers-reduced-motion: reduce) {
    .add.is-added svg.is-again {
      animation: blink 160ms step-end !important;
    }
  }

  @media (forced-colors: active) {
    .row + .row {
      border-top: 1px solid CanvasText;
    }

    .message-face {
      border: 1px solid CanvasText;
    }
  }
</style>
