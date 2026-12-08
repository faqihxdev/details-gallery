<script lang="ts">
  import { onDestroy } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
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
  let ghost = $state<Point | null>(null);
  let replaying = $state(false);

  let restTimer: ReturnType<typeof setTimeout> | undefined;
  let cleanupTimer: ReturnType<typeof setTimeout> | undefined;
  let replayFrame = 0;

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

  function stopReplay() {
    if (replayFrame) {
      cancelAnimationFrame(replayFrame);
      replayFrame = 0;
    }
    if (cleanupTimer !== undefined) {
      clearTimeout(cleanupTimer);
      cleanupTimer = undefined;
    }
    replaying = false;
    ghost = null;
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
    if (replaying) stopReplay();
    const target = e.target as HTMLElement | null;
    const trigger = target?.closest<HTMLElement>('.menu-item');
    const index = trigger ? Number(trigger.dataset.index) : -1;
    const overSub = target ? subEl.contains(target) : false;
    processPoint(toLocal(e), index, overSub);
  }

  function onPointerLeave() {
    if (replaying) return;
    endGrace();
    zone = null;
    lastPoint = null;
  }

  function replaySweep() {
    if (!stageEl || !subEl) return;
    stopReplay();
    endGrace();
    active = 0;
    zone = null;
    lastPoint = null;
    statusText = '';
    statusState = null;

    const sRect = stageEl.getBoundingClientRect();
    const fruitRect = triggerEls[0]?.getBoundingClientRect();
    const subRect = subEl.getBoundingClientRect();
    if (!fruitRect) return;

    const triggerBoxes = triggerEls.map((el) => {
      const tr = el?.getBoundingClientRect();
      return tr
        ? {
            left: tr.left - sRect.left,
            right: tr.right - sRect.left,
            top: tr.top - sRect.top,
            bottom: tr.bottom - sRect.top,
          }
        : null;
    });
    const subBox = {
      left: subRect.left - sRect.left,
      right: subRect.right - sRect.left,
      top: subRect.top - sRect.top,
      bottom: subRect.bottom - sRect.top,
    };

    const start: Point = {
      x: fruitRect.left - sRect.left + fruitRect.width * 0.42,
      y: fruitRect.top - sRect.top + fruitRect.height * 0.5,
    };
    const end: Point = {
      x: subBox.left + (subBox.right - subBox.left) * 0.42,
      y: subBox.bottom - 22,
    };

    if (prefersReducedMotion.current) {
      if (isAim) {
        active = 0;
        lastPoint = start;
        grace = triangleFrom(start);
        heldIndex = 1;
        statusText = `Picked ${TARGET}.`;
        statusState = 'hit';
        if (stageEl) playTactile(stageEl, 'select', 1.2);
      } else {
        active = 3;
        statusText = `Swapped to ${GROCERIES[3].name} before reaching ${TARGET}.`;
        statusState = 'miss';
        if (stageEl) playTactile(stageEl, 'miss', 1);
      }
      return;
    }

    const duration = 900;
    const startAt = performance.now();
    replaying = true;
    ghost = start;
    processPoint(start, 0, false);

    const step = (now: number) => {
      const t = Math.min(1, (now - startAt) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const p: Point = {
        x: start.x + (end.x - start.x) * eased,
        y: start.y + (end.y - start.y) * eased,
      };
      ghost = p;

      let hitIndex = -1;
      for (let i = 0; i < triggerBoxes.length; i++) {
        const tr = triggerBoxes[i];
        if (!tr) continue;
        if (p.x >= tr.left && p.x <= tr.right && p.y >= tr.top && p.y <= tr.bottom) {
          hitIndex = i;
          break;
        }
      }
      const overSub =
        p.x >= subBox.left && p.x <= subBox.right && p.y >= subBox.top && p.y <= subBox.bottom;

      processPoint(p, hitIndex, overSub);

      if (t < 1) {
        replayFrame = requestAnimationFrame(step);
        return;
      }

      replayFrame = 0;
      replaying = false;
      const landed = GROCERIES[active].items.at(-1) ?? TARGET;
      if (landed === TARGET) {
        statusText = `Picked ${TARGET}.`;
        statusState = 'hit';
        if (stageEl) playTactile(stageEl, 'select', 1.2);
      } else {
        statusText = `Swapped to ${GROCERIES[active].name} before reaching ${TARGET}.`;
        statusState = 'miss';
        if (stageEl) playTactile(stageEl, 'miss', 1);
      }
      cleanupTimer = setTimeout(() => {
        cleanupTimer = undefined;
        if (!replaying) {
          ghost = null;
          endGrace();
          zone = null;
          lastPoint = null;
        }
      }, 650);
    };

    replayFrame = requestAnimationFrame(step);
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
  }

  onDestroy(() => {
    clearRestTimer();
    stopReplay();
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

  {#if ghost}
    <span
      class="ghost-pointer"
      style:transform={`translate(${ghost.x.toFixed(1)}px, ${ghost.y.toFixed(1)}px)`}
      aria-hidden="true"
    ></span>
  {/if}
</div>

<div class="stage-foot">
  <button
    type="button"
    class="key key-small replay-btn"
    disabled={replaying}
    onclick={replaySweep}
  >
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5 3.5 12.5 8 5 12.5Z" />
    </svg>
    Replay path
  </button>

  <p
    class="status"
    class:is-hit={statusState === 'hit'}
    class:is-miss={statusState === 'miss'}
    aria-hidden={statusText ? 'true' : undefined}
  >
    {#if statusText}
      {statusText}
    {:else}
      <span class="status-idle-pointer">Point at Fruit, then move straight to Passionfruit.</span>
      <span class="status-idle-touch">Press Replay path to see the diagonal sweep.</span>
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
    grid-auto-rows: 1fr;
    align-content: stretch;
    border: 0;
    border-radius: 13px;
    background: #e1e5e8;
    box-shadow: inset 0 0 0 1px #cfd5da;
    overflow: hidden;
  }

  :global(.specimen-with) .submenu {
    background: #f1f5fa;
    box-shadow: inset 0 0 0 1px #dbe3ee;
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
    border-top: 0;
    box-shadow:
      inset 0 1px 0 hsl(var(--fn-shadow-hue) / 0.085),
      inset 0 2px 0 rgb(255 255 255 / 0.4);
  }

  .menu-item {
    justify-content: space-between;
    gap: 8px;
    border-radius: 9px;
    cursor: default;
    transition:
      background-color 110ms ease,
      color 110ms ease,
      box-shadow 140ms ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .menu-item:hover {
      background: hsl(var(--fn-shadow-hue) / 0.06);
    }

    .sub-item:hover {
      background-color: var(--aim-soft);
      color: var(--aim-ink);
    }
  }

  .menu-item[aria-expanded='true'] {
    background: #596268;
    color: #ffffff;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.2),
      0 2px 6px rgba(16, 26, 40, 0.16);
  }

  :global(.specimen-with) .menu-item[aria-expanded='true'] {
    background: linear-gradient(155deg, var(--pm-hi), var(--pm-c) 56%, var(--pm-k));
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.34),
      0 4px 12px color-mix(in srgb, var(--pm-c) 34%, transparent);
  }

  .menu-item.is-held {
    outline: 1.5px dashed var(--aim);
    outline-offset: -3px;
    background: var(--aim-soft);
  }

  .chev {
    flex: none;
    width: 14px;
    height: 14px;
    opacity: 0.6;
    transition:
      transform 300ms var(--fn-spring),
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
    background-color: var(--aim-strong);
  }

  .sub-item:focus-visible {
    outline-offset: -3px;
    border-radius: 10px;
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
    fill: color-mix(in srgb, var(--aim) 10%, transparent);
    stroke: var(--aim);
    stroke-width: 1.25;
    stroke-dasharray: 4 3.5;
    stroke-linejoin: round;
  }

  .aim.is-holding {
    filter: drop-shadow(0 0 5px color-mix(in srgb, var(--aim) 30%, transparent));
  }

  .aim.is-holding .aim-area {
    fill: var(--aim-strong);
    stroke-width: 1.5;
    stroke-dasharray: none;
  }

  .aim-apex {
    fill: var(--aim);
    stroke: #ffffff;
    stroke-width: 2;
    paint-order: stroke;
  }

  .ghost-pointer {
    position: absolute;
    top: -6px;
    left: -6px;
    z-index: 3;
    width: 12px;
    height: 12px;
    border: 2px solid #ffffff;
    border-radius: 50%;
    background: var(--ink);
    box-shadow: 0 2px 5px rgb(0 0 0 / 0.35);
    pointer-events: none;
  }

  .stage-foot {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: auto;
  }

  .replay-btn {
    display: none;
    align-self: flex-start;
  }

  @media (hover: none) {
    .replay-btn {
      display: inline-flex;
    }
  }

  .status {
    min-height: 36px;
    color: var(--muted);
    font-size: 0.875rem;
  }

  .status.is-hit {
    color: var(--ok);
  }

  .status.is-miss {
    color: var(--error);
  }
</style>
