<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { cubicInOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { slide } from 'svelte/transition';
  import { playTactile } from '../../lib/tactile-audio';
  import { ARCHIVE_AT, CHATS, DECIDE_AT, LENGTH, thumbAt, type Chat, type Stroke } from './chats';

  interface Props {
    /** With settles on one direction in the first few pixels; Without follows both for the whole drag. */
    locks: boolean;
    showLock?: boolean;
  }

  interface Row extends Chat {
    x: number;
    held: boolean;
    leaving: boolean;
  }

  type Axis = 'x' | 'y';

  interface Drag {
    row: Row;
    /** A finger scrolls the list through the browser. A mouse and the played thumb scroll it from here. */
    by: 'finger' | 'mouse' | 'thumb';
    /** Which way the first few pixels went. Both lists measure it; only With acts on it. */
    axis: Axis | null;
    fromX: number;
    fromY: number;
    top: number;
    /** The furthest the finger strayed sideways, and up or down. */
    mostX: number;
    mostY: number;
    /** The furthest the row slid. */
    slid: number;
    /** The browser took the drag over to scroll, so only the measuring goes on. */
    taken: boolean;
  }

  const LEAVE_MS = 200;
  const LINGER_MS = 1800;
  /** A click this soon after a drag is the end of the drag, not a press on Archive. */
  const CLICK_ECHO_MS = 500;
  const BOX = 'M2.5 3h11v3h-11ZM3.5 6v7h9V6M6.5 8.75h3';

  let { locks, showLock = false }: Props = $props();

  let rows = $state<Row[]>(CHATS.map((chat) => ({ ...chat, x: 0, held: false, leaving: false })));
  let archived = $state<string[]>([]);
  let slidByScroll = $state(0);
  let archivedByScroll = $state(0);
  let result = $state<{ text: string; tone?: 'hit' | 'miss' } | null>(null);
  let spoken = $state('');

  let listEl: HTMLUListElement | undefined = $state();
  let undoEl: HTMLButtonElement | undefined = $state();

  /** What the overlay and the meter draw: where the finger went down, and its trail since. */
  let mark = $state<{ x: number; y: number; axis: Axis | null; trail: string; moved: number; strayed: number } | null>(null);
  let markShown = $state(false);
  let thumb = $state<{ x: number; y: number; down: boolean } | null>(null);

  let drag: Drag | null = null;
  let press: { id: number; x: number; y: number; captured: boolean } | null = null;
  let touchId: number | null = null;
  let draggedAt = -Infinity;
  let playRun = 0;
  let markTimer = 0;
  const timers = new Set<number>();

  const shown = $derived(rows.filter((row) => !archived.includes(row.id)));
  const ms = (time: number) => (prefersReducedMotion.current ? 0 : time);

  const meter = $derived.by(() => {
    if (!mark?.axis) {
      const moved = markShown ? Math.min(DECIDE_AT, Math.round(mark?.moved ?? 0)) : 0;
      return { label: markShown ? 'Deciding' : 'Idle', fill: moved / DECIDE_AT, value: `${moved} / ${DECIDE_AT} px` };
    }
    return {
      label: mark.axis === 'y' ? 'Scroll only' : 'Swipe only',
      fill: 1,
      value: `${mark.strayed} px ignored`,
    };
  });

  function later(run: () => void, time: number) {
    const id = window.setTimeout(() => {
      timers.delete(id);
      run();
    }, time);
    timers.add(id);
  }

  function say(text: string, tone?: 'hit' | 'miss', speak = true) {
    result = { text, tone };
    if (!speak) return;
    spoken = '';
    void tick().then(() => (spoken = text));
  }

  function rowAt(el: Element | null | undefined): Row | undefined {
    const id = el?.closest<HTMLElement>('[data-chat]')?.dataset.chat;
    return rows.find((row) => row.id === id);
  }

  const rowEl = (row: Row) => listEl?.querySelector<HTMLElement>(`[data-chat="${row.id}"]`);

  // ---------- The drag, whatever moves it ----------

  /** `x` and `y` are inside the list's box; everything after is a distance from there. */
  function begin(row: Row, by: Drag['by'], x: number, y: number) {
    if (!listEl || row.leaving) return;
    drag = { row, by, axis: null, fromX: 0, fromY: 0, top: listEl.scrollTop, mostX: 0, mostY: 0, slid: 0, taken: false };
    clearTimeout(markTimer);
    mark = { x, y, axis: null, trail: `${x},${y}`, moved: 0, strayed: 0 };
    markShown = false;
  }

  function step(dx: number, dy: number) {
    const d = drag;
    if (!d || !listEl) return;
    d.mostX = Math.max(d.mostX, Math.abs(dx));
    d.mostY = Math.max(d.mostY, Math.abs(dy));

    if (!d.axis && Math.hypot(dx, dy) >= DECIDE_AT) {
      d.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      // With starts from rest where the direction was settled, so nothing jumps to catch up.
      if (locks) [d.fromX, d.fromY] = [dx, dy];
    }

    if (!d.taken) {
      if (!locks || d.axis === 'x') slideRow(d, dx - d.fromX);
      if (d.by !== 'finger' && (!locks || d.axis === 'y')) listEl.scrollTop = d.top - (dy - d.fromY);
    }

    if (mark) {
      markShown = true;
      mark.axis = d.axis;
      mark.moved = Math.hypot(dx, dy);
      mark.strayed = Math.round(d.axis === 'x' ? d.mostY : d.mostX);
      mark.trail += ` ${(mark.x + dx).toFixed(1)},${(mark.y + dy).toFixed(1)}`;
    }
  }

  function slideRow(d: Drag, x: number) {
    const wasPast = Math.abs(d.row.x) >= ARCHIVE_AT;
    const isPast = Math.abs(x) >= ARCHIVE_AT;
    d.row.held = true;
    d.row.x = x;
    d.slid = Math.max(d.slid, Math.abs(x));
    if (isPast !== wasPast && listEl) playTactile(listEl, 'select');
  }

  /** The browser scrolls the list from here on. A row that had started to move goes back. */
  function handOver() {
    if (!drag) return;
    drag.taken = true;
    drag.axis = 'y';
    drag.row.held = false;
    drag.row.x = 0;
    if (mark) mark.axis = 'y';
  }

  function abort() {
    if (drag) {
      drag.row.held = false;
      drag.row.x = 0;
    }
    drag = null;
    restMark();
  }

  function restMark() {
    clearTimeout(markTimer);
    markTimer = window.setTimeout(() => (markShown = false), LINGER_MS);
  }

  function finish(speak = true) {
    const d = drag;
    if (!d || !listEl) return;
    drag = null;
    restMark();

    const { name } = d.row;
    const scrolled = Math.round(Math.abs(listEl.scrollTop - d.top));
    const slid = Math.round(d.slid);
    const strayed = Math.round(d.mostX);
    const archives = Math.abs(d.row.x) >= ARCHIVE_AT;
    const scroll = `Scrolled ${scrolled} px`;

    d.row.held = false;
    if (archives) putAway(d.row, d.row.x < 0 ? -1 : 1);
    else d.row.x = 0;
    // Too short to have a direction: a click.
    if (!d.axis) return;
    if (d.by !== 'thumb') draggedAt = performance.now();

    if (d.axis === 'y') {
      if (slid > 0) slidByScroll += 1;
      if (archives) archivedByScroll += 1;
      if (archives) say(`${scroll} and archived ${name}’s chat by accident.`, 'miss', speak);
      else if (slid > 0) say(`${scroll}, and ${name}’s chat slid ${slid} px with it.`, 'miss', speak);
      else if (locks && strayed > 0) say(`${scroll}. Ignored ${strayed} px of sideways drift.`, 'hit', speak);
      else say(`${scroll}. No chat slid.`, locks ? 'hit' : undefined, speak);
    } else {
      const did = archives ? `Archived ${name}’s chat` : `Let go of ${name}’s chat before ${ARCHIVE_AT} px, so it stayed`;
      if (scrolled > 0) say(`${did}, and the list scrolled ${scrolled} px with the swipe.`, 'miss', speak);
      else if (locks) say(`${did}. The list held still.`, archives ? 'hit' : undefined, speak);
      else say(`${did}.`, undefined, speak);
    }
    playTactile(listEl, result?.tone === 'miss' ? 'miss' : 'drop');
  }

  // ---------- Archive and Undo ----------

  function putAway(row: Row, way: -1 | 1) {
    row.leaving = true;
    row.x = way * (listEl?.clientWidth ?? 400);
    later(() => (archived = [...archived, row.id]), ms(LEAVE_MS));
  }

  function archiveByButton(row: Row, event: MouseEvent) {
    const endsDrag = event.detail !== 0 && performance.now() - draggedAt < CLICK_ECHO_MS;
    if (endsDrag || row.leaving) return;
    const at = shown.indexOf(row);
    const next = shown.slice(at + 1).find((r) => !r.leaving) ?? shown.slice(0, at).reverse().find((r) => !r.leaving);
    putAway(row, 1);
    say(`Archived ${row.name}’s chat.`);
    // The pressed button is about to go. A key press carries focus on to the next one.
    if (event.detail !== 0) return;
    if (next) rowEl(next)?.querySelector('button')?.focus();
    else undoEl?.focus();
  }

  async function undo() {
    const row = rows.find((r) => r.id === archived.at(-1));
    if (!row) return;
    Object.assign(row, { x: 0, held: false, leaving: false });
    archived = archived.slice(0, -1);
    say(`Brought back ${row.name}’s chat.`);
    await tick();
    rowEl(row)?.scrollIntoView({ block: 'nearest' });
  }

  // ---------- Mouse, pen and, in With, a finger: pointer events ----------

  function place(x: number, y: number) {
    const box = listEl?.getBoundingClientRect();
    return { x: x - (box?.left ?? 0), y: y - (box?.top ?? 0) };
  }

  const isMine = (e: PointerEvent) => press?.id === e.pointerId && (locks || e.pointerType !== 'touch');

  function onPointerDown(e: PointerEvent) {
    const finger = e.pointerType === 'touch';
    if (e.button !== 0 || !e.isPrimary || (finger && !locks)) return;
    const row = rowAt(e.target as Element);
    if (!row) return;
    stopPlay();
    const at = place(e.clientX, e.clientY);
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, captured: false };
    begin(row, finger ? 'finger' : 'mouse', at.x, at.y);
  }

  function onPointerMove(e: PointerEvent) {
    if (!press || !isMine(e)) return;
    // The button came up where the page did not hear it.
    if (e.buttons === 0) {
      press = null;
      abort();
      return;
    }
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!press.captured && Math.hypot(dx, dy) >= DECIDE_AT) {
      press.captured = true;
      listEl?.setPointerCapture(e.pointerId);
    }
    step(dx, dy);
  }

  function onPointerUp(e: PointerEvent) {
    if (!press || !isMine(e)) return;
    press = null;
    finish();
  }

  /** A finger that scrolls: the browser takes the drag, and says so with pointercancel. */
  function onPointerCancel(e: PointerEvent) {
    if (!press || !isMine(e)) return;
    if (e.pointerType === 'touch') {
      handOver();
      return;
    }
    press = null;
    abort();
  }

  // ---------- A finger, as touch events ----------
  // Without drags its rows with these. They go on after the browser starts to scroll, so the row
  // slides while the list moves. With only measures the drift it ignores.

  const touchOf = (e: TouchEvent) => [...e.changedTouches].find((touch) => touch.identifier === touchId);

  function onTouchStart(e: TouchEvent) {
    if (e.touches.length > 1) {
      touchId = null;
      press = null;
      abort();
      return;
    }
    const touch = e.changedTouches[0];
    touchId = touch.identifier;
    if (locks) return;
    const row = rowAt(e.target as Element);
    if (!row) return;
    stopPlay();
    const at = place(touch.clientX, touch.clientY);
    press = { id: touch.identifier, x: touch.clientX, y: touch.clientY, captured: false };
    begin(row, 'finger', at.x, at.y);
  }

  function onTouchMove(e: TouchEvent) {
    const touch = touchOf(e);
    if (!touch || !press || (locks && !drag?.taken)) return;
    step(touch.clientX - press.x, touch.clientY - press.y);
  }

  function onTouchEnd(e: TouchEvent) {
    if (!touchOf(e)) return;
    touchId = null;
    if (!press || (locks && !drag?.taken)) return;
    press = null;
    if (e.type === 'touchcancel') abort();
    else finish();
  }

  // ---------- The thumb that plays by itself ----------

  /** Calls `draw` with 0 to 1 over `time`. Resolves false when something else took over. */
  function glide(time: number, run: number, draw?: (t: number) => void): Promise<boolean> {
    return new Promise((done) => {
      const start = performance.now();
      const frame = (now: number) => {
        if (run !== playRun) {
          done(false);
          return;
        }
        const t = time === 0 ? 1 : Math.min(1, Math.max(0, (now - start) / time));
        draw?.(t);
        if (t < 1) requestAnimationFrame(frame);
        else done(true);
      };
      requestAnimationFrame(frame);
    });
  }

  function stopPlay() {
    playRun += 1;
    if (drag?.by === 'thumb') abort();
    thumb = null;
  }

  /** Plays one slanted stroke through the same code a real drag uses, and gives back the result line. */
  export async function play(stroke: Stroke, slant: number): Promise<string> {
    const list = listEl;
    if (!list || drag) return '';
    stopPlay();
    const run = playRun;
    const still = prefersReducedMotion.current;
    result = null;

    // A list with too few chats left has nothing to scroll, so they come back first.
    if (list.scrollHeight - list.clientHeight < LENGTH.scroll) {
      for (const row of rows) Object.assign(row, { x: 0, held: false, leaving: false });
      archived = [];
      if (!(await glide(ms(260), run))) return '';
    }
    const top = list.scrollTop;
    const toTop = (t: number) => (list.scrollTop = top * (1 - cubicInOut(t)));
    if (top > 0 && !(await glide(ms(240), run, toTop))) return '';

    const x = Math.round(list.clientWidth * (stroke === 'scroll' ? 0.42 : 0.72));
    const reach = stroke === 'scroll' ? list.clientHeight - 24 : list.clientHeight * 0.6;
    const li = [...list.querySelectorAll<HTMLElement>('[data-chat]')].find((el) => el.offsetTop + el.offsetHeight > reach);
    const row = rowAt(li);
    if (!li || !row) return '';
    // A swipe goes along the middle of its row.
    const y = Math.round(stroke === 'scroll' ? reach : li.offsetTop + li.offsetHeight / 2);

    thumb = { x, y, down: false };
    if (!(await glide(ms(220), run))) return '';
    begin(row, 'thumb', x, y);
    const follow = (t: number) => {
      const { dx, dy } = thumbAt(stroke, slant, t);
      step(dx, dy);
      thumb = { x: x + dx, y: y + dy, down: true };
    };
    if (still) for (let i = 1; i < 50; i += 1) follow(i / 50);
    if (!(await glide(ms(1000), run, (t) => follow(cubicInOut(t))))) return '';
    // Held for a moment at the end, so the row can be seen before it is let go.
    if (!(await glide(still ? 900 : 260, run))) return '';
    finish(false);
    thumb = null;
    return result?.text ?? '';
  }

  onDestroy(() => {
    playRun += 1;
    clearTimeout(markTimer);
    for (const id of timers) clearTimeout(id);
  });
</script>

<!-- On the window, since a pointer can leave the list before the list holds it. -->
<svelte:window onpointermove={onPointerMove} onpointerup={onPointerUp} onpointercancel={onPointerCancel} />

<div class="al-page ui-well">
  <div class="al-head">
    <span class="al-title">Chats</span>
    <span class="al-gone">{archived.length} archived</span>
    <button type="button" class="al-undo" aria-disabled={archived.length === 0} bind:this={undoEl} onclick={undo}>Undo</button>
  </div>
  <div class="al-view">
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <ul
      class="al-list"
      role="list"
      aria-label="Chats"
      bind:this={listEl}
      onpointerdown={onPointerDown}
      ontouchstart={onTouchStart}
      ontouchmove={onTouchMove}
      ontouchend={onTouchEnd}
      ontouchcancel={onTouchEnd}
    >
      {#each shown as row (row.id)}
        <li
          class="al-row"
          class:is-held={row.held}
          class:is-leaving={row.leaving}
          class:is-past={Math.abs(row.x) >= ARCHIVE_AT}
          data-chat={row.id}
          transition:slide={{ duration: ms(180) }}
        >
          <span class="al-under" class:is-right={row.x < 0} class:is-bare={row.x === 0} aria-hidden="true">
            <svg viewBox="0 0 16 16"><path d={BOX} /></svg>
          </span>
          <div class="al-face" style:translate={`${row.x}px 0`}>
            <span class="al-pic" aria-hidden="true">{row.name[0]}</span>
            <span class="al-text">
              <span class="al-name">{row.name}</span>
              <span class="al-line">{row.line}</span>
            </span>
            <button type="button" class="al-archive" aria-label={`Archive ${row.name}’s chat`} onclick={(e) => archiveByButton(row, e)}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d={BOX} /></svg>
            </button>
          </div>
        </li>
      {/each}
    </ul>

    {#if shown.length === 0}
      <p class="al-empty">No chats left. Press Undo to bring them back.</p>
    {/if}

    {#if locks && mark}
      <div class="al-lock" class:is-on={showLock && markShown} data-axis={mark.axis} aria-hidden="true">
        <i class="al-axis al-axis-y" style:left={`${mark.x}px`} style:--at={`${mark.y}px`}></i>
        <i class="al-axis al-axis-x" style:top={`${mark.y}px`} style:--at={`${mark.x}px`}></i>
        <svg class="al-trail"><polyline points={mark.trail} /></svg>
      </div>
    {/if}
    {#if thumb}
      <i class="al-thumb" class:is-down={thumb.down} style:translate={`${thumb.x}px ${thumb.y}px`} aria-hidden="true"></i>
    {/if}
  </div>
</div>

{#if locks}
  <div class="ui-meter" class:is-off={!showLock} aria-hidden="true">
    <span class="ui-meter-dot" class:is-lit={!!mark?.axis && markShown}></span>
    <span class="ui-meter-label al-meter-label">{meter.label}</span>
    <span class="ui-meter-track"><span class="ui-meter-fill" style:transform={`scaleX(${meter.fill})`}></span></span>
    <span class="ui-meter-value al-meter-value">{meter.value}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Slid by a scroll <span class="ui-count" class:is-error={slidByScroll > 0}>{slidByScroll}</span></span>
  <span class="ui-stat">Archived by one <span class="ui-count" class:is-error={archivedByScroll > 0}>{archivedByScroll}</span></span>
</p>

<p class="ui-hint" class:is-hit={result?.tone === 'hit'} class:is-miss={result?.tone === 'miss'}>
  {#if result}
    {result.text}
  {:else}
    <span class="ui-hint-pointer">Drag the list up at a slight slant, or drag a chat sideways to archive it.</span>
    <span class="ui-hint-touch">Scroll the list at a slight slant, or swipe a chat sideways to archive it.</span>
  {/if}
</p>
<p class="vh" role="status">{spoken}</p>

<style>
  .al-page {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    background: var(--ui-surface);
  }

  /* The well's line again, over the rows. */
  .al-page::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px var(--ui-line);
    pointer-events: none;
  }

  .al-head {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--s-1);
    height: 44px;
    padding-left: 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .al-title {
    margin-right: auto;
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .al-gone {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-variant-numeric: tabular-nums;
  }

  .al-undo {
    height: 44px;
    padding: 0 14px 0 10px;
    border: 0;
    background: none;
    color: var(--ui-accent);
    font-size: var(--fs-small);
    font-weight: 600;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .al-undo[aria-disabled='true'] {
    color: var(--ui-muted);
    font-weight: 500;
    cursor: default;
  }

  .al-undo:focus-visible,
  .al-archive:focus-visible {
    outline-offset: -4px;
    border-radius: var(--r-control);
  }

  .al-view {
    position: relative;
    flex: 1 1 auto;
    min-height: 236px;
    overflow: hidden;
  }

  /* A fingertip stands in for the thumb when the visitor points with a mouse. */
  .al-list {
    position: absolute;
    inset: 0;
    overflow: hidden auto;
    scrollbar-width: none;
    user-select: none;
    -webkit-user-select: none;
    cursor:
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='34' height='34' viewBox='0 0 34 34'%3E%3Ccircle cx='17' cy='17' r='15' fill='%23edcbb3' fill-opacity='.72' stroke='%23a27d68'/%3E%3C/svg%3E")
        17 17,
      grab;
  }

  .al-list::-webkit-scrollbar {
    display: none;
  }

  /* Up and down stays with the browser, and sideways comes to the row. */
  .al-row {
    position: relative;
    height: 52px;
    overflow: hidden;
    touch-action: pan-y pinch-zoom;
  }

  .al-under {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    padding: 0 20px;
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
    transition:
      background-color var(--t-quick) ease,
      color var(--t-quick) ease;
  }

  .al-under.is-right {
    justify-content: flex-end;
  }

  /* The colour stays until the row is back over it. */
  .al-under.is-bare {
    background: transparent;
    color: transparent;
    transition-delay: 160ms;
  }

  .is-past .al-under {
    background: var(--ui-accent);
    color: #ffffff;
  }

  .al-row svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.45;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .al-face {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 100%;
    padding-left: 14px;
    background: var(--ui-surface);
    box-shadow: inset 0 1px 0 var(--ui-line);
    transition: translate var(--t-settle) var(--ease-settle);
  }

  .al-row:first-child .al-face {
    box-shadow: none;
  }

  .is-held .al-face {
    transition: none;
  }

  .is-leaving .al-face {
    transition: translate 200ms var(--ease-leave);
  }

  .al-pic {
    flex: none;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 600;
  }

  .al-text {
    flex: 1;
    min-width: 0;
    display: grid;
  }

  .al-name,
  .al-line {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .al-name {
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .al-line {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.3;
  }

  .al-archive {
    flex: none;
    display: grid;
    place-items: center;
    width: 48px;
    height: 100%;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ui-muted);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  @media (hover: hover) and (pointer: fine) {
    .al-archive:hover {
      color: var(--ui-ink);
    }
  }

  .al-empty {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 0 16px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    text-align: center;
  }

  /* ---------- Overlay: both ways open where the finger went down, then only one ---------- */
  .al-lock {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0;
    transition: opacity var(--t-settle) ease;
  }

  .al-lock.is-on {
    opacity: 1;
  }

  .al-axis {
    position: absolute;
    border: 0 dashed var(--ui-accent);
    transition:
      clip-path var(--t-settle) var(--ease-settle),
      opacity var(--t-quick) ease;
  }

  .al-axis-y {
    top: 0;
    bottom: 0;
    margin-left: -1px;
    border-left-width: 2px;
    clip-path: inset(calc(var(--at) - 26px) -2px calc(100% - var(--at) - 26px));
  }

  .al-axis-x {
    left: 0;
    right: 0;
    margin-top: -1px;
    border-top-width: 2px;
    clip-path: inset(-2px calc(100% - var(--at) - 26px) -2px calc(var(--at) - 26px));
  }

  [data-axis='y'] .al-axis-y,
  [data-axis='x'] .al-axis-x {
    clip-path: inset(-2px);
  }

  [data-axis='y'] .al-axis-x,
  [data-axis='x'] .al-axis-y {
    opacity: 0;
  }

  .al-trail {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
    stroke: var(--ui-accent-vivid);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0.6;
  }

  /* The flat skin and outline of the hand on Thumb reach. */
  .al-thumb {
    position: absolute;
    left: -17px;
    top: -17px;
    width: 34px;
    height: 34px;
    border: 1px solid #a27d68;
    border-radius: 50%;
    background: rgb(237 203 179 / 72%);
    pointer-events: none;
    transform: scale(1.25);
    opacity: 0.5;
    transition:
      transform var(--t-quick) var(--ease-press),
      opacity var(--t-quick) ease;
  }

  .al-thumb.is-down {
    transform: none;
    opacity: 1;
  }

  .al-meter-label {
    min-width: 5.2em;
  }

  .al-meter-value {
    min-width: 6.6em;
    text-align: right;
  }
</style>
