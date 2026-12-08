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
    playTactile(e.currentTarget as Element, on ? 'latch-on' : 'latch-off');
  }

  onDestroy(() => {
    clearTimeout(openTimer);
    clearTimeout(coolTimer);
    clearTimeout(touchTimer);
  });
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div class="toolbar-bed">
  <div class="toolbar" role="toolbar" aria-label="Formatting" bind:this={barEl}>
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
          <span class="tool-cap">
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
    class="gauge"
    class:is-off={!showState}
    data-phase={phase}
    style:--warmup={`${WARMUP_MS}ms`}
    style:--cooldown={`${COOLDOWN_MS}ms`}
  >
    <span class="gauge-led" class:is-lit={isWarm}></span>
    <span class="gauge-label">{isWarm ? 'Warm' : 'Cold'}</span>
    <span class="gauge-bar"><span class="gauge-fill"></span></span>
    <span class="gauge-value">Delay {isWarm ? 0 : WARMUP_MS} ms</span>
  </div>
{:else}
  <div class="gauge-gap" aria-hidden="true"></div>
{/if}

<p class="tally">
  <span class="tally-item">Labels <span class="readout">{shown}</span></span>
  <span class="tally-item">Waited <span class="readout">{(waited / 1000).toFixed(1)} s</span></span>
</p>

<p class="status" class:is-hit={statusInstant}>
  {#if statusText}
    {statusText}
  {:else}
    <span class="status-idle-pointer">Point at one icon until its label appears, then sweep across.</span>
    <span class="status-idle-touch">Tap one icon to reveal its label, then tap across.</span>
  {/if}
</p>

<style>
  /* Vertically center the toolbar showcase inside the portrait card art window. */
  .toolbar-bed {
    flex: 1 1 auto;
    display: grid;
    place-items: center;
    padding: 56px 0 18px;
  }

  .toolbar {
    display: flex;
    padding: 4px 8px;
    border-radius: 15px;
    background: #dfe3e6;
    box-shadow: inset 0 0 0 1px #cdd3d8;
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  :global(.specimen-with) .toolbar {
    background: #eef3f8;
    box-shadow:
      inset 0 0 0 1px #d7e0eb,
      0 8px 20px -10px rgba(16, 30, 52, 0.14);
  }

  /* Slots touch, so a pointer sweeping the row is always over exactly one tool. */
  .tool-slot {
    position: relative;
    display: grid;
    place-items: center;
    width: 44px;
    height: 46px;
  }

  .tool {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: #46484d;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .tool-cap {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border: 1px solid transparent;
    border-radius: 9px;
    background:
      var(--fn-keycap-bg) padding-box,
      var(--fn-keycap-rim) border-box;
    box-shadow: var(--fn-shadow-keycap);
    transition:
      transform 380ms var(--fn-spring),
      box-shadow 200ms var(--fn-settle),
      color 120ms ease;
  }

  @media (max-width: 359px) {
    .toolbar {
      padding: 0;
    }

    .tool-cap {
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
      color: var(--ink);
    }

    .tool:hover .tool-cap {
      transform: translateY(-0.5px);
      background:
        var(--fn-keycap-hover-bg) padding-box,
        var(--fn-keycap-rim) border-box;
      box-shadow: var(--fn-shadow-keycap-hover);
    }
  }

  .tool[aria-pressed='true'] {
    color: var(--dot);
  }

  .tool[aria-pressed='true'] .tool-cap {
    transform: translateY(1px);
    background: color-mix(in srgb, var(--dot) 12%, #ffffff) padding-box,
      color-mix(in srgb, var(--dot) 44%, transparent) border-box;
    box-shadow: var(--fn-shadow-keycap-press);
  }

  .tool:active .tool-cap,
  .tool[aria-pressed='true']:active .tool-cap {
    transform: translateY(1.5px);
    box-shadow: var(--fn-shadow-keycap-press);
    transition:
      transform 60ms var(--fn-press-ease),
      box-shadow 60ms var(--fn-press-ease);
  }

  .tool:focus-visible {
    outline: none;
  }

  .tool:focus-visible .tool-cap {
    outline: 2px solid var(--aim);
    outline-offset: 2px;
  }

  .tip {
    position: absolute;
    bottom: calc(100% + 7px);
    left: 50%;
    z-index: 2;
    padding: 5px 9px 6px;
    border-radius: 8px;
    background: var(--fn-keycap-dark-bg);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.22),
      inset 0 -1px 0 rgb(0 0 0 / 0.45),
      0 1px 0 #0a0b0c,
      0 2px 4px rgb(20 20 22 / 0.28),
      0 7px 11px -4px rgb(20 20 22 / 0.34);
    color: #fcfbf8;
    font-size: 0.78rem;
    font-weight: 500;
    line-height: 1.15;
    letter-spacing: -0.005em;
    white-space: nowrap;
    translate: -50% 0;
    animation: tip-in 150ms var(--fn-settle) both;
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
    background: #17181b;
    transform: rotate(45deg);
  }

  .gauge[data-phase='warming'] .gauge-fill {
    transform: scaleX(1);
    transition: transform var(--warmup) linear;
  }

  .gauge[data-phase='warm'] .gauge-fill {
    transform: scaleX(1);
  }

  .gauge[data-phase='cooling'] .gauge-fill {
    transition: transform var(--cooldown) linear;
  }

  .gauge-gap {
    display: none;
  }

  @media (min-width: 820px) {
    .gauge-gap {
      display: block;
      min-height: 38px;
    }
  }

  .tally {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    color: var(--muted);
    font-size: 0.84rem;
    font-weight: 500;
  }

  .tally-item {
    display: inline-flex;
    align-items: center;
    gap: 9px;
  }

  .status {
    min-height: 1.55em;
    color: var(--muted);
  }

  .status.is-hit {
    color: var(--ok);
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

    .gauge[data-phase='warming'] .gauge-fill {
      transform: scaleX(0);
    }

    .gauge[data-phase='cooling'] .gauge-fill {
      transform: scaleX(1);
    }
  }
</style>
