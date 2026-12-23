<script lang="ts">
  import { flushSync, onMount, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile, type Voice } from '../../lib/tactile-audio';
  import { DEAD_ZONE, EDGE, FASTEST, GOAL, RUN, SETTLE_MS, SLIDES, at, drags, speedAt, type Slide } from './slides';

  interface Props {
    /** 'still' leaves the list where it is during a drag; 'edges' scrolls it near its top and bottom. */
    mode: 'still' | 'edges';
    idPrefix: string;
    showZones?: boolean;
    /** Someone stepped into a list that the tray was working. */
    ontakeover?: () => void;
  }

  let { mode, idPrefix, showZones = false, ontakeover }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let listEl: HTMLDivElement | undefined = $state();
  let rowsEl: HTMLOListElement | undefined = $state();

  let order = $state<Slide[]>([...SLIDES]);
  /** One move in progress, by a drag or after a lift. The list is reordered only once it ends. */
  let move = $state<{ id: string; from: number; to: number } | null>(null);
  let lifted = $state(false);
  let dragging = $state(false);
  let dragY = $state(0);
  let step = $state(0);
  let settling = $state(false);
  /** The list is one Tab stop: the arrow keys walk from handle to handle. */
  let stop = $state(GOAL);
  let speed = $state(0);
  let heading = $state<-1 | 0 | 1>(0);
  let dragCount = $state(0);
  let statusText = $state('');
  let statusState = $state<'hit' | 'miss' | null>(null);
  let cursor = $state<{ x: number; y: number } | null>(null);

  let press: { pointerId: number; y: number; id: string; el: HTMLElement } | null = null;
  /** The drag's pointer: where it is, where it went down, and how far down the row it holds. */
  let hand = { y: 0, y0: 0, grab: 0, clear: false };
  let rowHeight = 0;
  let commitTimer = 0;
  let frame = 0;
  let following = 0;
  let lastFrame = 0;
  let scrollPos = 0;
  let committing = false;
  let keyedAt = -Infinity;
  let swallowClick = false;
  let stoppedBy: Event | null = null;
  /** Ends the tray's run, when one is on. */
  let endRun: (() => void) | null = null;

  const edges = $derived(mode === 'edges');
  const count = $derived(order.length);
  const last = $derived(count - 1);
  const held = $derived(move && (lifted || dragging) ? order.find((slide) => slide.id === move?.id) : undefined);
  const goalPlace = $derived(move?.id === GOAL ? move.to : order.findIndex((slide) => slide.id === GOAL));
  const done = $derived(!held && goalPlace === last);
  const helpId = $derived(`${idPrefix}-help`);

  const indexOf = (id: string) => order.findIndex((slide) => slide.id === id);
  const handleOf = (id: string) => rowsEl?.querySelector<HTMLElement>(`[data-id="${id}"] .handle`) ?? null;

  function sound(el: Element | null | undefined, voice: Voice, amount = 1) {
    if (el && !endRun) playTactile(el, voice, amount);
  }

  async function say(text: string, state: 'hit' | 'miss' | null = null) {
    statusState = state;
    statusText = '';
    await tick();
    statusText = text;
  }

  function offsetOf(slide: Slide, index: number): string | undefined {
    if (!move) return undefined;
    const { id, from, to } = move;
    if (slide.id === id) return `0px ${dragging ? dragY : (to - from) * step}px`;
    if (from < to && index > from && index <= to) return `0px ${-step}px`;
    if (to < from && index >= to && index < from) return `0px ${step}px`;
    return undefined;
  }

  function commit() {
    clearTimeout(commitTimer);
    if (!move || dragging || lifted) return;
    const { from, to } = move;
    const active = document.activeElement;
    committing = true;
    flushSync(() => {
      settling = true;
      if (from !== to) {
        const next = [...order];
        next.splice(to, 0, next.splice(from, 1)[0]);
        order = next;
      }
      move = null;
    });
    if (active instanceof HTMLElement && rowsEl?.contains(active) && document.activeElement !== active) {
      active.focus({ preventScroll: true });
    }
    committing = false;
    requestAnimationFrame(() => (settling = false));
  }

  function settle() {
    clearTimeout(commitTimer);
    commitTimer = window.setTimeout(commit, prefersReducedMotion.current ? 0 : SETTLE_MS);
  }

  function measure() {
    const row = rowsEl?.querySelector<HTMLElement>('.row');
    if (!rowsEl || !row) return;
    rowHeight = row.offsetHeight;
    step = rowHeight + (parseFloat(getComputedStyle(rowsEl).rowGap) || 0);
  }

  function begin(id: string) {
    commit();
    measure();
    const from = indexOf(id);
    move = { id, from, to: from };
    return from;
  }

  // ---------- The drag. Both lists run this; only 'edges' scrolls.

  /** The part of the list a pointer can reach: on a small screen its edge may be past the window's. */
  function reach(list: HTMLElement) {
    const box = list.getBoundingClientRect();
    if (endRun) return { origin: box.top, top: box.top, bottom: box.bottom };
    return { origin: box.top, top: Math.max(box.top, 0), bottom: Math.min(box.bottom, window.innerHeight) };
  }

  /** Puts the held row under the pointer and works out its place, for the list as it is scrolled now. */
  function place() {
    if (!dragging || !move || !listEl || !rowsEl) return;
    const { origin, top, bottom } = reach(listEl);
    const into = listEl.scrollTop - rowsEl.offsetTop - origin;
    const inView = Math.max(top, Math.min(bottom - rowHeight, hand.y - hand.grab));
    const y = Math.max(0, Math.min(last * step, inView + into));
    dragY = y - move.from * step;
    const to = Math.round(y / step);
    if (to !== move.to) {
      move = { ...move, to };
      sound(rowsEl, 'select', 0.5);
    }
  }

  /** Which way the pointer asks the list to scroll, and how far into that edge's zone it is, 0 to 1. */
  function pull(list: HTMLElement): { way: -1 | 0 | 1; depth: number } {
    const { top, bottom } = reach(list);
    const zone = Math.min(EDGE, (bottom - top) / 4);
    const above = 1 - (hand.y - top) / zone;
    const below = 1 - (bottom - hand.y) / zone;
    if (above <= 0 && below <= 0) hand.clear = true;
    // A row picked up inside a zone does not set the list off until it heads for that edge.
    if (below > 0 && (hand.clear || hand.y > hand.y0) && list.scrollTop < list.scrollHeight - list.clientHeight - 1) {
      return { way: 1, depth: below };
    }
    if (above > 0 && (hand.clear || hand.y < hand.y0) && list.scrollTop > 0) return { way: -1, depth: above };
    return { way: 0, depth: 0 };
  }

  /** Every frame of a drag, so the list goes on scrolling under a pointer that is held still. */
  function onFrame(now: number) {
    if (!dragging || !listEl) return;
    const { way, depth } = pull(listEl);
    heading = way;
    if (edges) {
      const elapsed = Math.max(0, Math.min(50, now - lastFrame));
      speed = way ? speedAt(depth) : 0;
      if (way) {
        // scrollTop may round to whole pixels, so the exact position is kept here. A wheel moves it too.
        if (Math.abs(listEl.scrollTop - scrollPos) > 1) scrollPos = listEl.scrollTop;
        scrollPos += (way * speed * elapsed) / 1000;
        listEl.scrollTop = scrollPos;
      }
    }
    lastFrame = now;
    place();
    frame = requestAnimationFrame(onFrame);
  }

  function startDrag(id: string, y0: number, y: number) {
    const from = begin(id);
    if (!listEl || !rowsEl) return;
    const rowTop = listEl.getBoundingClientRect().top + rowsEl.offsetTop - listEl.scrollTop + from * step;
    hand = { y, y0, grab: Math.max(0, Math.min(rowHeight, y0 - rowTop)), clear: false };
    scrollPos = listEl.scrollTop;
    statusText = '';
    dragging = true;
    lastFrame = performance.now();
    frame = requestAnimationFrame(onFrame);
    place();
  }

  function stopDrag() {
    cancelAnimationFrame(frame);
    dragging = false;
    speed = 0;
    heading = 0;
  }

  function dropDrag() {
    place();
    stopDrag();
    if (!move) return;
    const { id, from, to } = move;
    const slide = order[from];
    const where = `Dropped ${slide.title} at ${at(to, count)}.`;
    const moved = from !== to;
    if (id === GOAL && moved) dragCount += 1;
    if (!moved) void say(`Dropped ${slide.title} where it was, ${at(to, count)}.`);
    else if (id === GOAL && to === last) void say(`${slide.title} is last, in ${drags(dragCount)}.`, dragCount === 1 ? 'hit' : null);
    else if (id === GOAL && !edges) void say(`${where} Scroll the list, then drag it again.`, 'miss');
    else void say(where);
    sound(rowsEl, 'drop');
    settle();
  }

  function cancelDrag() {
    if (!dragging || !move) return;
    stopDrag();
    const { from } = move;
    move = { ...move, to: from };
    void say(`Cancelled. ${order[from].title} is back at ${at(from, count)}.`);
    sound(rowsEl, 'release');
    settle();
  }

  function onPointerDown(e: PointerEvent, slide: Slide) {
    if (e.button !== 0 || press) return;
    swallowClick = e === stoppedBy;
    if (swallowClick) return;
    if (lifted) {
      // A press on the held row's own handle drops it. On another's, the held row goes back.
      if (move?.id === slide.id) {
        drop();
        swallowClick = true;
      } else cancelLift();
    }
    commit();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    press = { pointerId: e.pointerId, y: e.clientY, id: slide.id, el };
  }

  function onPointerMove(e: PointerEvent) {
    if (!press || e.pointerId !== press.pointerId) return;
    if (dragging) {
      hand.y = e.clientY;
      place();
    } else if (Math.abs(e.clientY - press.y) >= DEAD_ZONE) {
      swallowClick = true;
      stop = press.id;
      startDrag(press.id, press.y, e.clientY);
      sound(press.el, 'lift');
    }
  }

  function onPointerUp(e: PointerEvent) {
    if (!press || e.pointerId !== press.pointerId) return;
    press = null;
    if (!dragging) return;
    hand.y = e.clientY;
    dropDrag();
  }

  /** The browser took the pointer away, or Escape did. */
  function letGo() {
    if (!press) return;
    const { el, pointerId } = press;
    press = null;
    cancelDrag();
    if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
  }

  // ---------- Without a drag: a press or a key lifts, the arrows carry, a press or a key drops, Escape cancels.

  /**
   * Keeps a row and the ones beside it in view while it glides to its place, by scrolling the list and
   * only the list. It follows the row frame by frame, because a held arrow key restarts a smooth scroll
   * at every repeat and the list would never get anywhere.
   */
  function follow(id: string) {
    cancelAnimationFrame(following);
    const until = performance.now() + SETTLE_MS + 100;
    const next = (now: number) => {
      const row = handleOf(id)?.getBoundingClientRect();
      if (!listEl || !row || dragging) return;
      const list = listEl.getBoundingClientRect();
      const under = row.top - step - list.top;
      const over = row.bottom + step - list.bottom;
      if (under < 0) listEl.scrollTop += under;
      else if (over > 0) listEl.scrollTop += over;
      if (now < until) following = requestAnimationFrame(next);
    };
    following = requestAnimationFrame(next);
  }

  function lift(slide: Slide, el: HTMLElement) {
    if (lifted) cancelLift();
    // A press in Safari, or from a screen reader, may not move focus. The keys need it on the handle.
    if (document.activeElement !== el) el.focus({ preventScroll: true });
    const from = begin(slide.id);
    lifted = true;
    follow(slide.id);
    void say(`Picked up ${slide.title}, ${at(from, count)}.`);
    sound(el, 'lift');
  }

  function carry(by: number) {
    if (!lifted || !move) return;
    const to = Math.min(last, Math.max(0, move.to + by));
    if (to === move.to) {
      sound(rowsEl, 'miss', 0.5);
      return;
    }
    move = { ...move, to };
    follow(move.id);
    void say(`${order[move.from].title}, ${at(to, count)}.`);
    sound(rowsEl, 'select');
  }

  function endLift(id: string) {
    // The row's arrow buttons go when it is put down, and focus must not go with them.
    const handle = handleOf(id);
    if (handle?.closest('.row')?.contains(document.activeElement)) handle.focus({ preventScroll: true });
    lifted = false;
  }

  function drop() {
    if (!move) return;
    const { id, from, to } = move;
    endLift(id);
    void say(`Dropped ${order[from].title} at ${at(to, count)}.`, id === GOAL && to === last ? 'hit' : null);
    sound(rowsEl, 'drop');
    commit();
  }

  function cancelLift() {
    if (!lifted || !move) return;
    const { id, from } = move;
    endLift(id);
    move = { ...move, to: from };
    follow(id);
    void say(`Cancelled. ${order[from].title} is back at ${at(from, count)}.`);
    sound(rowsEl, 'release');
    settle();
  }

  function onHandleKeydown(e: KeyboardEvent, slide: Slide) {
    const el = e.currentTarget as HTMLElement;
    const holding = lifted && move?.id === slide.id;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      keyedAt = e.timeStamp;
      if (holding) drop();
      else if (!dragging) lift(slide, el);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const by = e.key === 'ArrowUp' ? -1 : 1;
      if (holding) carry(by);
      else if (!dragging) walk(indexOf(slide.id) + by);
    }
  }

  function walk(index: number) {
    if (index < 0 || index > last) return;
    commit();
    measure();
    stop = order[index].id;
    handleOf(stop)?.focus({ preventScroll: true });
    follow(stop);
  }

  function onHandleClick(e: MouseEvent, slide: Slide) {
    // A keyboard's press was handled on keydown, and the click that ends a drag is not a press.
    if (e.detail === 0 ? e.timeStamp - keyedAt < 500 : swallowClick) return;
    if (lifted && move?.id === slide.id) drop();
    else lift(slide, e.currentTarget as HTMLElement);
  }

  function onRowFocusOut(e: FocusEvent, slide: Slide) {
    if (committing || !lifted || move?.id !== slide.id) return;
    const row = e.currentTarget as HTMLElement;
    if (e.relatedTarget instanceof Node && row.contains(e.relatedTarget)) return;
    cancelLift();
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || (!lifted && !dragging)) return;
    e.preventDefault();
    if (endRun) ontakeover?.();
    else if (lifted) cancelLift();
    else letGo();
  }

  // ---------- The tray's run: a drawn pointer carries the slide to the bottom edge and holds it there.

  function takeOver(e: Event) {
    if (!endRun) return;
    // The slide goes back to its place, away from this press, so the press only stops the run.
    if (e.type === 'pointerdown') stoppedBy = e;
    ontakeover?.();
  }

  export function release() {
    if (!endRun) return;
    cancelDrag();
    endRun();
  }

  /** Resolves when the slide has been dropped, or the run was cut short. */
  export function run(): Promise<void> {
    return new Promise((resolve) => {
      const list = listEl;
      const stage = stageEl;
      const handle = handleOf(GOAL);
      if (!list || !stage || !handle) return resolve();
      const still = prefersReducedMotion.current;
      const travel = still ? 0 : RUN.travel;
      let raf = 0;
      let began = 0;
      let endSince = 0;
      let dropped = 0;

      endRun = () => {
        cancelAnimationFrame(raf);
        cursor = null;
        endRun = null;
        resolve();
      };
      list.scrollTop = 0;
      const grip = handle.getBoundingClientRect();
      const home = { x: grip.left + grip.width / 2, y: grip.top + grip.height / 2 - list.getBoundingClientRect().top };

      const next = (now: number) => {
        began ||= now;
        const t = now - began - RUN.appear;
        const box = list.getBoundingClientRect();
        const frameBox = stage.getBoundingClientRect();
        const share = travel ? Math.max(0, Math.min(1, t / travel)) : 1;
        const eased = share * share * (3 - 2 * share);
        const y = box.top + home.y + (box.height - RUN.inset - home.y) * eased;
        cursor = { x: home.x - frameBox.left, y: y - frameBox.top };
        if (t > 0 && !dropped) {
          if (dragging) hand.y = y;
          else startDrag(GOAL, box.top + home.y, y);
          const atEnd = list.scrollTop >= list.scrollHeight - list.clientHeight - 1;
          if (atEnd) endSince ||= now;
          const held = edges ? endSince > 0 && now - endSince > RUN.rest : t > travel + RUN.hold;
          if (share === 1 && held) {
            dropped = now;
            dropDrag();
          }
        }
        if (dropped && now - dropped > RUN.leave) endRun?.();
        else raf = requestAnimationFrame(next);
      };
      raf = requestAnimationFrame(next);
    });
  }

  onMount(() => () => {
    clearTimeout(commitTimer);
    cancelAnimationFrame(frame);
    cancelAnimationFrame(following);
    endRun?.();
  });
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div class="es">
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="es-stage ui-well"
    bind:this={stageEl}
    onpointerdowncapture={takeOver}
    onkeydowncapture={takeOver}
    onwheelcapture={takeOver}
  >
    <p class="es-head">
      <span id={`${idPrefix}-title`}>Slides</span>
      <span class="es-total">{count}</span>
    </p>
    <div class="es-frame">
      <div class="es-list" bind:this={listEl} onscroll={place}>
        <ol class="es-nums" aria-hidden="true">
          {#each order as _, index}
            <li>{index + 1}</li>
          {/each}
        </ol>
        <ol class="es-rows" class:is-settling={settling} aria-labelledby={`${idPrefix}-title`} bind:this={rowsEl}>
          {#each order as slide, index (slide.id)}
            {@const holding = held?.id === slide.id}
            <li
              class="row"
              class:is-goal={slide.id === GOAL}
              class:is-held={holding}
              class:is-dragging={holding && dragging}
              data-id={slide.id}
              style:translate={offsetOf(slide, index)}
              onfocusout={(e) => onRowFocusOut(e, slide)}
            >
              <button
                type="button"
                class="handle"
                tabindex={stop === slide.id ? 0 : -1}
                aria-label={`Reorder ${slide.title}`}
                aria-describedby={helpId}
                aria-pressed={holding && lifted}
                onfocus={() => (stop = slide.id)}
                onpointerdown={(e) => onPointerDown(e, slide)}
                onpointermove={onPointerMove}
                onpointerup={onPointerUp}
                onpointercancel={letGo}
                onlostpointercapture={letGo}
                onkeydown={(e) => onHandleKeydown(e, slide)}
                onclick={(e) => onHandleClick(e, slide)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M6 3.5h0M10 3.5h0M6 8h0M10 8h0M6 12.5h0M10 12.5h0" />
                </svg>
              </button>
              <span class="title">{slide.title}</span>
              {#if holding && lifted}
                {#each [{ by: -1, name: 'up', d: 'M8 12.5v-9M4 7.5l4-4 4 4' }, { by: 1, name: 'down', d: 'M8 3.5v9M4 8.5l4 4 4-4' }] as arrow (arrow.name)}
                  <!-- Pressing an arrow leaves focus on the handle, where the keys are. -->
                  <button
                    type="button"
                    class="arrow"
                    tabindex="-1"
                    aria-label={`Move ${slide.title} ${arrow.name}`}
                    onmousedown={(e) => e.preventDefault()}
                    onclick={() => carry(arrow.by)}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d={arrow.d} /></svg>
                  </button>
                {/each}
              {:else if slide.id === GOAL}
                <span class="goal" class:is-done={done}>{done ? 'Last' : 'Goes last'}</span>
              {/if}
            </li>
          {/each}
        </ol>
      </div>
      {#if edges}
        <div class="zones" class:is-on={showZones} aria-hidden="true">
          <i class="zone zone-top" class:is-lit={heading === -1} style:height={`${EDGE}px`}></i>
          <i class="zone zone-bottom" class:is-lit={heading === 1} style:height={`${EDGE}px`}></i>
        </div>
      {/if}
    </div>
    {#if cursor}
      <svg class="cursor" viewBox="0 0 24 24" aria-hidden="true" style:translate={`${cursor.x}px ${cursor.y}px`}>
        <path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z" />
      </svg>
    {/if}
  </div>

  {#if edges}
    <div class="ui-meter" class:is-off={!showZones}>
      <span class="ui-meter-dot" class:is-lit={speed > 0}></span>
      <span class="ui-meter-label">Scroll speed</span>
      <span class="ui-meter-track">
        <span class="ui-meter-fill" style:transform={`scaleX(${speed / FASTEST})`}></span>
      </span>
      <span class="ui-meter-value es-speed">{Math.round(speed)} px/s</span>
    </div>
  {:else}
    <div class="ui-meter-gap" aria-hidden="true"></div>
  {/if}

  <p class="ui-stats">
    <span class="ui-stat">Drags <span class="ui-count" class:is-ok={done && dragCount === 1}>{dragCount}</span></span>
    <span class="ui-stat">
      Place <span class="ui-count" class:is-ok={done}>{goalPlace + 1} of {count}</span>
    </span>
  </p>

  <p
    class="ui-hint"
    class:is-hit={!held && statusState === 'hit'}
    class:is-miss={!held && statusState === 'miss'}
    aria-hidden={statusText || held ? 'true' : undefined}
  >
    {#if held && lifted}
      <span class="ui-hint-pointer">Press Up or Down Arrow to move {held.title}, then Space to drop it or Escape to cancel.</span>
      <span class="ui-hint-touch">Tap an arrow to move {held.title}, then its handle to drop it.</span>
    {:else if dragging && heading !== 0}
      <span>{edges ? 'Scrolling. Move away from the edge to stop.' : 'The list stays where it is. Drop the slide, scroll, then drag it again.'}</span>
    {:else if dragging}
      <span>Let go to drop it here<span class="ui-hint-pointer">, or press Escape to cancel</span>.</span>
    {:else if statusText}
      <span>{statusText}</span>
    {:else}
      <span>
        Drag Thank you to the end of the list.
        <span class="ui-hint-pointer">Or Tab to its handle and press Space.</span>
        <span class="ui-hint-touch">Hold it by its handle.</span>
      </span>
    {/if}
  </p>
  <p class="vh" aria-live="polite">{statusText}</p>
  <p class="vh" id={helpId}>Press Space to pick it up, Up or Down Arrow to move it, Space to drop it, Escape to cancel.</p>
</div>

<style>
  .es {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .es-stage {
    position: relative;
    display: flex;
    flex-direction: column;
  }

  .es-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 40px;
    padding: 0 var(--s-3);
    border-bottom: 1px solid var(--ui-line);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .es-total {
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-weight: 500;
  }

  .es-frame {
    position: relative;
    display: flex;
    height: 236px;
    overflow: hidden;
    border-radius: 0 0 var(--r-well) var(--r-well);
  }

  /* Beside each other at a card's full height (pair.css), the lists take the room that is left. */
  @media (min-width: 720px) and (min-height: 600px) {
    .es-stage {
      flex: 1 1 auto;
    }

    .es-frame {
      flex: 1 1 212px;
      height: auto;
      min-height: 212px;
    }

    .es-list {
      position: absolute;
      inset: 0;
    }
  }

  /* Rows change places while the list scrolls, so the browser must not move the list to hold one still. */
  .es-list {
    flex: 1;
    display: flex;
    gap: 6px;
    min-width: 0;
    padding: 0 8px 0 6px;
    overflow: hidden auto;
    overflow-anchor: none;
    overscroll-behavior: contain;
    scroll-padding-block: 56px;
    scrollbar-width: thin;
    scrollbar-color: color-mix(in srgb, var(--ui-ink) 30%, transparent) transparent;
  }

  .es-nums,
  .es-rows {
    position: relative;
    display: grid;
    align-content: start;
    gap: 4px;
    height: max-content;
    margin: 6px 0;
    padding: 0;
    list-style: none;
  }

  .es-nums li {
    display: grid;
    place-items: center;
    width: 20px;
    height: 48px;
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    font-variant-numeric: tabular-nums;
  }

  .es-rows {
    flex: 1;
    min-width: 0;
    user-select: none;
    -webkit-user-select: none;
  }

  .row {
    position: relative;
    display: flex;
    align-items: center;
    height: 48px;
    min-width: 0;
    padding-right: 4px;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    transition:
      translate 300ms var(--ease-settle),
      box-shadow var(--t-quick) ease;
  }

  .row.is-goal {
    background: color-mix(in srgb, var(--ui-accent-vivid) 14%, var(--ui-surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
  }

  .row.is-held {
    z-index: 3;
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      var(--ui-float);
  }

  .row.is-dragging {
    transition: box-shadow var(--t-quick) ease;
  }

  .es-rows.is-settling .row {
    transition: none;
  }

  /* Only the handle takes a finger's drag. Anywhere else on a row, a finger scrolls the list. */
  .handle {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 48px;
    padding: 0;
    border: 0;
    border-radius: var(--r-control);
    background: none;
    color: var(--ui-muted);
    cursor: grab;
    touch-action: none;
    -webkit-tap-highlight-color: transparent;
  }

  .handle:focus-visible {
    outline-offset: -3px;
  }

  .row.is-dragging .handle {
    cursor: grabbing;
  }

  .row.is-goal .handle,
  .row.is-held .handle {
    color: var(--ui-accent);
  }

  /* A held row's own outline marks where focus is. */
  .row.is-held .handle:focus-visible {
    outline: none;
  }

  .handle svg,
  .arrow svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .arrow svg {
    width: 16px;
    height: 16px;
    stroke-width: 1.8;
  }

  @media (hover: hover) and (pointer: fine) {
    .handle:hover {
      color: var(--ui-ink);
    }

    .arrow:hover {
      background: var(--ui-accent-soft);
    }
  }

  .title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-weight: 500;
    letter-spacing: -0.01em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .goal {
    flex: none;
    margin-right: 6px;
    padding: 2px var(--s-2);
    border-radius: var(--r-chip);
    background: var(--ui-surface);
    color: var(--ui-accent);
    font-size: var(--fs-label);
    font-weight: 600;
  }

  .goal.is-done {
    color: var(--ui-ok);
  }

  .arrow {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: var(--r-control);
    background: none;
    color: var(--ui-accent);
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .zones {
    position: absolute;
    inset: 0;
    z-index: 4;
    pointer-events: none;
    opacity: 0;
    transition: opacity var(--t-quick) ease;
  }

  .zones.is-on {
    opacity: 1;
  }

  .zone {
    position: absolute;
    inset-inline: 0;
    border: 0 dashed var(--ui-accent-vivid);
    transition: background-color var(--t-quick) ease;
  }

  .zone-top {
    top: 0;
    border-bottom-width: 1.5px;
  }

  .zone-bottom {
    bottom: 0;
    border-top-width: 1.5px;
  }

  .zone.is-lit {
    background: var(--ui-accent-strong);
  }

  .cursor {
    position: absolute;
    top: -2px;
    left: -4px;
    z-index: 5;
    width: 24px;
    height: 24px;
    fill: #111922;
    stroke: #ffffff;
    stroke-width: 1.8;
    stroke-linejoin: round;
    pointer-events: none;
  }

  .es-speed {
    min-width: 8ch;
    text-align: right;
  }
</style>
