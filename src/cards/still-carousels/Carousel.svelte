<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { ADVANCE_MS, MISS_MS, SLIDE_MS, SLIDES, seconds } from './slides';

  interface Props {
    mode: 'timed' | 'still';
    /** With: marks the strip of slides and the ones out of reach. */
    showStrip?: boolean;
    /** Without: shows the timer that moves the slides. */
    showTimer?: boolean;
    /** Without: holds the timer from the tray, outside the carousel itself. */
    paused?: boolean;
    idPrefix: string;
  }

  type Tone = 'hit' | 'miss' | null;
  type Move = 'button' | 'key' | 'tab' | 'swipe' | 'peek';

  interface Drag {
    id: number;
    x0: number;
    y0: number;
    active: boolean;
  }

  const LAST = SLIDES.length - 1;
  const DRAG_START_PX = 8;
  /** Past either end a drag still follows the finger, but only partly, so the end is felt. */
  const EDGE_PULL = 0.3;

  let { mode, showStrip = false, showTimer = false, paused = false, idPrefix }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let viewportEl: HTMLDivElement | undefined = $state();
  let slideEls: (HTMLDivElement | undefined)[] = $state([]);
  let actionEls: (HTMLButtonElement | undefined)[] = $state([]);
  let tabEls: (HTMLButtonElement | undefined)[] = $state([]);

  let index = $state(0);
  let cycle = $state(0);
  let selfMoves = $state(0);
  let moves = $state(0);
  let missed = $state(0);
  let opened = $state(0);
  let hint = $state('');
  let tone = $state<Tone>(null);
  let hintAnnounced = $state(false);
  let announcement = $state('');
  let pageVisible = $state(typeof document === 'undefined' || document.visibilityState === 'visible');
  let dragDx = $state(0);
  let dragging = $state(false);

  let left = ADVANCE_MS;
  let changedAt = -Infinity;
  let changedFrom = 0;
  let hovering = false;
  let pressed: { slide: number; shown: number } | null = null;
  let drag: Drag | null = null;
  let suppressClick = false;

  const timed = $derived(mode === 'timed');
  const running = $derived(timed && !paused && pageVisible);
  const touched = $derived(moves > 0 || opened > 0);
  const shift = $derived(!timed && index === LAST ? ' + (100% - var(--slide-w))' : '');
  const offset = $derived(
    `translateX(calc(${-index} * (var(--slide-w) + var(--gap))${shift} + ${dragDx}px))`,
  );

  // The remaining time survives a pause, so the timer picks up where it stopped.
  $effect(() => {
    if (!running) return;
    let startedAt = performance.now();
    let id = setTimeout(function step() {
      advanceByItself();
      left = ADVANCE_MS;
      startedAt = performance.now();
      id = setTimeout(step, ADVANCE_MS);
    }, left);
    return () => {
      clearTimeout(id);
      left = Math.max(0, left - (performance.now() - startedAt));
    };
  });

  function say(text: string, nextTone: Tone, spoken: string | null = text) {
    hint = text;
    tone = nextTone;
    hintAnnounced = spoken !== null;
    if (spoken !== null) announcement = spoken;
  }

  const headingOf = (i: number) => `“${SLIDES[i].heading}”`;

  function advanceByItself() {
    const from = index;
    index = from === LAST ? 0 : from + 1;
    changedAt = performance.now();
    changedFrom = from;
    selfMoves += 1;
    cycle += 1;

    // Hints about the timer are not announced: it fires every few seconds and would talk over everything.
    const focusAt = actionEls.findIndex((el) => el !== undefined && el === document.activeElement);
    if (focusAt !== -1 && focusAt !== index) {
      say(`Moved on while slide ${focusAt + 1}’s button had focus. That button is now out of sight.`, 'miss', null);
    } else if (hovering) {
      say('Moved on while the pointer was over it.', 'miss', null);
    }
  }

  async function go(next: number, how: Move) {
    if (timed || next < 0 || next > LAST || next === index) return;
    const hadFocus = Boolean(slideEls[index]?.contains(document.activeElement));
    index = next;
    moves += 1;
    const where = `Slide ${next + 1} of ${SLIDES.length}`;
    say(`${where} stays until you move it.`, 'hit', how === 'tab' ? null : `${where}: ${SLIDES[next].heading}`);
    if (viewportEl) playTactile(viewportEl, 'detent', 0.7);
    if (hadFocus) {
      await tick();
      actionEls[next]?.focus({ preventScroll: true });
    }
  }

  function open(i: number, el: HTMLElement) {
    opened += 1;
    if (!timed) {
      say(`Opened ${headingOf(i)}, the slide on screen.`, 'hit');
      return;
    }
    const since = performance.now() - changedAt;
    if (i !== index) {
      missed += 1;
      say(`Opened ${headingOf(i)}, from slide ${i + 1}, which is out of sight.`, 'miss');
    } else if (since < MISS_MS) {
      missed += 1;
      say(`Opened ${headingOf(i)}. It replaced ${headingOf(changedFrom)} ${seconds(since)} before the press.`, 'miss');
    } else {
      say(`Opened ${headingOf(i)}.`, null);
      return;
    }
    playTactile(el, 'miss', 0.6);
  }

  function onActionPointerDown(i: number) {
    if (timed) pressed = { slide: i, shown: index };
  }

  // A button that slides away between press and release gets no click at all.
  function onStagePointerUp(e: PointerEvent) {
    const press = pressed;
    pressed = null;
    if (!press || !timed) return;
    const stillThere = e.target instanceof Node && actionEls[press.slide]?.contains(e.target);
    if (press.shown === index && stillThere) return;
    missed += 1;
    say(`The slide moved between press and release, so ${headingOf(press.slide)} never opened.`, 'miss');
    if (stageEl) playTactile(stageEl, 'miss', 0.6);
  }

  function onActionFocus(i: number) {
    if (timed && i !== index) say(`Focus is on slide ${i + 1}’s button, which is out of sight.`, 'miss');
  }

  function onNavKeydown(e: KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    void go(index + (e.key === 'ArrowRight' ? 1 : -1), 'key');
  }

  function onTabKeydown(e: KeyboardEvent, i: number) {
    let next: number;
    if (e.key === 'ArrowRight') next = Math.min(LAST, i + 1);
    else if (e.key === 'ArrowLeft') next = Math.max(0, i - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = LAST;
    else return;
    e.preventDefault();
    void go(next, 'tab');
    tabEls[next]?.focus();
  }

  function onPointerEnter(e: PointerEvent) {
    if (e.pointerType !== 'touch') hovering = true;
  }

  function onPointerLeave() {
    hovering = false;
  }

  function onPointerDown(e: PointerEvent) {
    suppressClick = false;
    if (timed || !e.isPrimary || e.button !== 0) return;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, active: false };
  }

  function onPointerMove(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.active) {
      if (Math.abs(dx) < DRAG_START_PX && Math.abs(dy) < DRAG_START_PX) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        drag = null;
        return;
      }
      drag.active = true;
      dragging = true;
      viewportEl?.setPointerCapture(e.pointerId);
    }
    const pastEnd = (dx > 0 && index === 0) || (dx < 0 && index === LAST);
    dragDx = pastEnd ? dx * EDGE_PULL : dx;
  }

  function endDrag(e: PointerEvent, cancelled: boolean) {
    if (!drag || e.pointerId !== drag.id) return;
    const wasActive = drag.active;
    const dx = dragDx;
    drag = null;
    dragging = false;
    dragDx = 0;
    if (!wasActive) return;
    suppressClick = true;
    if (cancelled || !viewportEl) return;
    const threshold = Math.min(64, viewportEl.clientWidth * 0.2);
    if (dx <= -threshold) void go(index + 1, 'swipe');
    else if (dx >= threshold) void go(index - 1, 'swipe');
  }

  // Slides out of view are inert, so a press on the next slide's edge lands here.
  function onViewportClick(e: MouseEvent) {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    const current = slideEls[index];
    if (timed || !current || (e.target instanceof Node && current.contains(e.target))) return;
    const rect = current.getBoundingClientRect();
    if (e.clientX > rect.right) void go(index + 1, 'peek');
    else if (e.clientX < rect.left) void go(index - 1, 'peek');
  }
</script>

<svelte:document onvisibilitychange={() => (pageVisible = document.visibilityState === 'visible')} />

<div
  class="stage ui-well"
  class:is-still={!timed}
  class:show-strip={!timed && showStrip}
  role="group"
  aria-roledescription={timed ? undefined : 'carousel'}
  aria-labelledby={`${idPrefix}-title`}
  style:--slide={`${SLIDE_MS}ms`}
  bind:this={stageEl}
  onpointerenter={onPointerEnter}
  onpointerleave={onPointerLeave}
  onpointerup={onStagePointerUp}
  onpointercancel={() => (pressed = null)}
>
  <div class="bar">
    <span class="bar-title" id={`${idPrefix}-title`}>Featured</span>
    {#if !timed}
      <span class="bar-count">{index + 1} of {SLIDES.length}</span>
    {/if}
  </div>

  <div
    class="viewport"
    role="presentation"
    bind:this={viewportEl}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={(e) => endDrag(e, false)}
    onpointercancel={(e) => endDrag(e, true)}
    onclick={onViewportClick}
  >
    <div class="track" class:is-dragging={dragging} id={`${idPrefix}-slides`} style:transform={offset}>
      {#each SLIDES as slide, i (slide.id)}
        <div
          class="slide"
          class:is-current={i === index}
          id={`${idPrefix}-slide-${i}`}
          role={timed ? undefined : 'tabpanel'}
          aria-labelledby={timed ? undefined : `${idPrefix}-tab-${i}`}
          inert={!timed && i !== index}
          bind:this={slideEls[i]}
        >
          <div class="slide-head">
            <span class="art" data-shape={slide.shape} aria-hidden="true"></span>
            <p class="slide-heading">{slide.heading}</p>
          </div>
          <p class="slide-text">{slide.text}</p>
          <button
            type="button"
            class="ui-btn ui-btn-sm slide-action"
            bind:this={actionEls[i]}
            onpointerdown={() => onActionPointerDown(i)}
            onfocus={() => onActionFocus(i)}
            onclick={(e) => open(i, e.currentTarget)}
          >
            {slide.action}
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9M8.75 4.25 12.5 8l-3.75 3.75" /></svg>
          </button>
        </div>
      {/each}
    </div>
  </div>

  {#if timed}
    <div class="controls" aria-hidden="true">
      <span class="pips">
        {#each SLIDES as slide, i (slide.id)}
          <i class:is-on={i === index}></i>
        {/each}
      </span>
    </div>
  {:else}
    <div class="controls">
      <button
        type="button"
        class="ui-btn nav"
        aria-label="Previous slide"
        aria-controls={`${idPrefix}-slides`}
        aria-disabled={index === 0 ? 'true' : undefined}
        onclick={() => go(index - 1, 'button')}
        onkeydown={onNavKeydown}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.75 3.5 5.25 8l4.5 4.5" /></svg>
      </button>
      <div class="picker" role="tablist" aria-label="Choose slide to display">
        {#each SLIDES as slide, i (slide.id)}
          <button
            type="button"
            class="dot"
            role="tab"
            id={`${idPrefix}-tab-${i}`}
            aria-label={`Slide ${i + 1}: ${slide.heading}`}
            aria-selected={i === index}
            aria-controls={`${idPrefix}-slide-${i}`}
            tabindex={i === index ? 0 : -1}
            bind:this={tabEls[i]}
            onclick={() => go(i, 'tab')}
            onkeydown={(e) => onTabKeydown(e, i)}
          >
            <span class="dot-mark" aria-hidden="true"></span>
          </button>
        {/each}
      </div>
      <button
        type="button"
        class="ui-btn nav"
        aria-label="Next slide"
        aria-controls={`${idPrefix}-slides`}
        aria-disabled={index === LAST ? 'true' : undefined}
        onclick={() => go(index + 1, 'button')}
        onkeydown={onNavKeydown}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.25 3.5 10.75 8l-4.5 4.5" /></svg>
      </button>
    </div>
  {/if}
</div>

{#if timed}
  <div class="ui-meter timer" class:is-off={!showTimer}>
    <span class="ui-meter-dot" class:is-lit={running}></span>
    <span class="ui-meter-label">{running ? 'Timer' : 'Paused'}</span>
    <span class="ui-meter-track">
      {#key cycle}
        <span class="ui-meter-fill timer-fill" class:is-held={!running} style:--advance={`${ADVANCE_MS}ms`}></span>
      {/key}
    </span>
    <span class="ui-meter-note">Every</span>
    <span class="ui-meter-value">{ADVANCE_MS / 1000} s</span>
  </div>
{:else}
  <div class="ui-meter strip-meter" class:is-off={!showStrip}>
    <span class="ui-meter-dot" class:is-lit={dragging}></span>
    <span class="ui-meter-label">Strip</span>
    <span class="strip" style:--i={index} aria-hidden="true">
      {#each SLIDES as slide, i (slide.id)}
        <span class="strip-cell" class:is-current={i === index}>{i + 1}</span>
      {/each}
      <span class="strip-window"></span>
    </span>
    <span class="ui-meter-note">Inert</span>
    <span class="ui-meter-value">{LAST} of {SLIDES.length}</span>
  </div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">
    Moved by itself
    <span class="ui-count" class:is-error={selfMoves > 0} class:is-ok={!timed && touched}>{selfMoves}</span>
  </span>
  <span class="ui-stat">
    Missed presses
    <span class="ui-count" class:is-error={missed > 0} class:is-ok={!timed && opened > 0}>{missed}</span>
  </span>
</p>

<p
  class="ui-hint"
  class:is-hit={tone === 'hit'}
  class:is-miss={tone === 'miss'}
  aria-hidden={hintAnnounced ? 'true' : undefined}
>
  {#if hint}
    {hint}
  {:else if timed}
    <span class="ui-hint-pointer">Read a slide, then press its button.</span>
    <span class="ui-hint-touch">Read a slide, then tap its button.</span>
  {:else}
    <span class="ui-hint-pointer">Read a slide, then move on with the arrows or the dots.</span>
    <span class="ui-hint-touch">Read a slide, then swipe or use the arrows.</span>
  {/if}
</p>
<p class="vh" aria-live="polite">{announcement}</p>

<style>
  .stage {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
    min-width: 0;
    padding: var(--s-2);
    user-select: none;
    -webkit-user-select: none;
  }

  .bar {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 24px;
    padding: 2px var(--s-1) 0;
  }

  .bar-title {
    font-size: var(--fs-small);
    font-weight: 600;
    letter-spacing: -0.012em;
  }

  .bar-count {
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
  }

  /* clip, not hidden: a hidden overflow can still be scrolled by focus, which would tear the strip. */
  .viewport {
    flex: 1 1 auto;
    display: flex;
    min-height: 0;
    overflow: clip;
    border-radius: var(--r-control);
  }

  .stage.is-still .viewport {
    touch-action: pan-y;
    cursor: grab;
  }

  .stage.is-still .viewport:active {
    cursor: grabbing;
  }

  .track {
    --gap: var(--s-2);
    --slide-w: 100%;
    flex: none;
    width: 100%;
    display: flex;
    gap: var(--gap);
    transition: transform var(--slide) var(--ease-settle);
  }

  .stage.is-still .track {
    --slide-w: 84%;
  }

  .track.is-dragging {
    transition: none;
  }

  .slide {
    position: relative;
    flex: 0 0 var(--slide-w);
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    padding: var(--s-3);
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  .slide-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .slide-heading {
    min-width: 0;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.014em;
    text-wrap: balance;
  }

  .slide-text {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.45;
    text-wrap: pretty;
  }

  .slide-action {
    align-self: flex-start;
    margin-top: auto;
    touch-action: manipulation;
  }

  /* ---------- Artwork: plain shapes in warm greys ---------- */
  .art {
    position: relative;
    flex: none;
    width: 36px;
    height: 36px;
    border-radius: var(--r-chip);
    background: #ebe7e1;
    box-shadow: inset 0 0 0 1px #dcd6ce;
  }

  .art::before,
  .art::after {
    content: '';
    position: absolute;
  }

  .art[data-shape='plate']::before {
    inset: 6px;
    border-radius: 50%;
    border: 2px solid #9c948a;
    background: #f6f3ef;
  }

  .art[data-shape='plate']::after {
    inset: 13px;
    border-radius: 50%;
    background: #cfc8be;
  }

  .art[data-shape='parcel']::before {
    left: 7px;
    right: 7px;
    top: 10px;
    bottom: 8px;
    border-radius: 2px;
    background: #b5ab9e;
  }

  .art[data-shape='parcel']::after {
    left: calc(50% - 2px);
    top: 10px;
    bottom: 8px;
    width: 4px;
    background: #8a8076;
  }

  .art[data-shape='lamp']::before {
    left: 8px;
    right: 8px;
    top: 7px;
    height: 11px;
    border-radius: 10px 10px 2px 2px;
    background: #a1988d;
  }

  .art[data-shape='lamp']::after {
    left: calc(50% - 1.5px);
    top: 18px;
    width: 3px;
    height: 11px;
    background: #8a8076;
    box-shadow: 0 10px 0 3px #8a8076;
    clip-path: inset(0 -6px -2px -6px);
  }

  .art[data-shape='letter']::before {
    left: 6px;
    right: 6px;
    top: 10px;
    bottom: 10px;
    border-radius: 2px;
    background: #f6f3ef;
    box-shadow: inset 0 0 0 1.5px #8a8076;
  }

  .art[data-shape='letter']::after {
    left: calc(50% - 6px);
    top: 7px;
    width: 12px;
    height: 12px;
    border-right: 1.5px solid #8a8076;
    border-bottom: 1.5px solid #8a8076;
    transform: rotate(45deg);
  }

  /* ---------- Show slides: what is out of reach ---------- */
  .slide::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: repeating-linear-gradient(
      -45deg,
      color-mix(in srgb, var(--ui-ink) 9%, transparent) 0 2px,
      transparent 2px 7px
    );
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--t-quick) ease;
  }

  .show-strip .slide:not(.is-current)::after {
    opacity: 1;
  }

  .show-strip .slide.is-current {
    box-shadow: inset 0 0 0 2px var(--ui-accent-vivid);
  }

  /* ---------- Controls ---------- */
  .controls {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
  }

  .pips {
    display: flex;
    gap: 6px;
    margin-inline: auto;
  }

  .pips i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--ui-line);
  }

  .pips i.is-on {
    background: var(--ui-muted);
  }

  .nav {
    width: 44px;
    padding: 0;
  }

  .nav[aria-disabled='true'] {
    color: color-mix(in srgb, var(--ui-ink) 32%, transparent);
    cursor: default;
  }

  @media (hover: hover) and (pointer: fine) {
    .nav[aria-disabled='true']:hover {
      background: var(--ui-surface);
      box-shadow: inset 0 0 0 1px var(--ui-line);
    }
  }

  .nav[aria-disabled='true']:active {
    transform: none;
  }

  .picker {
    display: flex;
  }

  .dot {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: var(--r-chip);
    background: transparent;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .dot:focus-visible {
    outline-offset: -4px;
  }

  .dot-mark {
    width: 8px;
    height: 8px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--ui-ink) 26%, transparent);
    transition:
      width var(--t-settle) var(--ease-settle),
      background-color var(--t-quick) ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .dot:hover .dot-mark {
      background: color-mix(in srgb, var(--ui-ink) 48%, transparent);
    }
  }

  .dot[aria-selected='true'] .dot-mark {
    width: 20px;
    background: var(--ui-accent-vivid);
  }

  /* ---------- Meters ---------- */
  .timer .ui-meter-label {
    min-width: 3.4em;
  }

  .timer-fill {
    animation: fill var(--advance) linear both;
  }

  .timer-fill.is-held {
    animation-play-state: paused;
  }

  .strip {
    position: relative;
    flex: 1;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 4px;
    min-width: 96px;
    height: 22px;
  }

  .strip-cell {
    display: grid;
    place-items: center;
    border-radius: 4px;
    background: repeating-linear-gradient(
      -45deg,
      color-mix(in srgb, var(--ui-ink) 12%, transparent) 0 2px,
      transparent 2px 6px
    );
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    line-height: 1;
  }

  .strip-cell.is-current {
    background: var(--ui-surface);
    color: var(--ui-ink);
  }

  .strip-window {
    position: absolute;
    top: -3px;
    bottom: -3px;
    left: calc((100% + 4px) / 4 * var(--i) - 3px);
    width: calc((100% - 12px) / 4 + 6px);
    border: 2px solid var(--ui-accent-vivid);
    border-radius: 6px;
    transition: left var(--slide) var(--ease-settle);
  }

  .strip-meter .ui-meter-value {
    min-width: 6ch;
    text-align: right;
  }

  @keyframes fill {
    from {
      transform: scaleX(0);
    }
    to {
      transform: scaleX(1);
    }
  }

  /* Slides change in place, and the timer bar fills in one step a second. */
  @media (prefers-reduced-motion: reduce) {
    .track,
    .strip-window,
    .dot-mark {
      transition: none;
    }

    .timer-fill {
      animation-timing-function: steps(4, end);
    }
  }
</style>
