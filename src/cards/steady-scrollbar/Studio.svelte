<script lang="ts">
  import { flushSync } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { CLASSES, STUDIO, VISIT, type Sheet } from './studio';

  interface Props {
    /** hidden: a dialog takes the scrollbar away, and its width with it. gutter: the width is kept. */
    mode: 'hidden' | 'gutter';
    showGutter?: boolean;
    open?: boolean;
  }

  let { mode, showGutter = true, open = $bindable(false) }: Props = $props();

  const keeps = $derived(mode === 'gutter');
  const uid = $props.id();

  /** The width of Chrome's scrollbar on Windows, measured. */
  const BAR = 15;

  interface Box {
    left: number;
    top: number;
    width: number;
    height: number;
  }

  let viewEl: HTMLDivElement | undefined = $state();
  let scrollEl: HTMLDivElement | undefined = $state();
  let trackEl: HTMLDivElement | undefined = $state();
  let visitEl: HTMLButtonElement | undefined = $state();
  let dialogEl: HTMLDivElement | undefined = $state();

  let sheet = $state<Sheet>(VISIT);
  let opened = $state(0);
  let moved = $state(0);
  let result = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });
  /** Where the buttons were before the page moved. */
  let spots = $state<Box[]>([]);

  let scrollTop = $state(0);
  let viewHeight = $state(0);
  let pageHeight = $state(0);
  let trackHeight = $state(0);

  let opener: HTMLElement | undefined;
  /** A click closes the dialog only if the press also started on the shade. */
  let pressedShade = false;

  const thumbHeight = $derived(pageHeight ? Math.max(28, (trackHeight * viewHeight) / pageHeight) : 0);
  const room = $derived(Math.max(0, pageHeight - viewHeight));
  const thumbTop = $derived(room ? (Math.min(scrollTop, room) / room) * (trackHeight - thumbHeight) : 0);

  function boxOf(el: HTMLElement): Box {
    const view = viewEl!.getBoundingClientRect();
    // The card is scaled while it is dealt.
    const scale = view.width / viewEl!.offsetWidth || 1;
    const box = el.getBoundingClientRect();
    return {
      left: (box.left - view.left) / scale,
      top: (box.top - view.top) / scale,
      width: box.width / scale,
      height: box.height / scale,
    };
  }

  /** Opens or closes, and measures how far that moved the button that was pressed. */
  function change(to: boolean, from: HTMLElement) {
    const before = boxOf(from);
    const visit = boxOf(visitEl!);
    flushSync(() => (open = to));
    if (!viewEl) return;
    const by = Math.round(boxOf(from).left - before.left);
    moved = Math.abs(by);
    // A button half under the header is marked only where it showed.
    const hidden = Math.max(0, (scrollEl?.offsetTop ?? 0) - before.top);
    const seen = { ...before, top: before.top + hidden, height: before.height - hidden };
    spots = to && by ? (from === visitEl ? [visit] : [visit, seen]) : [];
    if (by) {
      result = {
        text: to
          ? `The scrollbar went, and the page jumped ${moved}\u00a0px to the right.`
          : `The scrollbar came back, and the page jumped ${moved}\u00a0px to the left.`,
        tone: 'miss',
      };
    } else {
      result = { text: to ? 'The scrollbar went, and the page stayed where it was.' : 'The scrollbar came back, and nothing moved.', tone: 'hit' };
    }
    playTactile(viewEl, by ? 'miss' : to ? 'panel-open' : 'panel-close', 0.5);
  }

  function show(next: Sheet, from: HTMLElement) {
    if (open) return;
    sheet = next;
    opener = from;
    opened += 1;
    change(true, from);
  }

  function press(next: Sheet, from: HTMLElement) {
    show(next, from);
    dialogEl?.focus({ preventScroll: true });
  }

  /** For the tray, which keeps the focus. */
  export function visit() {
    if (visitEl) show(VISIT, visitEl);
  }

  export function close() {
    if (!open || !opener) return;
    // A press on the shade has already moved the focus from the dialog to whatever holds the whole card.
    const active = document.activeElement;
    const back = !active || active.contains(viewEl ?? null) || !!dialogEl?.contains(active);
    change(false, opener);
    if (back) opener.focus({ preventScroll: true });
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.isComposing) return;
    e.preventDefault();
    close();
  }

  function onShadeClick(e: MouseEvent) {
    if (pressedShade && e.target === e.currentTarget) close();
    pressedShade = false;
  }

  /** The drawn scrollbar scrolls like a real one: drag the thumb, or press the track to go one view. */
  let grab: { y: number; top: number } | null = null;

  function onBarDown(e: PointerEvent) {
    if (e.button !== 0 || !scrollEl || !trackEl) return;
    e.preventDefault();
    const y = e.clientY - trackEl.getBoundingClientRect().top;
    if (y < thumbTop || y > thumbTop + thumbHeight) {
      scrollEl.scrollBy({ top: (y < thumbTop ? -1 : 1) * viewHeight * 0.9 });
      return;
    }
    grab = { y: e.clientY, top: scrollEl.scrollTop };
    trackEl.setPointerCapture(e.pointerId);
  }

  function onBarMove(e: PointerEvent) {
    if (!grab || !scrollEl) return;
    const travel = trackHeight - thumbHeight;
    if (travel > 0) scrollEl.scrollTo({ top: grab.top + ((e.clientY - grab.y) / travel) * room, behavior: 'instant' });
  }
</script>

<div class="frame ui-well">
  <div class="view" class:is-open={open} class:is-kept={keeps} style:--bar={`${BAR}px`} bind:this={viewEl}>
    <div class="screen" inert={open}>
      <div class="head">
        <p class="brand">{STUDIO}</p>
        <button
          type="button"
          class="ui-btn ui-btn-sm"
          aria-haspopup="dialog"
          bind:this={visitEl}
          onclick={(e) => press(VISIT, e.currentTarget)}
        >
          {VISIT.title}
        </button>
      </div>
      <div
        class="scroll"
        role="region"
        aria-label={STUDIO}
        bind:this={scrollEl}
        bind:clientHeight={viewHeight}
        onscroll={() => (scrollTop = scrollEl?.scrollTop ?? 0)}
      >
        <div bind:offsetHeight={pageHeight}>
          <div class="intro">
            <h2>Winter classes</h2>
            <p>Small groups, warm room.</p>
          </div>
          <ul>
            {#each CLASSES as item (item.title)}
              <li>
                <span class="text">
                  <span class="name">{item.title}</span>
                  <span class="meta">{item.meta}</span>
                </span>
                <button
                  type="button"
                  class="ui-btn ui-btn-sm"
                  aria-haspopup="dialog"
                  aria-label={`Dates for ${item.title}`}
                  onclick={(e) => press(item, e.currentTarget)}
                >
                  Dates
                </button>
              </li>
            {/each}
          </ul>
        </div>
      </div>
    </div>

    {#if !open}
      <div
        class="track"
        aria-hidden="true"
        bind:this={trackEl}
        bind:clientHeight={trackHeight}
        onpointerdown={onBarDown}
        onpointermove={onBarMove}
        onpointerup={() => (grab = null)}
        onpointercancel={() => (grab = null)}
      >
        <i class="thumb" style:height={`${thumbHeight}px`} style:transform={`translateY(${thumbTop}px)`}></i>
      </div>
    {:else}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="shade" onpointerdown={(e) => (pressedShade = e.target === e.currentTarget)} onclick={onShadeClick}>
        {#each spots as spot (spot.top)}
          <i
            class="spot"
            aria-hidden="true"
            style:left={`${spot.left}px`}
            style:top={`${spot.top}px`}
            style:width={`${spot.width}px`}
            style:height={`${spot.height}px`}
          ></i>
        {/each}
        <div
          class="dialog"
          role="dialog"
          aria-labelledby={`${uid}-title`}
          aria-describedby={`${uid}-text`}
          tabindex="-1"
          bind:this={dialogEl}
          onkeydown={onKeydown}
        >
          <p class="dialog-title" id={`${uid}-title`}>{sheet.title}</p>
          <div class="dialog-text" id={`${uid}-text`}>
            {#each sheet.lines as line (line)}<p>{line}</p>{/each}
          </div>
          <button type="button" class="ui-btn ui-btn-sm ui-btn-primary" aria-keyshortcuts="Escape" onclick={close}>
            Close
          </button>
        </div>
      </div>
      {#if keeps && showGutter}<i class="gutter" aria-hidden="true"></i>{/if}
    {/if}
  </div>
</div>

{#if keeps}
  <div class="ui-meter" class:is-off={!showGutter}>
    <span class="ui-meter-dot" class:is-lit={open}></span>
    <span class="ui-meter-label">{open ? 'Gutter kept empty' : 'Scrollbar in its gutter'}</span>
    <span class="ui-meter-value width">{BAR} px</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Dialogs opened <span class="ui-count">{opened}</span></span>
  <span class="ui-stat">
    Page moved
    <span class="ui-count" class:is-error={moved > 0} class:is-ok={opened > 0 && moved === 0}>{moved} px</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={result.tone === 'hit'} class:is-miss={result.tone === 'miss'}>
  {result.text || `Press ${VISIT.title} or Dates, and watch the page behind the dialog.`}
</p>
<p class="vh" role="status">{result.text}</p>

<style>
  .frame {
    --sb-min: 290px;
    display: flex;
    flex: 1 1 var(--sb-min);
    flex-direction: column;
    min-width: 0;
    min-height: var(--sb-min);
    padding: 1px;
    overflow: hidden;
  }

  @media (min-width: 720px) and (min-height: 600px) {
    .frame {
      --sb-min: 236px;
    }
  }

  .view {
    position: relative;
    flex: 1 1 0;
    min-height: 0;
    overflow: hidden;
    border-radius: 11px;
    background: var(--ui-surface);
  }

  /* All the page has to lay itself out in: the view less the scrollbar, or less its empty gutter. */
  .screen {
    position: absolute;
    inset: 0 var(--bar) 0 0;
    display: flex;
    flex-direction: column;
  }

  .is-open:not(.is-kept) .screen {
    right: 0;
  }

  .head {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-2);
    min-height: 52px;
    padding: 0 10px 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .brand {
    overflow: hidden;
    font-weight: 600;
    letter-spacing: -0.014em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .head .ui-btn,
  li .ui-btn {
    flex: none;
  }

  /* Its own scrollbar is hidden, and the drawn one beside it takes its place on every system. */
  .scroll {
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
  }

  .scroll::-webkit-scrollbar {
    display: none;
  }

  .is-open .scroll {
    overflow-y: hidden;
  }

  .intro {
    padding: 14px 14px 12px;
    text-align: center;
  }

  .intro h2 {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.3;
  }

  .intro p {
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 58px;
    padding: 0 10px 0 14px;
    border-top: 1px solid var(--ui-line);
  }

  .text {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 0;
  }

  .name {
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .meta {
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    line-height: 1.2;
  }

  .track {
    position: absolute;
    inset: 0 0 0 auto;
    width: var(--bar);
    background: var(--ui-sunken);
    box-shadow: inset 1px 0 0 var(--ui-line);
    touch-action: none;
  }

  .thumb {
    position: absolute;
    top: 0;
    left: 4px;
    width: 8px;
    border: solid transparent;
    border-width: 3px 0;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--ui-ink) 42%, transparent) padding-box;
  }

  @media (hover: hover) and (pointer: fine) {
    .track:hover .thumb {
      background: color-mix(in srgb, var(--ui-ink) 58%, transparent) padding-box;
    }
  }

  .shade {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: grid;
    place-items: end center;
    padding: 10px;
    background: rgba(16, 24, 23, 0.46);
    animation: sb-fade var(--t-quick) ease both;
  }

  /* As in a browser, where a fixed shade ends at the gutter. */
  .is-kept .shade {
    right: var(--bar);
  }

  .dialog {
    position: relative;
    display: grid;
    justify-items: end;
    width: min(100%, 264px);
    padding: 14px;
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
  }

  .dialog:focus:not(:focus-visible) {
    outline: none;
  }

  .dialog-title {
    justify-self: start;
    font-weight: 600;
    letter-spacing: -0.016em;
  }

  .dialog-text {
    justify-self: start;
    margin: 4px 0 12px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.4;
  }

  .spot {
    position: absolute;
    border: 1.5px dashed #ffffff;
    border-radius: var(--r-control);
    pointer-events: none;
  }

  .gutter {
    position: absolute;
    inset: 0 0 0 auto;
    width: var(--bar);
    border: 1.5px dashed var(--ui-accent-vivid);
    border-radius: 0 11px 11px 0;
    background: var(--ui-accent-soft);
    pointer-events: none;
  }

  .width {
    margin-left: auto;
  }

  @keyframes sb-fade {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .shade {
      animation: none;
    }
  }
</style>
