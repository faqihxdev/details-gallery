<script lang="ts">
  import { onDestroy } from 'svelte';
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

  function onPointerMove(e: PointerEvent) {
    if (e.pointerType === 'touch' || !stageEl || !subEl) return;
    const target = e.target as HTMLElement | null;
    const trigger = target?.closest<HTMLElement>('.menu-item');
    const index = trigger ? Number(trigger.dataset.index) : -1;
    const overSub = target ? subEl.contains(target) : false;

    if (!isAim) {
      if (index >= 0) open(index);
      return;
    }

    const p = toLocal(e);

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
  }

  onDestroy(() => {
    clearRestTimer();
  });
</script>

<div
  class="stage"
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

  <ul class="submenu" id={`${idPrefix}-sub`} aria-label={currentGroup.name} bind:this={subEl}>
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
          <stop offset="0" stop-color="var(--aim)" stop-opacity="0.36" />
          <stop offset="1" stop-color="var(--aim)" stop-opacity="0.12" />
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

<p
  class="status"
  class:is-hit={statusState === 'hit'}
  class:is-miss={statusState === 'miss'}
  aria-live="polite"
>
  {statusText}
</p>

<style>
  .stage {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: 6px;
    user-select: none;
    -webkit-user-select: none;
  }

  .menu,
  .submenu {
    display: grid;
    align-content: start;
  }

  .submenu {
    background: var(--sunken);
    border: 1px solid var(--line);
    border-radius: var(--radius-control);
    overflow: hidden;
  }

  .menu-item,
  .sub-item {
    display: flex;
    align-items: center;
    width: 100%;
    height: 40px;
    padding: 0 10px 0 12px;
    border: 0;
    background: transparent;
    text-align: left;
    cursor: default;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .submenu li + li .sub-item {
    border-top: 1px solid var(--line);
  }

  .menu-item {
    justify-content: space-between;
    gap: 8px;
    border-radius: 7px;
  }

  .menu-item:hover {
    background: var(--sunken);
  }

  .menu-item[aria-expanded='true'] {
    background: var(--ink);
    color: var(--surface);
  }

  .menu-item.is-held {
    outline: 1.5px dashed var(--aim);
    outline-offset: -3px;
  }

  .chev {
    flex: none;
    width: 14px;
    height: 14px;
    opacity: 0.6;
  }

  .sub-item {
    cursor: pointer;
  }

  .sub-item:hover {
    background: var(--aim-soft);
  }

  .aim {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    opacity: 0;
  }

  .aim.is-visible {
    opacity: 1;
  }

  .aim-area {
    fill: var(--aim-soft);
    stroke: var(--aim);
    stroke-width: 1.25;
    stroke-dasharray: 4 3;
    stroke-linejoin: round;
  }

  .aim.is-holding .aim-area {
    fill: var(--aim-strong);
    stroke-dasharray: none;
  }

  .aim-apex {
    fill: var(--aim);
  }

  .status {
    min-height: 1.55em;
    color: var(--muted);
    font-size: 0.9375rem;
  }

  .status.is-hit {
    color: var(--ok);
  }

  .status.is-miss {
    color: var(--error);
  }
</style>
