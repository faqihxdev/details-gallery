<script lang="ts">
  import { flushSync, onDestroy } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import Screen from './Screen.svelte';
  import { DEAD_ZONE, TILES, type Tile } from './tiles';

  interface Props {
    mode: 'instant' | 'dead-zone';
    idPrefix: string;
    showZone?: boolean;
  }

  interface Press {
    pointerId: number;
    x0: number;
    y0: number;
    index: number;
  }

  interface Move {
    id: string;
    from: number;
    to: number;
  }

  type Ring = 'off' | 'rest' | 'armed' | 'broken';

  /** --t-spring, the time a tile takes to slide home. */
  const SETTLE_MS = 380;
  const CLICK_ECHO_MS = 500;

  let { mode, idPrefix, showZone = false }: Props = $props();

  let rowEl: HTMLDivElement | undefined = $state();
  let ringEl: HTMLSpanElement | undefined = $state();

  let order = $state<Tile[]>([...TILES]);
  let openId = $state<string | null>(null);
  let pressId = $state<string | null>(null);
  let dragging = $state(false);
  let dragX = $state(0);
  let dragY = $state(0);
  let move = $state<Move | null>(null);
  let step = $state(0);
  let settling = $state(false);
  let drift = $state(0);
  let ring = $state<Ring>('off');
  let opened = $state(0);
  let accidents = $state(0);
  let statusText = $state('');
  let statusState = $state<'hit' | 'miss' | null>(null);

  let press: Press | null = null;
  let base = { x: 0, y: 0 };
  let maxDrift = 0;
  let settledAt = -Infinity;
  let ignoreUntilUp = false;
  let commitTimer = 0;

  const hasZone = $derived(mode === 'dead-zone');
  const threshold = $derived(hasZone ? DEAD_ZONE : 1);
  const hintId = $derived(`${idPrefix}-hint`);

  const settleMs = () => (prefersReducedMotion.current ? 0 : SETTLE_MS);

  function tileEls(): HTMLButtonElement[] {
    return rowEl ? [...rowEl.querySelectorAll<HTMLButtonElement>('.tile')] : [];
  }

  function measureStep(el: HTMLElement) {
    const gap = rowEl ? parseFloat(getComputedStyle(rowEl).columnGap) || 0 : 0;
    step = el.offsetWidth + gap;
  }

  function placeRing(x: number, y: number) {
    if (!ringEl || !rowEl) return;
    const origin = rowEl.getBoundingClientRect();
    ringEl.style.left = `${x - origin.left}px`;
    ringEl.style.top = `${y - origin.top}px`;
  }

  // While a tile is held or settling, the others slide aside with transforms.
  // The list itself is only reordered once everything has come to rest, so no
  // tile is moved in the DOM while it is animating or being pressed.
  function offsetOf(tile: Tile, index: number): string | undefined {
    if (!move) return undefined;
    if (tile.id === move.id) {
      return dragging ? `${dragX}px ${dragY}px` : `${(move.to - move.from) * step}px 0px`;
    }
    if (move.from < move.to && index > move.from && index <= move.to) return `${-step}px 0px`;
    if (move.to < move.from && index >= move.to && index < move.from) return `${step}px 0px`;
    return undefined;
  }

  function commit() {
    clearTimeout(commitTimer);
    commitTimer = 0;
    if (!move || dragging) return;

    const { from, to } = move;
    const active = document.activeElement;
    flushSync(() => {
      settling = true;
      if (from !== to) {
        const next = [...order];
        next.splice(to, 0, next.splice(from, 1)[0]);
        order = next;
      }
      move = null;
    });
    if (
      active instanceof HTMLElement &&
      rowEl?.contains(active) &&
      document.activeElement !== active
    ) {
      active.focus({ preventScroll: true });
    }
    requestAnimationFrame(() => (settling = false));
  }

  function open(tile: Tile, el: Element, driftPx: number) {
    openId = tile.id;
    opened += 1;
    statusState = 'hit';
    statusText =
      driftPx > 0 ? `Opened ${tile.label}. Ignored ${driftPx} px of drift.` : `Opened ${tile.label}.`;
    playTactile(el, 'check-on');
  }

  function drop(tile: Tile, el: Element) {
    const moved = move !== null && move.to !== move.from;
    dragging = false;

    if (!hasZone && maxDrift < DEAD_ZONE) {
      accidents += 1;
      statusState = 'miss';
      statusText = `${tile.label} slid ${Math.max(1, Math.round(maxDrift))} px and never opened.`;
      playTactile(el, 'miss');
    } else {
      statusState = null;
      statusText = moved
        ? `Moved ${tile.label} to slot ${(move?.to ?? 0) + 1}.`
        : `Put ${tile.label} back.`;
      playTactile(el, 'drop');
    }
    commitTimer = window.setTimeout(commit, settleMs());
  }

  function release(e?: PointerEvent) {
    press = null;
    pressId = null;
    drift = 0;
    if (e && hasZone && e.pointerType !== 'touch') {
      placeRing(e.clientX, e.clientY);
      ring = 'rest';
    } else {
      ring = 'off';
    }
  }

  function cancel() {
    if (!press) return;
    if (dragging && move) {
      move = { ...move, to: move.from };
      dragging = false;
      statusState = null;
      statusText = 'Drag cancelled.';
      commitTimer = window.setTimeout(commit, settleMs());
    }
    release();
  }

  function onPointerDown(e: PointerEvent, tile: Tile) {
    if (e.button !== 0 || press) return;
    commit();

    const el = e.currentTarget as HTMLButtonElement;
    el.setPointerCapture(e.pointerId);
    measureStep(el);
    press = {
      pointerId: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      index: order.findIndex((item) => item.id === tile.id),
    };
    pressId = tile.id;
    maxDrift = 0;
    drift = 0;
    ignoreUntilUp = false;
    placeRing(e.clientX, e.clientY);
    ring = 'armed';
  }

  function onPointerMove(e: PointerEvent, tile: Tile) {
    if (!press) {
      if (hasZone && e.pointerType !== 'touch' && !ignoreUntilUp) {
        placeRing(e.clientX, e.clientY);
        if (ring !== 'rest') ring = 'rest';
      }
      return;
    }
    if (e.pointerId !== press.pointerId) return;

    const dx = e.clientX - press.x0;
    const dy = e.clientY - press.y0;
    const distance = Math.hypot(dx, dy);
    maxDrift = Math.max(maxDrift, distance);
    drift = Math.round(distance);

    if (!dragging) {
      if (distance < threshold) return;
      // The tile starts from rest at the crossing point, so it never jumps to
      // catch up with the pointer.
      base = { x: dx, y: dy };
      dragging = true;
      move = { id: tile.id, from: press.index, to: press.index };
      ring = 'broken';
      playTactile(e.currentTarget as Element, 'lift');
    }

    const last = order.length - 1;
    const minX = -press.index * step - 6;
    const maxX = (last - press.index) * step + 6;
    dragX = Math.min(maxX, Math.max(minX, dx - base.x));
    dragY = Math.min(16, Math.max(-16, (dy - base.y) * 0.3));

    const to = Math.min(last, Math.max(0, Math.round(press.index + dragX / step)));
    if (move && to !== move.to) {
      move = { ...move, to };
      playTactile(e.currentTarget as Element, 'select');
    }
  }

  function onPointerUp(e: PointerEvent, tile: Tile) {
    if (!press) {
      if (ignoreUntilUp) {
        ignoreUntilUp = false;
        settledAt = e.timeStamp;
      }
      return;
    }
    if (e.pointerId !== press.pointerId) return;

    const el = e.currentTarget as HTMLButtonElement;
    settledAt = e.timeStamp;
    if (dragging) drop(tile, el);
    else open(tile, el, Math.round(maxDrift));
    release(e);
  }

  function onPointerLeave() {
    if (!press && ring !== 'off') ring = 'off';
  }

  // Presses are settled on pointerup, where the travelled distance is known, so
  // the click that follows one is redundant. A click with no press just before
  // it came from the keyboard or assistive tech.
  function onClick(e: MouseEvent, tile: Tile) {
    if (e.timeStamp - settledAt < CLICK_ECHO_MS) return;
    open(tile, e.currentTarget as Element, 0);
  }

  function onKeydown(e: KeyboardEvent, tile: Tile) {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || press) return;
    e.preventDefault();
    commit();

    const from = order.findIndex((item) => item.id === tile.id);
    const to = from + (e.key === 'ArrowRight' ? 1 : -1);
    if (to < 0 || to >= order.length) return;
    if (!e.shiftKey) {
      tileEls()[to]?.focus();
      return;
    }

    const el = e.currentTarget as HTMLButtonElement;
    measureStep(el);
    move = { id: tile.id, from, to };
    statusState = null;
    statusText = `Moved ${tile.label} to slot ${to + 1} of ${order.length}.`;
    playTactile(el, 'drop', 0.7);
    commitTimer = window.setTimeout(commit, settleMs());
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !press || !dragging) return;
    e.preventDefault();
    ignoreUntilUp = true;
    cancel();
  }

  onDestroy(() => clearTimeout(commitTimer));
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div class="phone ui-well">
  <Screen app={openId} />
  <div
    class="tile-row"
    class:is-settling={settling}
    role="group"
    aria-label="Apps"
    style:--zone={`${DEAD_ZONE}px`}
    bind:this={rowEl}
  >
    {#each order as tile, index (tile.id)}
      <button
        type="button"
        class="tile"
        class:is-pressed={pressId === tile.id && !dragging}
        class:is-dragging={dragging && move?.id === tile.id}
        aria-pressed={openId === tile.id}
        aria-describedby={hintId}
        aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight"
        style:translate={offsetOf(tile, index)}
        onpointerdown={(e) => onPointerDown(e, tile)}
        onpointermove={(e) => onPointerMove(e, tile)}
        onpointerup={(e) => onPointerUp(e, tile)}
        onpointercancel={cancel}
        onlostpointercapture={cancel}
        onpointerleave={onPointerLeave}
        onclick={(e) => onClick(e, tile)}
        onkeydown={(e) => onKeydown(e, tile)}
      >
        <span class="tile-face">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            {#each tile.paths as d}
              <path {d} />
            {/each}
          </svg>
          <span class="tile-label">{tile.label}</span>
        </span>
      </button>
    {/each}

    {#if hasZone}
      <span
        class="zone"
        class:is-shown={showZone}
        data-state={ring}
        aria-hidden="true"
        bind:this={ringEl}
      ></span>
    {/if}
  </div>
</div>

<p class="vh" id={hintId}>Hold Shift and press Left or Right Arrow to move this tile.</p>

{#if hasZone}
  <div class="ui-meter" class:is-off={!showZone}>
    <span class="ui-meter-dot" class:is-lit={dragging}></span>
    <span class="ui-meter-label">{dragging ? 'Drag' : pressId ? 'Click' : 'Idle'}</span>
    <span class="ui-meter-track">
      <span class="ui-meter-fill" style:transform={`scaleX(${Math.min(1, drift / DEAD_ZONE)})`}></span>
    </span>
    <span class="ui-meter-value">
      {dragging ? `${drift} px` : `${Math.min(drift, DEAD_ZONE)} / ${DEAD_ZONE} px`}
    </span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Opened <span class="ui-count">{opened}</span></span>
  <span class="ui-stat">
    Accidental drags
    <span class="ui-count" class:is-ok={opened > 0 && accidents === 0} class:is-error={accidents > 0}>{accidents}</span>
  </span>
</p>

<p
  class="ui-hint"
  class:is-hit={statusState === 'hit'}
  class:is-miss={statusState === 'miss'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {#if statusText}
    {statusText}
  {:else}
    <span class="ui-hint-pointer">Click a tile with a slight wiggle, or drag one to reorder.</span>
    <span class="ui-hint-touch">Tap a tile with a slight wiggle, or drag one to reorder.</span>
  {/if}
</p>
<p class="vh" aria-live="polite">{statusText}</p>

<style>
  .phone {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
  }

  .tile-row {
    position: relative;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--s-2);
    padding: var(--s-2);
    user-select: none;
    -webkit-user-select: none;
  }

  /* The button is the hit area and carries the slide; its face carries the
     press and the lift, so the two motions never fight over one transform. */
  .tile {
    position: relative;
    display: block;
    min-width: 0;
    padding: 0;
    border: 0;
    border-radius: var(--r-control);
    background: none;
    cursor: pointer;
    touch-action: pan-y;
    -webkit-tap-highlight-color: transparent;
    transition: translate var(--t-spring) var(--ease-spring);
  }

  .tile.is-dragging {
    z-index: 2;
    cursor: grabbing;
    transition: none;
  }

  .tile-row.is-settling .tile {
    transition: none;
  }

  .tile-face {
    position: relative;
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 6px;
    height: 66px;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-muted);
    transition:
      transform var(--t-spring) var(--ease-spring),
      box-shadow var(--t-settle) var(--ease-settle),
      background-color var(--t-quick) ease,
      color var(--t-quick) ease;
  }

  .tile-face svg {
    display: block;
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.45;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .tile-label {
    max-width: 100%;
    overflow: hidden;
    color: var(--ui-ink);
    font-size: var(--fs-micro);
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tile[aria-pressed='true'] .tile-face {
    background: var(--ui-accent-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
    color: var(--ui-accent-ink);
  }

  @media (hover: hover) and (pointer: fine) {
    .tile:hover:not([aria-pressed='true']) .tile-face {
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-ink) 24%, transparent);
    }
  }

  .tile.is-pressed .tile-face,
  .tile:active:not(.is-dragging) .tile-face {
    transform: scale(0.96);
    transition: transform var(--t-press) var(--ease-press);
  }

  .tile.is-dragging .tile-face {
    transform: translateY(-4px) scale(1.05) rotate(-1.4deg);
    box-shadow: var(--ui-float);
  }

  /* Drawn at true size: its edge is exactly where a press becomes a drag. */
  .zone {
    position: absolute;
    z-index: 3;
    width: calc(var(--zone) * 2);
    height: calc(var(--zone) * 2);
    margin: calc(var(--zone) * -1) 0 0 calc(var(--zone) * -1);
    border: 1.5px dashed color-mix(in srgb, var(--ui-accent) 80%, transparent);
    border-radius: 50%;
    background: var(--ui-accent-soft);
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--t-quick) ease;
  }

  .zone.is-shown[data-state='rest'] {
    opacity: 0.85;
  }

  .zone.is-shown[data-state='armed'] {
    border-style: solid;
    border-color: var(--ui-accent);
    background: var(--ui-accent-strong);
    opacity: 1;
  }

  .zone.is-shown[data-state='broken'] {
    border-style: solid;
    border-color: var(--ui-accent);
    animation: zone-break var(--t-spring) var(--ease-settle) both;
  }

  .ui-meter-label {
    min-width: 2.7em;
  }

  .ui-meter-fill {
    transition: transform var(--t-press) linear;
  }

  .ui-meter-value {
    min-width: 4.9em;
    text-align: right;
  }

  @keyframes zone-break {
    from {
      opacity: 1;
      transform: scale(1);
    }
    to {
      opacity: 0;
      transform: scale(2.4);
    }
  }

  @media (forced-colors: active) {
    .tile-face {
      border: 1px solid ButtonText;
    }

    .tile[aria-pressed='true'] .tile-face {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
    }

    .tile[aria-pressed='true'] .tile-label {
      color: HighlightText;
    }
  }
</style>
