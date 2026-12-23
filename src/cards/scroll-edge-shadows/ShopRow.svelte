<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { FILTERS, filters, quoted } from './filters';

  interface Props {
    mode: 'plain' | 'shaded';
    showCount?: boolean;
  }

  type Outcome =
    | { kind: 'pick'; name: string; count: number }
    | { kind: 'end'; hidden: number }
    | { kind: 'start' };

  let { mode, showCount = false }: Props = $props();

  const shaded = $derived(mode === 'shaded');
  const TOTAL = FILTERS.length;
  /** The row's padding and the gap between filters, so the row can end exactly where a gap does. */
  const PAD = 10;
  const GAP = 10;
  /** How far a mouse moves before a press on the row becomes a drag. */
  const DRAG_FROM = 6;

  let fitEl: HTMLDivElement | undefined = $state();
  let rowEl: HTMLUListElement | undefined = $state();

  let width = $state<number | null>(null);
  let picked = $state('all');
  /** The row is one Tab stop: the filter that last held focus, and the arrow keys move from it. */
  let stop = $state('all');
  let before = $state(0);
  let past = $state(0);
  let seen = $state(new Set<string>());
  /** How many filters lay past the edge before anything moved. */
  let hiddenAtRest = $state(0);
  let outcome = $state<Outcome | null>(null);
  let statusText = $state('');
  let dragging = $state(false);

  let wasAtEnd = false;
  let wasAtStart = true;
  let drag: { id: number; x: number; left: number; moved: boolean } | null = null;
  let swallowClick = false;

  const canStart = $derived(before > 0);
  const canEnd = $derived(past > 0);
  const current = $derived(FILTERS.find((f) => f.id === picked) ?? FILTERS[0]);

  const edgeText = $derived(
    before === 0 && past === 0
      ? 'None'
      : before === 0
        ? `${past} right`
        : past === 0
          ? `${before} left`
          : `${before} left, ${past} right`,
  );

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } | null => {
    if (!outcome) return null;
    switch (outcome.kind) {
      case 'pick':
        return {
          text: `Picked ${quoted(outcome.name)}: ${outcome.count} items.`,
          tone: outcome.name === 'Sale' ? 'hit' : undefined,
        };
      case 'end':
        return shaded
          ? { text: `Reached the end of the row, so the shadow on the right went away.`, tone: 'hit' }
          : {
              text: `Reached the end: ${filters(outcome.hidden)} were past the edge, with nothing to show it.`,
              tone: 'miss',
            };
      case 'start':
        return {
          text: shaded ? 'Back at the start, so the shadow on the left went away.' : 'Back at the start of the row.',
        };
    }
  });

  function chips(): HTMLButtonElement[] {
    return rowEl ? [...rowEl.querySelectorAll<HTMLButtonElement>('button')] : [];
  }

  /** Narrows the page so the row ends exactly in a gap: the last filter in view sits flush with the edge. */
  function fit() {
    if (!fitEl || !rowEl) return;
    const room = fitEl.clientWidth;
    const items = chips();
    const box = rowEl.getBoundingClientRect();
    // Measured in layout pixels, as the card may still be scaled while it is dealt.
    const scale = box.width / rowEl.offsetWidth || 1;
    let end = 0;
    let shown = 0;
    for (const item of items) {
      const right = (item.getBoundingClientRect().right - box.left) / scale + rowEl.scrollLeft + GAP;
      if (right > room) break;
      end = right;
      shown += 1;
    }
    width = shown === 0 || shown === items.length ? null : Math.floor(end);
    hiddenAtRest = items.length - shown;
    void tick().then(measure);
  }

  function measure() {
    if (!rowEl) return;
    const view = rowEl.getBoundingClientRect();
    const left = view.left;
    const right = view.right;
    let b = 0;
    let p = 0;
    let added = false;
    for (const item of chips()) {
      const { left: start, right: end } = item.getBoundingClientRect();
      if (start < left - 1) b += 1;
      else if (end > right + 1) p += 1;
      else if (!seen.has(item.dataset.id ?? '')) {
        seen.add(item.dataset.id ?? '');
        added = true;
      }
    }
    if (added) seen = new Set(seen);
    before = b;
    past = p;
  }

  function say(text: string) {
    statusText = '';
    void tick().then(() => (statusText = text));
  }

  /** The ends are where the last and first filters are wholly in view, the same test that shows each shadow. */
  function onScroll() {
    measure();
    const atEnd = past === 0;
    const atStart = before === 0;
    if (atEnd && !wasAtEnd && hiddenAtRest > 0) {
      outcome = { kind: 'end', hidden: hiddenAtRest };
      say(shaded ? 'End of the row.' : `End of the row. ${filters(hiddenAtRest)} were past the edge.`);
    } else if (atStart && !wasAtStart) {
      outcome = { kind: 'start' };
    }
    wasAtEnd = atEnd;
    wasAtStart = atStart;
  }

  function pick(e: MouseEvent, id: string) {
    if (swallowClick) {
      swallowClick = false;
      e.preventDefault();
      return;
    }
    const filter = FILTERS.find((f) => f.id === id);
    if (!filter) return;
    picked = id;
    outcome = { kind: 'pick', name: filter.name, count: filter.count };
    playTactile(e.currentTarget as Element, 'select', 0.6);
  }

  /** Arrow keys, Home and End move focus along the row. */
  function onKeyDown(e: KeyboardEvent) {
    const items = chips();
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (at === -1) return;
    const next =
      e.key === 'ArrowRight'
        ? Math.min(items.length - 1, at + 1)
        : e.key === 'ArrowLeft'
          ? Math.max(0, at - 1)
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? items.length - 1
              : -1;
    if (next === -1) return;
    e.preventDefault();
    items[next].focus({ preventScroll: true });
  }

  /**
   * A filter that takes focus from the keyboard scrolls into view, nearest rather than centred, so it
   * stops at the edge, or clear of the shadow where scroll-padding allows for it. A mouse press focuses
   * what it lands on, which may be the start of a drag, so it does not scroll.
   */
  function onFocusIn(e: FocusEvent) {
    const el = e.target;
    if (!(el instanceof HTMLButtonElement)) return;
    stop = el.dataset.id ?? stop;
    if (!drag) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /** A mouse cannot swipe, so pressing and dragging the row scrolls it, as a finger does. */
  function onPointerDown(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !rowEl) return;
    drag = { id: e.pointerId, x: e.clientX, left: rowEl.scrollLeft, moved: false };
  }

  function onPointerMove(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id || !rowEl) return;
    // The button came up outside the row, where the row did not hear it.
    if ((e.buttons & 1) === 0) {
      endDrag();
      return;
    }
    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < DRAG_FROM) return;
      drag.moved = true;
      dragging = true;
      rowEl.setPointerCapture(e.pointerId);
    }
    rowEl.scrollLeft = drag.left - dx;
  }

  function onPointerUp(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    // The click that ends a drag is not a pick.
    if (drag.moved) swallowClick = true;
    endDrag();
  }

  function endDrag() {
    drag = null;
    dragging = false;
    requestAnimationFrame(() => requestAnimationFrame(() => (swallowClick = false)));
  }

  onMount(() => {
    const row = rowEl;
    if (!row || !fitEl) return;
    // A mouse wheel only scrolls up and down, so a turn over the row scrolls it sideways until it reaches an end.
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const by = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? row.clientWidth : 1);
      const room = by > 0 ? row.scrollWidth - row.clientWidth - row.scrollLeft : row.scrollLeft;
      if (room < 1) return;
      e.preventDefault();
      row.scrollLeft += by;
    };
    row.addEventListener('wheel', onWheel, { passive: false });
    // The row refits when the window changes width, and when the font arrives and the filters change width.
    const resize = new ResizeObserver(() => fit());
    resize.observe(fitEl);
    for (const item of chips()) resize.observe(item);
    return () => {
      row.removeEventListener('wheel', onWheel);
      resize.disconnect();
    };
  });
</script>

<div class="se" class:is-shaded={shaded}>
  <div class="se-fit" bind:this={fitEl}>
    <div class="se-page ui-well" style:width={width === null ? null : `${width}px`}>
      <div class="se-head">
        <span class="se-title">Shop</span>
        <span class="se-total">{current.count} items</span>
      </div>
      <div class="se-edge" class:can-start={canStart} class:can-end={canEnd}>
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <ul
          class="se-row"
          class:is-dragging={dragging}
          role="list"
          aria-label="Filters"
          bind:this={rowEl}
          onscroll={onScroll}
          onkeydown={onKeyDown}
          onfocusin={onFocusIn}
          onpointerdown={onPointerDown}
          onpointermove={onPointerMove}
          onpointerup={onPointerUp}
          onpointercancel={onPointerUp}
          style:--se-pad={`${PAD}px`}
          style:--se-gap={`${GAP}px`}
        >
          {#each FILTERS as filter (filter.id)}
            <li>
              <button
                type="button"
                class="se-chip"
                data-id={filter.id}
                aria-pressed={picked === filter.id}
                tabindex={stop === filter.id ? 0 : -1}
                onclick={(e) => pick(e, filter.id)}
              >
                {filter.name}
              </button>
            </li>
          {/each}
        </ul>
        {#if shaded}
          <i class="se-shade se-shade-start" aria-hidden="true"></i>
          <i class="se-shade se-shade-end" aria-hidden="true"></i>
          <div class="se-count" class:is-on={showCount} aria-hidden="true">
            <span class="se-tag se-tag-start" class:is-lit={canStart}>{before} before</span>
            <span class="se-tag se-tag-end" class:is-lit={canEnd}>{past} more</span>
          </div>
        {/if}
      </div>
      <ul class="se-items" role="list" aria-label={`${current.name} items`}>
        {#each current.items as item (item)}
          <li><i class="se-pic" aria-hidden="true"></i><span>{item}</span></li>
        {/each}
      </ul>
    </div>
  </div>

  <div class="ui-meter">
    <span class="ui-meter-dot" class:is-lit={canStart || canEnd}></span>
    <span class="ui-meter-label">Past the edge</span>
    <span class="ui-meter-value">{edgeText}</span>
  </div>

  <p class="ui-stats">
    <span class="ui-stat">Filters seen <span class="ui-count" class:is-ok={seen.size === TOTAL}>{seen.size}</span></span>
    <span class="ui-stat">In the row <span class="ui-count">{TOTAL}</span></span>
  </p>

  <p class="ui-hint" class:is-hit={hint?.tone === 'hit'} class:is-miss={hint?.tone === 'miss'}>
    {#if hint}
      <span>{hint.text}</span>
    {:else}
      <span>
        Find the Sale filter.
        <span class="ui-hint-pointer">Scroll the row with a wheel or drag it, or Tab to a filter and press the arrow keys.</span>
        <span class="ui-hint-touch">Swipe the row sideways.</span>
      </span>
    {/if}
  </p>

  <p class="vh" aria-live="polite">{statusText}</p>
</div>

<style>
  .se {
    --se-shade: 40px;
    /* Focus lands a filter this far from an edge with a shadow. */
    --se-clear: 44px;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .se-fit {
    min-width: 0;
  }

  .se-page {
    max-width: 100%;
    margin-inline: auto;
    overflow: hidden;
    background: var(--ui-surface);
  }

  .se-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-3);
    padding: 12px 10px 4px;
  }

  .se-title {
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .se-total {
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .se-edge {
    position: relative;
  }

  /* Both rows hide their scrollbar, as phones, macOS and most chip rows and carousels do. */
  .se-row {
    display: flex;
    gap: var(--se-gap);
    margin: 0;
    padding: 4px var(--se-pad);
    list-style: none;
    overflow-x: auto;
    overflow-y: hidden;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    user-select: none;
    -webkit-user-select: none;
  }

  .se-row::-webkit-scrollbar {
    display: none;
  }

  .se-row.is-dragging {
    cursor: grabbing;
  }

  /* Focus scrolls a filter clear of the shadow, not under it. */
  .is-shaded .se-row {
    scroll-padding-inline: var(--se-clear);
  }

  .se-row li {
    flex: none;
  }

  .se-chip {
    position: relative;
    display: inline-flex;
    align-items: center;
    height: 36px;
    padding: 0 14px;
    border: 0;
    border-radius: var(--r-pill);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-ink);
    font: inherit;
    font-size: var(--fs-small);
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color var(--t-quick) ease,
      box-shadow var(--t-quick) ease,
      color var(--t-quick) ease;
  }

  /* 44 px to press, inside the row's padding so the row does not clip it. */
  .se-chip::before {
    content: '';
    position: absolute;
    inset: -4px 0;
  }

  .se-chip[aria-pressed='true'] {
    background: var(--ui-accent-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
    color: var(--ui-accent-ink);
  }

  @media (hover: hover) and (pointer: fine) {
    .se-chip:hover {
      background: var(--ui-sunken);
    }

    .se-chip[aria-pressed='true']:hover {
      background: var(--ui-accent-soft);
    }
  }

  .se-chip:focus-visible {
    outline-offset: -2px;
  }

  /* The fix: a soft shadow on each side that has more beyond it, gone at the end. */
  .se-shade {
    position: absolute;
    top: 0;
    bottom: 0;
    z-index: 1;
    width: var(--se-shade);
    pointer-events: none;
    opacity: 0;
    transition: opacity var(--t-quick) ease;
  }

  /* A shadow at the very edge, over a fade that thins out the last item in view. */
  .se-shade-start {
    left: 0;
    background:
      radial-gradient(farthest-side at 0 50%, color-mix(in srgb, var(--ui-ink) 26%, transparent), transparent) left / 16px 100% no-repeat,
      linear-gradient(to right, var(--ui-surface), transparent);
  }

  .se-shade-end {
    right: 0;
    background:
      radial-gradient(farthest-side at 100% 50%, color-mix(in srgb, var(--ui-ink) 26%, transparent), transparent) right / 16px 100% no-repeat,
      linear-gradient(to left, var(--ui-surface), transparent);
  }

  .can-start .se-shade-start,
  .can-end .se-shade-end {
    opacity: 1;
  }

  .se-count {
    position: absolute;
    inset: auto 0 -10px;
    z-index: 2;
    display: flex;
    justify-content: space-between;
    padding: 0 4px;
    pointer-events: none;
    opacity: 0;
    transition: opacity var(--t-quick) ease;
  }

  .se-count.is-on {
    opacity: 1;
  }

  .se-tag {
    padding: 0 6px;
    border: 1px dashed var(--ui-accent-vivid);
    border-radius: var(--r-chip);
    background: var(--ui-surface);
    color: var(--ui-accent);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    line-height: 18px;
    white-space: nowrap;
    visibility: hidden;
  }

  .se-tag.is-lit {
    visibility: visible;
  }

  .se-items {
    display: grid;
    margin: 0;
    padding: 6px 0 4px;
    border-top: 1px solid var(--ui-line);
    list-style: none;
  }

  .se-items li {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 6px 10px;
    color: var(--ui-ink);
    font-size: var(--fs-small);
    line-height: 1.25;
  }

  .se-items span {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .se-pic {
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: var(--r-chip);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  @media (prefers-reduced-motion: reduce) {
    .se-shade,
    .se-count {
      transition: none;
    }
  }
</style>
