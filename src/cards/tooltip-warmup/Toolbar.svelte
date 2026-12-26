<script lang="ts">
  import { onDestroy } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { COOLDOWN_MS, TOOLS, WARMUP_MS } from './tools';

  interface Props {
    mode: 'fixed' | 'warmup';
    showState?: boolean;
  }

  type Phase = 'cold' | 'warming' | 'warm' | 'cooling';

  /** A tap stands in for a hover this long on screens that cannot hover. */
  const TOUCH_HOLD_MS = 1800;

  let { mode, showState = false }: Props = $props();

  let barEl: HTMLDivElement | undefined = $state();
  let openIndex = $state<number | null>(null);
  let instant = $state(false);
  let phase = $state<Phase>('cold');
  let pressed = $state<Record<string, boolean>>({});
  let tabStop = $state(0);
  let shown = $state(0);
  let waited = $state(0);
  let statusText = $state('');
  let statusInstant = $state(false);

  let hoverIndex: number | null = null;
  let focusOpen = false;
  let suppressTouchToggle = false;
  let openTimer = 0;
  let coolTimer = 0;
  let touchTimer = 0;

  const shared = $derived(mode === 'warmup');
  const isWarm = $derived(phase === 'warm' || phase === 'cooling');

  function toolEl(index: number): HTMLButtonElement | undefined {
    return barEl?.querySelectorAll<HTMLButtonElement>('.tool')[index];
  }

  function show(index: number, delay: number) {
    const changed = openIndex !== index;
    openIndex = index;
    instant = delay === 0;
    if (!changed) return;

    shown += 1;
    waited += delay;
    statusInstant = delay === 0;
    statusText =
      delay === 0
        ? `${TOOLS[index].label} appeared at once.`
        : `${TOOLS[index].label} appeared after ${delay} ms.`;
    const el = toolEl(index);
    if (el) playTactile(el, 'tip');
  }

  function enter(index: number) {
    hoverIndex = index;
    clearTimeout(openTimer);

    if (shared && isWarm) {
      clearTimeout(coolTimer);
      phase = 'warm';
      show(index, 0);
      return;
    }
    if (openIndex === index) return;

    if (shared) phase = 'warming';
    openTimer = window.setTimeout(() => {
      if (shared) phase = 'warm';
      show(index, WARMUP_MS);
    }, WARMUP_MS);
  }

  function leave() {
    hoverIndex = null;
    suppressTouchToggle = false;
    clearTimeout(openTimer);
    clearTimeout(touchTimer);
    openIndex = null;
    if (!shared) return;

    if (phase === 'warming') {
      phase = 'cold';
    } else if (phase === 'warm') {
      phase = 'cooling';
      coolTimer = window.setTimeout(() => (phase = 'cold'), COOLDOWN_MS);
    }
  }

  function onPointerDown(e: PointerEvent, index: number) {
    if (e.pointerType !== 'touch') {
      suppressTouchToggle = false;
      return;
    }
    // First tap on a tool reveals its label under the warmup delay without
    // accidentally toggling formatting; a second tap while labelled toggles.
    suppressTouchToggle = openIndex !== index;
    if (hoverIndex !== index) {
      if (hoverIndex !== null) leave();
      enter(index);
    }
    clearTimeout(touchTimer);
    touchTimer = window.setTimeout(leave, TOUCH_HOLD_MS);
  }

  // Moving focus is deliberate, so the label needs no delay to filter it.
  function onFocus(e: FocusEvent, index: number) {
    tabStop = index;
    if (!(e.currentTarget as HTMLElement).matches(':focus-visible')) return;
    clearTimeout(openTimer);
    focusOpen = true;
    show(index, 0);
  }

  function onBlur() {
    if (!focusOpen) return;
    focusOpen = false;
    if (hoverIndex === null) openIndex = null;
  }

  function onKeydown(e: KeyboardEvent, index: number) {
    const last = TOOLS.length - 1;
    let next: number;
    if (e.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    else if (e.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    else return;
    e.preventDefault();
    toolEl(next)?.focus();
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || openIndex === null) return;
    clearTimeout(openTimer);
    openIndex = null;
  }

  function toggle(e: MouseEvent, index: number) {
    const suppress = suppressTouchToggle;
    suppressTouchToggle = false;
    if (suppress && e.detail !== 0) {
      return;
    }
    const tool = TOOLS[index];
    const on = !pressed[tool.id];
    pressed[tool.id] = on;
    playTactile(e.currentTarget as Element, on ? 'check-on' : 'check-off');
  }

  onDestroy(() => {
    clearTimeout(openTimer);
    clearTimeout(coolTimer);
    clearTimeout(touchTimer);
  });
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div class="toolbar-bed">
  <div class="toolbar ui-well" role="toolbar" aria-label="Formatting" bind:this={barEl}>
    {#each TOOLS as tool, index (tool.id)}
      <span
        class="tool-slot"
        role="presentation"
        onpointerenter={(e) => e.pointerType !== 'touch' && enter(index)}
        onpointerleave={(e) => e.pointerType !== 'touch' && leave()}
        onpointerdown={(e) => onPointerDown(e, index)}
        onpointercancel={() => {
          suppressTouchToggle = false;
        }}
      >
        <button
          type="button"
          class="tool"
          aria-label={tool.label}
          aria-pressed={pressed[tool.id] ?? false}
          tabindex={tabStop === index ? 0 : -1}
          onfocus={(e) => onFocus(e, index)}
          onblur={onBlur}
          onkeydown={(e) => onKeydown(e, index)}
          onclick={(e) => toggle(e, index)}
        >
          <span class="tool-face">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              {#each tool.paths as d}
                <path {d} />
              {/each}
            </svg>
          </span>
        </button>

        {#if openIndex === index}
          <span class="tip" class:is-instant={instant} aria-hidden="true">{tool.label}</span>
        {/if}
      </span>
    {/each}
  </div>
</div>

{#if shared}
  <div
    class="ui-meter"
    class:is-off={!showState}
    data-phase={phase}
    style:--warmup={`${WARMUP_MS}ms`}
    style:--cooldown={`${COOLDOWN_MS}ms`}
  >
    <span class="ui-meter-dot" class:is-lit={isWarm}></span>
    <span class="ui-meter-label">{isWarm ? 'Warm' : 'Cold'}</span>
    <span class="ui-meter-track"><span class="ui-meter-fill"></span></span>
    <span class="ui-meter-note">Delay</span>
    <span class="ui-meter-value">{isWarm ? 0 : WARMUP_MS} ms</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Labels <span class="ui-count">{shown}</span></span>
  <span class="ui-stat">Waited <span class="ui-count">{(waited / 1000).toFixed(1)} s</span></span>
</p>

<p class="ui-hint" class:is-hit={statusInstant}>
  {#if statusText}
    {statusText}
  {:else}
    <span class="ui-hint-pointer">Point at one icon until its label appears, then sweep across.</span>
    <span class="ui-hint-touch">Tap one icon to reveal its label, then tap across.</span>
  {/if}
</p>

<style>
  .toolbar-bed {
    flex: 1 1 auto;
    display: grid;
    place-items: center;
    padding: 56px 0 18px;
  }

  .toolbar {
    display: flex;
    max-width: 100%;
    padding: 4px 8px;
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  /* Slots touch, so a pointer sweeping the row is always over exactly one tool. */
  .tool-slot {
    position: relative;
    display: grid;
    place-items: center;
    flex: 0 1 44px;
    min-width: 0;
    height: 46px;
  }

  .tool {
    display: grid;
    place-items: center;
    width: 100%;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: var(--r-control);
    background: transparent;
    color: var(--ui-muted);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .tool-face {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    transition:
      background-color var(--t-quick) ease,
      box-shadow var(--t-quick) ease,
      color var(--t-quick) ease,
      transform var(--t-spring) var(--ease-spring);
  }

  @media (max-width: 359px) {
    .toolbar {
      padding: 0;
    }

    .tool-face {
      width: 34px;
      height: 34px;
    }
  }

  .tool svg {
    display: block;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (hover: hover) and (pointer: fine) {
    .tool:hover {
      color: var(--ui-ink);
    }

    .tool:hover .tool-face {
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-ink) 24%, transparent);
    }
  }

  .tool[aria-pressed='true'] {
    color: var(--ui-accent);
  }

  .tool[aria-pressed='true'] .tool-face {
    background: var(--ui-accent-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
  }

  .tool:active .tool-face {
    transform: scale(0.94);
    transition: transform var(--t-press) var(--ease-press);
  }

  .tool:focus-visible {
    outline: none;
  }

  .tool:focus-visible .tool-face {
    outline: 2px solid var(--ui-focus);
    outline-offset: 2px;
  }

  .tip {
    position: absolute;
    bottom: calc(100% + 7px);
    left: 50%;
    z-index: 2;
    padding: 5px 9px 6px;
    border-radius: var(--r-chip);
    background: var(--ui-ink);
    box-shadow: var(--ui-float);
    color: #ffffff;
    font-size: var(--fs-micro);
    font-weight: 500;
    line-height: 1.15;
    white-space: nowrap;
    translate: -50% 0;
    animation: tip-in 150ms var(--ease-settle) both;
  }

  .tip.is-instant {
    animation: none;
  }

  /* Bridges the gap down to the tool so the pointer can travel onto the label. */
  .tip::before {
    content: '';
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    height: 14px;
  }

  .tip::after {
    content: '';
    position: absolute;
    top: 100%;
    left: 50%;
    width: 8px;
    height: 8px;
    margin: -5px 0 0 -4px;
    border-radius: 1.5px;
    background: var(--ui-ink);
    transform: rotate(45deg);
  }

  .ui-meter[data-phase='warming'] .ui-meter-fill {
    transform: scaleX(1);
    transition: transform var(--warmup) linear;
  }

  .ui-meter[data-phase='warm'] .ui-meter-fill {
    transform: scaleX(1);
  }

  .ui-meter[data-phase='cooling'] .ui-meter-fill {
    transition: transform var(--cooldown) linear;
  }

  @keyframes tip-in {
    from {
      opacity: 0;
      transform: translateY(3px);
    }
  }

  /* Without motion the bar steps: empty until warm, full until cold. */
  @media (prefers-reduced-motion: reduce) {
    .tip {
      animation: none;
    }

    .ui-meter[data-phase='warming'] .ui-meter-fill {
      transform: scaleX(0);
    }

    .ui-meter[data-phase='cooling'] .ui-meter-fill {
      transform: scaleX(1);
    }
  }

  @media (forced-colors: active) {
    .tool-face {
      border: 1px solid ButtonText;
    }

    .tool[aria-pressed='true'] .tool-face {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
    }

    .tip {
      border: 1px solid CanvasText;
    }
  }
</style>
