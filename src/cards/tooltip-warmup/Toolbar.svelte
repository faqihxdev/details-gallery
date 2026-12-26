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
  /** The tools whose label has shown. Each leaves its name behind. */
  let named = $state<Record<string, boolean>>({});
  /** Time spent waiting for a label, in ms. */
  let waited = $state(0);
  let result = $state('');
  let tone = $state<'' | 'hit' | 'miss'>('');

  let hoverIndex: number | null = null;
  /** When the pointer came to a tool that has not shown its label yet, or 0. */
  let since = 0;
  /** Since the group last warmed up: the labels that came at once, and the tools left without one. */
  let answered = 0;
  let passed = 0;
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

  function show(index: number, atOnce: boolean) {
    if (openIndex === index) return;
    openIndex = index;
    instant = atOnce;
    since = 0;
    named[TOOLS[index].id] = true;
    const el = toolEl(index);
    if (el) playTactile(el, 'tip');
  }

  // Both bars keep the time. Only the shared one lets a warm group answer at once.
  function enter(index: number) {
    hoverIndex = index;
    clearTimeout(openTimer);
    clearTimeout(coolTimer);

    const again = isWarm;
    if (again) phase = 'warm';
    if (openIndex === index) return;
    if (!again) {
      phase = 'warming';
      answered = passed = 0;
    }
    since = performance.now();

    if (shared && again) {
      show(index, true);
      answered += 1;
      tone = 'hit';
      result = `${answered} ${answered === 1 ? 'name' : 'names'} came at once, after one wait.`;
      return;
    }

    openTimer = window.setTimeout(() => {
      phase = 'warm';
      waited += WARMUP_MS;
      show(index, false);
      tone = again ? 'miss' : '';
      result = `${TOOLS[index].label} came after ${again ? 'another ' : ''}${WARMUP_MS}\u00a0ms.`;
    }, WARMUP_MS);
  }

  function leave() {
    // Crossing a cold bar is no wait. Someone who has read one label is reading.
    if (since && isWarm) {
      waited += performance.now() - since;
      passed += 1;
      tone = 'miss';
      result = `Passed ${passed} ${passed === 1 ? 'tool' : 'tools'} without a name. Each one starts a new wait.`;
    }
    since = 0;
    hoverIndex = null;
    suppressTouchToggle = false;
    clearTimeout(openTimer);
    clearTimeout(touchTimer);
    openIndex = null;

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
    const labelled = openIndex === index;
    if (hoverIndex !== index) {
      if (hoverIndex !== null) leave();
      enter(index);
    }
    suppressTouchToggle = !labelled;
    clearTimeout(touchTimer);
    touchTimer = window.setTimeout(leave, TOUCH_HOLD_MS);
  }

  // Moving focus is deliberate, so the label needs no delay to filter it.
  function onFocus(e: FocusEvent, index: number) {
    tabStop = index;
    if (!(e.currentTarget as HTMLElement).matches(':focus-visible')) return;
    clearTimeout(openTimer);
    focusOpen = true;
    show(index, true);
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

<div class="sheet ui-well">
  <div class="note">
    <p class="note-title">Saturday market</p>
    <p>Bring cash. The fish stall takes no cards.</p>
    <p class={['picked', TOOLS.filter(({ id }) => pressed[id]).map(({ id }) => `is-${id}`)]}><mark>Go before nine.</mark></p>
  </div>

  <div class="bar" role="toolbar" aria-label="Formatting" bind:this={barEl}>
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

        {#if named[tool.id]}
          <span class="tip" class:is-open={openIndex === index} class:is-instant={instant} aria-hidden="true">{tool.label}</span>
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
  <span class="ui-stat">Names <span class="ui-count">{Object.keys(named).length} of {TOOLS.length}</span></span>
  <span class="ui-stat">
    Waited
    <span class="ui-count" class:is-ok={tone === 'hit'} class:is-error={tone === 'miss'}>{(waited / 1000).toFixed(1)} s</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={tone === 'hit'} class:is-miss={tone === 'miss'}>
  {#if result}
    {result}
  {:else}
    <span class="ui-hint-pointer">Rest on one tool until its name shows, then sweep along the bar.</span>
    <span class="ui-hint-touch">Tap one tool, wait for its name, then tap along the bar.</span>
  {/if}
</p>

<style>
  .sheet {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    background: var(--ui-surface);
  }

  .note {
    flex: 1 1 auto;
    display: grid;
    align-content: start;
    gap: var(--s-1);
    padding: var(--s-4) var(--s-4) 48px;
  }

  .note-title {
    font-size: 1rem;
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .picked {
    position: relative;
    height: 1.5em;
  }

  .picked mark {
    padding: 2px 0;
    background: var(--ui-accent-strong);
    color: inherit;
  }

  .is-bold {
    font-weight: 700;
  }

  .is-italic {
    font-style: italic;
  }

  .is-link mark {
    color: var(--ui-accent-ink);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .is-code {
    font-family: var(--font-mono);
    font-size: var(--fs-small);
  }

  .is-list {
    padding-left: 14px;
  }

  .is-list::before {
    content: '';
    position: absolute;
    top: calc(50% - 3px);
    left: 2px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--ui-ink);
  }

  .is-quote::after {
    content: '';
    position: absolute;
    inset: 0 auto 0 -10px;
    width: 3px;
    border-radius: 2px;
    background: var(--ui-accent-vivid);
  }

  .bar {
    display: flex;
    margin: 0 1px 1px;
    border-top: 1px solid var(--ui-line);
    border-radius: 0 0 11px 11px;
    background: var(--ui-sunken);
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  /* Slots touch, so a pointer sweeping the row is always over exactly one tool. */
  .tool-slot {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
  }

  .tool {
    display: grid;
    place-items: center;
    width: 100%;
    height: 48px;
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
    transition:
      background-color var(--t-quick) ease,
      box-shadow var(--t-quick) ease,
      color var(--t-quick) ease,
      transform var(--t-spring) var(--ease-spring);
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
      background: var(--ui-surface);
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

  /* The name a label leaves behind once it has closed. */
  .tip {
    position: absolute;
    bottom: calc(100% + 9px);
    left: 50%;
    padding: 5px 6px 6px;
    border-radius: var(--r-chip);
    outline: 1px dashed var(--ui-accent-vivid);
    outline-offset: -1px;
    color: var(--ui-accent-ink);
    font-size: var(--fs-micro);
    font-weight: 500;
    line-height: 1.15;
    white-space: nowrap;
    pointer-events: none;
    translate: -50% 0;
  }

  .tip.is-open {
    z-index: 2;
    outline: none;
    background: var(--ui-ink);
    box-shadow: var(--ui-float);
    color: #ffffff;
    pointer-events: auto;
    animation: tip-in var(--t-quick) var(--ease-settle) both;
  }

  .tip.is-instant {
    animation: none;
  }

  /* Bridges the gap down to the tool so the pointer can travel onto the label. */
  .tip.is-open::before {
    content: '';
    position: absolute;
    top: 100%;
    right: 0;
    left: 0;
    height: 14px;
  }

  .tip.is-open::after {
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

  .ui-meter-label {
    min-width: 2.6em;
  }

  .ui-meter-value {
    min-width: 6ch;
    text-align: right;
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
    .tip.is-open {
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

    .tip.is-open {
      outline: 1px solid CanvasText;
      background: Canvas;
    }
  }
</style>
