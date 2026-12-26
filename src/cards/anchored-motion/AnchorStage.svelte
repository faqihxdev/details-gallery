<script lang="ts">
  import { tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { MENUS, originToward, type Origin } from './menus';

  interface Props {
    mode: 'centre' | 'anchored';
    /** Playback rate: 1 is real time, 0.25 is quarter speed. */
    speed: number;
    showOrigin?: boolean;
    idPrefix: string;
  }

  /** An origin, and where its mark sits beside the trigger. */
  type Mark = Origin & { left: number; top: number };

  let { mode, speed, showOrigin = false, idPrefix }: Props = $props();

  let spotEls: (HTMLDivElement | undefined)[] = $state([]);
  let triggerEls: (HTMLButtonElement | undefined)[] = $state([]);
  let menuEls: (HTMLDivElement | undefined)[] = $state([]);

  let openIndex = $state<number | null>(null);
  let origins = $state<(Mark | null)[]>(MENUS.map(() => null));
  let lastIndex = $state<number | null>(null);
  let opened = $state(0);
  let originsUsed = $state<string[]>([]);
  let statusText = $state('');
  let statusState = $state<'hit' | 'miss' | null>(null);

  const isAnchored = $derived(mode === 'anchored');
  const lastOrigin = $derived(lastIndex === null ? null : origins[lastIndex]);
  const still = $derived(prefersReducedMotion.current);

  function itemsOf(index: number): HTMLButtonElement[] {
    return Array.from(menuEls[index]?.querySelectorAll<HTMLButtonElement>('.item') ?? []);
  }

  // offset* values ignore transforms, so a menu that is still scaling measures at full size.
  function measure(index: number): Mark | null {
    const trigger = triggerEls[index];
    const menu = menuEls[index];
    if (!trigger || !menu) return null;
    const origin = originToward(
      { left: menu.offsetLeft, top: menu.offsetTop, width: menu.offsetWidth, height: menu.offsetHeight },
      {
        left: trigger.offsetLeft,
        top: trigger.offsetTop,
        width: trigger.offsetWidth,
        height: trigger.offsetHeight,
      },
    );
    return { ...origin, left: menu.offsetLeft + origin.x, top: menu.offsetTop + origin.y };
  }

  function report(action: 'open' | 'close', index: number) {
    const name = MENUS[index].label;
    if (still) {
      statusState = null;
      statusText =
        action === 'open'
          ? `Reduced motion is on, so the ${name} menu appeared at once.`
          : `Reduced motion is on, so the ${name} menu closed at once.`;
      return;
    }

    if (!isAnchored) {
      statusState = 'miss';
      statusText =
        action === 'open'
          ? `Grew from its own centre, not from ${name}.`
          : `Shrank into its own centre, not into ${name}.`;
      return;
    }

    const where = origins[index]?.label ?? 'edge';
    statusState = 'hit';
    statusText =
      action === 'open'
        ? `Grew from its ${where}, beside ${name}.`
        : `Shrank back to its ${where}, into ${name}.`;
  }

  async function focusItem(index: number, at: number) {
    await tick();
    if (openIndex === index) itemsOf(index).at(at)?.focus();
  }

  function openMenu(index: number, focusAt: number | null = null) {
    if (isAnchored) origins[index] = measure(index);
    openIndex = index;
    lastIndex = index;
    opened += 1;

    if (!still) {
      const used = isAnchored ? (origins[index]?.label ?? 'edge') : 'centre';
      if (!originsUsed.includes(used)) originsUsed.push(used);
    }
    report('open', index);
    if (focusAt !== null) void focusItem(index, focusAt);
  }

  function closeMenu(returnFocus: boolean) {
    const index = openIndex;
    if (index === null) return;
    openIndex = null;
    report('close', index);
    if (returnFocus) triggerEls[index]?.focus();
  }

  function toggle(e: MouseEvent, index: number) {
    const el = e.currentTarget as Element;
    if (openIndex === index) {
      closeMenu(false);
      playTactile(el, 'panel-close', 0.45);
      return;
    }
    // A click with no pointer behind it came from Enter or Space, so focus moves into the menu.
    openMenu(index, e.detail === 0 ? 0 : null);
    playTactile(el, 'panel-open', 0.45);
  }

  function onTriggerKeydown(e: KeyboardEvent, index: number) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const at = e.key === 'ArrowDown' ? 0 : -1;
    if (openIndex === index) {
      void focusItem(index, at);
      return;
    }
    openMenu(index, at);
    playTactile(e.currentTarget as Element, 'panel-open', 0.45);
  }

  function onItemKeydown(e: KeyboardEvent, index: number, k: number) {
    const items = itemsOf(index);
    const last = items.length - 1;
    let next: number;
    if (e.key === 'ArrowDown') next = k === last ? 0 : k + 1;
    else if (e.key === 'ArrowUp') next = k === 0 ? last : k - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    else return;
    e.preventDefault();
    items[next]?.focus();
  }

  function pick(e: MouseEvent) {
    playTactile(e.currentTarget as Element, 'select');
    closeMenu(true);
  }

  function onFocusOut(e: FocusEvent, index: number) {
    if (openIndex !== index) return;
    const next = e.relatedTarget;
    if (!(next instanceof Node) || spotEls[index]?.contains(next)) return;
    closeMenu(false);
  }

  function onDocumentPointerDown(e: PointerEvent) {
    if (openIndex === null || !(e.target instanceof Node)) return;
    const target = e.target;
    if (spotEls[openIndex]?.contains(target)) return;
    // Another trigger of this stage swaps menus on its own click.
    if (triggerEls.some((el) => el?.contains(target))) return;
    const el = triggerEls[openIndex];
    closeMenu(false);
    if (el) playTactile(el, 'panel-close', 0.45);
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || openIndex === null) return;
    const spot = spotEls[openIndex];
    const el = triggerEls[openIndex];
    closeMenu(Boolean(spot?.contains(document.activeElement)));
    if (el) playTactile(el, 'panel-close', 0.45);
  }
</script>

<svelte:window onkeydown={onWindowKeydown} />
<svelte:document onpointerdown={onDocumentPointerDown} />

<div
  class="stage ui-well"
  role="group"
  aria-label={isAnchored ? 'Menus that grow from their button' : 'Menus that grow from their own centre'}
  style:--rate={speed}
>
  <div class="page" aria-hidden="true">
    <i></i>
    <i></i>
    <i></i>
  </div>

  {#each MENUS as menu, i (menu.id)}
    {@const origin = origins[i]}
    <div
      class="spot"
      class:is-open={openIndex === i}
      data-side={menu.side}
      data-align={menu.align}
      role="presentation"
      bind:this={spotEls[i]}
      onfocusout={(e) => onFocusOut(e, i)}
    >
      <button
        type="button"
        class="ui-btn trigger"
        class:is-icon={menu.iconOnly}
        id={`${idPrefix}-${menu.id}-trigger`}
        aria-label={menu.iconOnly ? menu.label : undefined}
        aria-haspopup="menu"
        aria-expanded={openIndex === i}
        aria-controls={`${idPrefix}-${menu.id}-menu`}
        bind:this={triggerEls[i]}
        onclick={(e) => toggle(e, i)}
        onkeydown={(e) => onTriggerKeydown(e, i)}
      >
        {#if menu.icon}
          <svg viewBox="0 0 16 16" aria-hidden="true" class:is-dots={menu.iconOnly}>
            <path d={menu.icon} />
          </svg>
        {/if}
        {#if !menu.iconOnly}{menu.label}{/if}
      </button>

      <div
        class="menu"
        class:is-open={openIndex === i}
        id={`${idPrefix}-${menu.id}-menu`}
        role="menu"
        aria-labelledby={`${idPrefix}-${menu.id}-trigger`}
        style:transform-origin={isAnchored && origin ? `${origin.x}px ${origin.y}px` : undefined}
        bind:this={menuEls[i]}
      >
        {#each menu.items as item, k}
          <button
            type="button"
            class="item"
            role="menuitem"
            tabindex="-1"
            onclick={pick}
            onkeydown={(e) => onItemKeydown(e, i, k)}
          >
            {item}
          </button>
        {/each}
      </div>

      {#if isAnchored && origin}
        <span
          class="origin"
          class:is-on={showOrigin && !still && openIndex === i}
          style:left={`${origin.left}px`}
          style:top={`${origin.top}px`}
          aria-hidden="true"
        ></span>
      {/if}
    </div>
  {/each}
</div>

{#if isAnchored}
  <div class="ui-meter" class:is-off={!showOrigin}>
    <span class="ui-meter-dot" class:is-lit={openIndex !== null}></span>
    <span class="ui-meter-label">Origin</span>
    <span class="ui-meter-value">{lastOrigin ? (still ? 'not used' : lastOrigin.label) : 'none yet'}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Opened <span class="ui-count">{opened}</span></span>
  <span class="ui-stat">Origins used <span class="ui-count">{originsUsed.length}</span></span>
</p>

<p
  class="ui-hint"
  class:is-hit={statusState === 'hit'}
  class:is-miss={statusState === 'miss'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {statusText || 'Open the menu in each corner, then set Speed to 0.25×.'}
</p>
<p class="vh" aria-live="polite">{statusText}</p>

<style>
  /* A small app screen: a bar of actions along the top and another along the foot. */
  .stage {
    --gap: 6px;
    --rate: 1;
    position: relative;
    flex: 1 1 auto;
    min-height: 256px;
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  .page {
    position: absolute;
    inset: 64px 16px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 10px;
  }

  .page i {
    display: block;
    height: 8px;
    border-radius: var(--r-pill);
    background: var(--ui-line);
  }

  .page i:nth-child(1) {
    width: 46%;
  }

  .page i:nth-child(2) {
    width: 88%;
  }

  .page i:nth-child(3) {
    width: 64%;
  }

  .spot {
    position: absolute;
    z-index: 1;
  }

  .spot.is-open {
    z-index: 2;
  }

  .spot[data-side='below'] {
    top: var(--s-2);
  }

  .spot[data-side='above'] {
    bottom: var(--s-2);
  }

  .spot[data-align='start'] {
    left: var(--s-2);
  }

  .spot[data-align='end'] {
    right: var(--s-2);
  }

  .trigger.is-icon {
    width: 44px;
    padding: 0;
  }

  .trigger .is-dots {
    stroke-width: 2.4;
  }

  .trigger[aria-expanded='true'] {
    background: color-mix(in srgb, var(--ui-accent-vivid) 12%, var(--ui-surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
    color: var(--ui-accent-ink);
  }

  /* Both cards share the scale, the curve and the time. Only the origin differs:
     this default is the menu's own centre, and the With card sets its own inline. */
  .menu {
    position: absolute;
    display: grid;
    width: 140px;
    padding: var(--s-1);
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: scale(0.5);
    transform-origin: 50% 50%;
    transition:
      transform calc(var(--t-quick) / var(--rate)) var(--ease-leave),
      opacity calc(var(--t-quick) / var(--rate)) var(--ease-leave),
      visibility 0s linear calc(var(--t-quick) / var(--rate));
  }

  .menu.is-open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: scale(1);
    transition:
      transform calc(var(--t-settle) / var(--rate)) var(--ease-settle),
      opacity calc(var(--t-press) / var(--rate)) linear,
      visibility 0s;
  }

  .spot[data-side='below'] .menu {
    top: calc(100% + var(--gap));
  }

  .spot[data-side='above'] .menu {
    bottom: calc(100% + var(--gap));
  }

  .spot[data-align='start'] .menu {
    left: 0;
  }

  .spot[data-align='end'] .menu {
    right: 0;
  }

  .item {
    display: flex;
    align-items: center;
    width: 100%;
    height: 44px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--r-chip);
    background: transparent;
    color: var(--ui-ink);
    font-weight: 500;
    letter-spacing: -0.01em;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color 100ms ease,
      color 100ms ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .item:hover {
      background-color: var(--ui-accent-soft);
      color: var(--ui-accent-ink);
    }
  }

  .item:focus-visible {
    outline-offset: -2px;
    background-color: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
  }

  .item:active {
    background-color: var(--ui-accent-strong);
  }

  /* The overlay: the one point of the menu that stays still while it scales. */
  .origin {
    position: absolute;
    z-index: 3;
    width: 10px;
    height: 10px;
    margin: -5px 0 0 -5px;
    border-radius: 50%;
    background: var(--ui-accent);
    box-shadow: 0 0 0 2px #ffffff;
    opacity: 0;
    pointer-events: none;
    transition: opacity 120ms ease calc(var(--t-quick) / var(--rate));
  }

  .origin::after {
    content: '';
    position: absolute;
    inset: -8px;
    border: 1.5px dashed var(--ui-accent);
    border-radius: 50%;
  }

  .origin.is-on {
    opacity: 1;
    transition-delay: 0s;
  }

  @media (prefers-reduced-motion: reduce) {
    .menu,
    .menu.is-open {
      transform: none;
      transition: none;
    }

    .origin {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .menu {
      border: 1px solid CanvasText;
    }

    .trigger[aria-expanded='true'] {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
    }
  }
</style>
