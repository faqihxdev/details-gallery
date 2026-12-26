<script lang="ts">
  import { onDestroy } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { GROCERIES, REST_MS, TARGET, inTriangle, type Point, type Triangle } from './data';

  interface Props {
    mode: 'naive' | 'aim';
    showAim?: boolean;
    idPrefix: string;
  }

  let { mode, showAim = false, idPrefix }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let subEl: HTMLUListElement | undefined = $state();
  let triggerEls: (HTMLButtonElement | undefined)[] = $state([]);
  let subItemEls: (HTMLButtonElement | undefined)[] = $state([]);

  let active = $state(0);
  let zone = $state<'active' | 'sub' | 'other' | 'gap' | null>(null);
  let lastPoint = $state<Point | null>(null);
  let grace = $state<Triangle | null>(null);
  let heldIndex = $state(-1);
  let statusText = $state('');
  let statusState = $state<'hit' | 'miss' | null>(null);

  let restTimer: ReturnType<typeof setTimeout> | undefined;

  const isAim = $derived(mode === 'aim');
  const currentGroup = $derived(GROCERIES[active]);

  const visibleTriangle = $derived.by<Triangle | null>(() => {
    if (!isAim || !showAim || !lastPoint) return null;
    if (grace) return grace;
    if (zone === 'active') return triangleFrom(lastPoint);
    return null;
  });

  function open(index: number) {
    if (index === active) return;
    active = index;
  }

  function toLocal(e: PointerEvent): Point {
    const r = stageEl!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function triangleFrom(apex: Point): Triangle | null {
    if (!stageEl || !subEl) return null;
    const s = stageEl.getBoundingClientRect();
    const r = subEl.getBoundingClientRect();
    const x = r.left - s.left;
    return {
      apex: { x: apex.x - 2, y: apex.y },
      top: { x, y: r.top - s.top },
      bottom: { x, y: r.bottom - s.top },
    };
  }

  function clearRestTimer() {
    if (restTimer !== undefined) {
      clearTimeout(restTimer);
      restTimer = undefined;
    }
  }

  function endGrace() {
    grace = null;
    clearRestTimer();
    heldIndex = -1;
  }

  function zoneFor(index: number, overSub: boolean): 'active' | 'sub' | 'other' | 'gap' {
    if (overSub) return 'sub';
    if (index === active) return 'active';
    return index >= 0 ? 'other' : 'gap';
  }

  function processPoint(p: Point, index: number, overSub: boolean) {
    if (!isAim) {
      if (index >= 0) open(index);
      return;
    }

    if (overSub || index === active) {
      endGrace();
    } else if (zone === 'active' && lastPoint) {
      grace = triangleFrom(lastPoint);
    }

    if (grace && !inTriangle(p, grace)) {
      endGrace();
    }

    if (grace) {
      heldIndex = index >= 0 && index !== active ? index : -1;
      clearRestTimer();
      restTimer = setTimeout(() => {
        const held = heldIndex;
        endGrace();
        if (held >= 0) open(held);
        zone = zoneFor(held, false);
      }, REST_MS);
    } else if (index >= 0) {
      open(index);
    }

    zone = zoneFor(index, overSub);
    lastPoint = p;
  }

  function onPointerMove(e: PointerEvent) {
    if (e.pointerType === 'touch' || !stageEl || !subEl) return;
    const target = e.target as HTMLElement | null;
    const trigger = target?.closest<HTMLElement>('.menu-item');
    const index = trigger ? Number(trigger.dataset.index) : -1;
    const overSub = target ? subEl.contains(target) : false;
    processPoint(toLocal(e), index, overSub);
  }

  function onPointerLeave() {
    endGrace();
    zone = null;
    lastPoint = null;
  }

  function onTriggerKeydown(e: KeyboardEvent, index: number) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const next = (index + step + GROCERIES.length) % GROCERIES.length;
      open(next);
      triggerEls[next]?.focus();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      subItemEls[0]?.focus();
    }
  }

  function onSubItemKeydown(e: KeyboardEvent, index: number) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const len = currentGroup.items.length;
      subItemEls[(index + step + len) % len]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'Escape') {
      e.preventDefault();
      triggerEls[active]?.focus();
    }
  }

  function pickItem(name: string) {
    const hit = name === TARGET;
    statusText = hit ? `Picked ${name}.` : `Picked ${name} instead of ${TARGET}.`;
    statusState = hit ? 'hit' : 'miss';
    if (stageEl) playTactile(stageEl, hit ? 'select' : 'miss');
  }

  onDestroy(() => {
    clearRestTimer();
  });
</script>

<div
  class="stage"
  role="group"
  aria-label={isAim ? 'Safe triangle menu' : 'Instant swap menu'}
  bind:this={stageEl}
  onpointermove={onPointerMove}
  onpointerleave={onPointerLeave}
>
  <ul class="menu" aria-label="Groceries">
    {#each GROCERIES as group, i}
      <li>
        <button
          type="button"
          class="menu-item"
          class:is-held={isAim && showAim && heldIndex === i}
          data-index={i}
          tabindex={active === i ? 0 : -1}
          aria-expanded={active === i}
          aria-controls={`${idPrefix}-sub`}
          bind:this={triggerEls[i]}
          onclick={() => open(i)}
          onfocus={() => open(i)}
          onkeydown={(e) => onTriggerKeydown(e, i)}
        >
          <span>{group.name}</span>
          <svg class="chev" viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M6 3.5 10.5 8 6 12.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </li>
    {/each}
  </ul>

  <ul class="submenu ui-well" id={`${idPrefix}-sub`} aria-label={currentGroup.name} bind:this={subEl}>
    {#each currentGroup.items as item, k}
      <li>
        <button
          type="button"
          class="sub-item"
          bind:this={subItemEls[k]}
          onclick={() => pickItem(item)}
          onkeydown={(e) => onSubItemKeydown(e, k)}
        >
          {item}
        </button>
      </li>
    {/each}
  </ul>

  {#if isAim}
    <svg
      class="aim"
      class:is-visible={Boolean(visibleTriangle)}
      class:is-holding={Boolean(grace)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${idPrefix}-aim-fill`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="var(--ui-accent)" stop-opacity="0.36" />
          <stop offset="1" stop-color="var(--ui-accent)" stop-opacity="0.12" />
        </linearGradient>
      </defs>
      {#if visibleTriangle}
        <polygon
          class="aim-area"
          style:fill={grace ? `url(#${idPrefix}-aim-fill)` : undefined}
          points={`${visibleTriangle.apex.x},${visibleTriangle.apex.y} ${visibleTriangle.top.x},${visibleTriangle.top.y} ${visibleTriangle.bottom.x},${visibleTriangle.bottom.y}`}
        />
        <circle class="aim-apex" r="3.5" cx={visibleTriangle.apex.x} cy={visibleTriangle.apex.y} />
      {/if}
    </svg>
  {/if}
</div>

<div class="stage-foot">
  <p
    class="ui-hint"
    class:is-hit={statusState === 'hit'}
    class:is-miss={statusState === 'miss'}
    aria-hidden={statusText ? 'true' : undefined}
  >
    {#if statusText}
      {statusText}
    {:else}
      <span class="ui-hint-pointer">Point at Fruit, then move straight to Passionfruit.</span>
      <span class="ui-hint-touch">Play the demo to see the diagonal sweep.</span>
    {/if}
  </p>
</div>

<p class="vh" aria-live="polite">{statusText}</p>

<style>
  .stage {
    position: relative;
    flex: 1 1 auto;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: 10px;
    align-content: center;
    user-select: none;
    -webkit-user-select: none;
  }

  .menu,
  .submenu {
    display: grid;
    align-content: start;
  }

  .menu {
    gap: 4px;
  }

  .submenu {
    grid-auto-rows: 48px;
    margin-block: -2px;
    overflow: hidden;
  }

  .submenu li {
    display: grid;
  }

  .menu-item,
  .sub-item {
    display: flex;
    align-items: center;
    width: 100%;
    height: 44px;
    padding: 0 10px 0 12px;
    border: 0;
    background: transparent;
    text-align: left;
    font-weight: 500;
    letter-spacing: -0.01em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    -webkit-tap-highlight-color: transparent;
  }

  .submenu li + li .sub-item {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .menu-item {
    justify-content: space-between;
    gap: 8px;
    border-radius: var(--r-control);
    cursor: default;
    transition:
      background-color 110ms ease,
      color 110ms ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .menu-item:hover {
      background: var(--ui-sunken);
    }

    .sub-item:hover {
      background-color: var(--ui-accent-soft);
      color: var(--ui-accent-ink);
    }
  }

  .menu-item[aria-expanded='true'] {
    background: var(--ui-accent);
    color: #ffffff;
  }

  .menu-item.is-held {
    outline: 1.5px dashed var(--ui-accent);
    outline-offset: -3px;
    background: var(--ui-accent-soft);
  }

  .chev {
    flex: none;
    width: 14px;
    height: 14px;
    opacity: 0.6;
    transition:
      transform var(--t-settle) var(--ease-spring),
      opacity 110ms ease;
  }

  .menu-item[aria-expanded='true'] .chev {
    transform: translateX(1.5px);
    opacity: 0.9;
  }

  .sub-item {
    height: 100%;
    min-height: 44px;
    cursor: pointer;
    transition:
      background-color 100ms ease,
      color 100ms ease;
  }

  .sub-item:active {
    background-color: var(--ui-accent-strong);
  }

  .sub-item:focus-visible {
    outline-offset: -2px;
    border-radius: 0;
  }

  .submenu li:first-child .sub-item {
    border-top-left-radius: var(--r-well);
    border-top-right-radius: var(--r-well);
  }

  .submenu li:last-child .sub-item {
    border-bottom-left-radius: var(--r-well);
    border-bottom-right-radius: var(--r-well);
  }

  .aim {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    opacity: 0;
    transition: opacity 120ms ease;
  }

  .aim.is-visible {
    opacity: 1;
  }

  .aim-area {
    fill: var(--ui-accent-soft);
    stroke: var(--ui-accent);
    stroke-width: 1.5;
    stroke-dasharray: 4 3.5;
    stroke-linejoin: round;
  }

  .aim.is-holding .aim-area {
    fill: var(--ui-accent-strong);
    stroke-dasharray: none;
  }

  .aim-apex {
    fill: var(--ui-accent);
    stroke: #ffffff;
    stroke-width: 2;
    paint-order: stroke;
  }

  .stage-foot {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: auto;
  }

  @media (forced-colors: active) {
    .menu-item {
      border: 1px solid transparent;
    }

    .menu-item[aria-expanded='true'] {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
    }

    .submenu li + li .sub-item {
      border-top: 1px solid CanvasText;
    }
  }
</style>
