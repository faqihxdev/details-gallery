<script lang="ts">
  import { flushSync, onDestroy, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { DEAD_ZONE, SETTLE_MS, TASKS, at, keyName, type Task } from './tasks';

  interface Props {
    /** 'drag' moves only by dragging; 'every' also moves by keyboard and by the Move menu. */
    mode: 'drag' | 'every';
    idPrefix: string;
    showHeard?: boolean;
  }

  /** One move in progress: by a pointer, by keys after a lift, or by a menu pick. */
  interface Move {
    id: string;
    from: number;
    to: number;
    via: 'pointer' | 'key' | 'menu';
  }

  interface Press {
    pointerId: number;
    y0: number;
    index: number;
    id: string;
    el: HTMLElement;
  }

  let { mode, idPrefix, showHeard = false }: Props = $props();

  let listEl: HTMLOListElement | undefined = $state();

  let order = $state<Task[]>([...TASKS]);
  let move = $state<Move | null>(null);
  let lifted = $state(false);
  let dragging = $state(false);
  let dragY = $state(0);
  let step = $state(0);
  let settling = $state(false);
  let menuId = $state<string | null>(null);
  let moves = $state(0);
  let freeMoves = $state(0);
  let ignored = $state(0);
  let heard = $state('');
  let statusText = $state('');
  let statusState = $state<'hit' | 'miss' | null>(null);

  let press: Press | null = null;
  let base = 0;
  let commitTimer = 0;
  let committing = false;
  let keyedAt = -Infinity;

  const every = $derived(mode === 'every');
  const count = $derived(order.length);
  const liftedTask = $derived(lifted && move ? order.find((task) => task.id === move?.id) : undefined);
  const helpId = $derived(`${idPrefix}-help`);

  const settleMs = () => (prefersReducedMotion.current ? 0 : SETTLE_MS);
  const indexOf = (id: string) => order.findIndex((task) => task.id === id);

  function rowOf(id: string): HTMLElement | null {
    return listEl?.querySelector<HTMLElement>(`[data-id="${id}"]`) ?? null;
  }

  function measureStep() {
    const first = listEl?.querySelector<HTMLElement>('.row');
    if (!first || !listEl) return;
    const gap = parseFloat(getComputedStyle(listEl).rowGap) || 0;
    step = first.offsetHeight + gap;
  }

  /** What the demo reports. In With it is what the list says aloud; Without reports a drag but never where the task went. */
  async function say(text: string, state: 'hit' | 'miss' | null = null) {
    statusState = state;
    statusText = '';
    await tick();
    statusText = text;
  }

  // While a row is moving, the rows slide with transforms. The list itself is reordered only
  // once the move ends, so no row is moved in the DOM while it is held or has focus.
  function offsetOf(task: Task, index: number): string | undefined {
    if (!move) return undefined;
    if (task.id === move.id) {
      return dragging ? `0px ${dragY}px` : `0px ${(move.to - move.from) * step}px`;
    }
    if (move.from < move.to && index > move.from && index <= move.to) return `0px ${-step}px`;
    if (move.to < move.from && index >= move.to && index < move.from) return `0px ${step}px`;
    return undefined;
  }

  function commit() {
    clearTimeout(commitTimer);
    commitTimer = 0;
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
    if (active instanceof HTMLElement && listEl?.contains(active) && document.activeElement !== active) {
      active.focus({ preventScroll: true });
    }
    committing = false;
    requestAnimationFrame(() => (settling = false));
  }

  function settle() {
    clearTimeout(commitTimer);
    commitTimer = window.setTimeout(commit, settleMs());
  }

  function begin(task: Task, via: Move['via']) {
    commit();
    measureStep();
    const from = indexOf(task.id);
    move = { id: task.id, from, to: from, via };
    return from;
  }

  function counted(moved: boolean, byPointer: boolean) {
    if (!moved) return;
    moves += 1;
    if (!byPointer) freeMoves += 1;
  }

  // ---------- Keys: Space or Enter lifts, the arrows carry, Space or Enter drops, Escape cancels.

  function lift(task: Task, el: HTMLElement) {
    // Another task still held, from a press that never took focus, goes back first.
    const held = lifted && move && move.id !== task.id ? order.find((item) => item.id === move?.id) : undefined;
    if (held) cancel(held, null);
    menuId = null;
    // A screen reader's press may not move focus. The keys and the blur that cancels need it on the handle.
    if (document.activeElement !== el) el.focus({ preventScroll: true });
    const from = begin(task, 'key');
    lifted = true;
    heard = `Picked up ${task.title}, ${at(from, count)}.`;
    void say(heard);
    playTactile(el, 'lift');
  }

  function carry(task: Task, by: number, el: Element) {
    if (!move) return;
    const to = Math.min(count - 1, Math.max(0, move.to + by));
    if (to === move.to) {
      playTactile(el, 'miss', 0.5);
      return;
    }
    move = { ...move, to };
    heard = `${task.title}, ${at(to, count)}.`;
    void say(heard);
    playTactile(el, 'select');
  }

  function drop(task: Task, el: Element) {
    if (!move) return;
    const moved = move.to !== move.from;
    lifted = false;
    heard = moved ? `Dropped ${task.title} at ${at(move.to, count)}.` : `Dropped ${task.title} where it was, ${at(move.to, count)}.`;
    void say(heard, moved ? 'hit' : null);
    counted(moved, false);
    playTactile(el, 'drop');
    commit();
  }

  function cancel(task: Task, el: Element | null) {
    if (!move) return;
    const from = move.from;
    lifted = false;
    move = { ...move, to: from };
    heard = `Cancelled. ${task.title} is back at ${at(from, count)}.`;
    void say(heard);
    if (el) playTactile(el, 'release');
    settle();
  }

  function onHandleKeydown(e: KeyboardEvent, task: Task) {
    const name = keyName(e.key);
    if (!name) {
      if (e.key === 'Escape' && lifted && move?.id === task.id) {
        e.preventDefault();
        cancel(task, e.currentTarget as Element);
      }
      return;
    }
    if (e.repeat && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    if (e.key === ' ' || e.key === 'Enter') keyedAt = e.timeStamp;
    const el = e.currentTarget as HTMLElement;

    if (!every) {
      ignored += 1;
      void say(`${name} did nothing. This list moves only by dragging.`, 'miss');
      playTactile(el, 'miss');
      return;
    }

    const holding = lifted && move?.id === task.id;
    if (e.key === ' ' || e.key === 'Enter') {
      if (holding) drop(task, el);
      else lift(task, el);
    } else if (holding && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      carry(task, e.key === 'ArrowUp' ? -1 : 1, el);
    } else if (!holding && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      // Before a lift, the arrows walk from handle to handle.
      const next = indexOf(task.id) + (e.key === 'ArrowUp' ? -1 : 1);
      if (next >= 0 && next < count) rowOf(order[next].id)?.querySelector<HTMLElement>('.handle')?.focus();
    }
  }

  // A screen reader in browse mode presses a button with a click and no key. That click lifts and drops too.
  function onHandleClick(e: MouseEvent, task: Task) {
    if (e.detail !== 0 || e.timeStamp - keyedAt < 500) return;
    const el = e.currentTarget as HTMLElement;
    if (!every) {
      ignored += 1;
      void say('Pressing the handle did nothing. This list moves only by dragging.', 'miss');
      playTactile(el, 'miss');
      return;
    }
    if (lifted && move?.id === task.id) drop(task, el);
    else lift(task, el);
  }

  function onHandleBlur(task: Task) {
    if (committing || !lifted || move?.id !== task.id) return;
    cancel(task, null);
  }

  // ---------- Pointer: hold the handle and drag.

  function onPointerDown(e: PointerEvent, task: Task) {
    if (e.button !== 0 || press) return;
    // A pointer that reaches for a handle while a task is lifted by keys puts that task back first.
    const held = lifted && move ? order.find((item) => item.id === move?.id) : undefined;
    if (held) cancel(held, null);
    commit();
    menuId = null;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    measureStep();
    press = { pointerId: e.pointerId, y0: e.clientY, index: indexOf(task.id), id: task.id, el };
  }

  function onPointerMove(e: PointerEvent, task: Task) {
    if (!press || e.pointerId !== press.pointerId) return;
    const dy = e.clientY - press.y0;
    if (!dragging) {
      if (Math.abs(dy) < DEAD_ZONE) return;
      base = dy;
      dragging = true;
      move = { id: task.id, from: press.index, to: press.index, via: 'pointer' };
      playTactile(e.currentTarget as Element, 'lift');
    }
    const last = count - 1;
    dragY = Math.min((last - press.index) * step + 8, Math.max(-press.index * step - 8, dy - base));
    const to = Math.min(last, Math.max(0, Math.round(press.index + dragY / step)));
    if (move && to !== move.to) {
      move = { ...move, to };
      playTactile(e.currentTarget as Element, 'select', 0.6);
    }
  }

  function onPointerUp(e: PointerEvent, task: Task) {
    if (!press || e.pointerId !== press.pointerId) return;
    press = null;
    if (!dragging || !move) {
      if (e.pointerType !== 'touch' || !every) {
        void say(every ? 'Drag the handle, or press Move.' : 'Nothing moved. Hold the handle and drag.');
      }
      return;
    }
    const el = e.currentTarget as Element;
    const moved = move.to !== move.from;
    dragging = false;
    counted(moved, true);
    if (every) {
      heard = moved ? `Dropped ${task.title} at ${at(move.to, count)}.` : `Dropped ${task.title} where it was.`;
      void say(heard, moved ? 'hit' : null);
    } else {
      void say(moved ? `Dragged ${task.title}. Nothing was read out.` : `Put ${task.title} back.`);
    }
    playTactile(el, 'drop');
    settle();
  }

  function onPointerCancel() {
    if (!press) return;
    press = null;
    if (dragging && move) {
      dragging = false;
      move = { ...move, to: move.from };
      settle();
    }
  }

  /** Escape during a drag: let go of the pointer and slide the task back. */
  function stopDrag() {
    const held = press;
    if (!held) return;
    onPointerCancel();
    if (held.el.hasPointerCapture(held.pointerId)) held.el.releasePointerCapture(held.pointerId);
  }

  // ---------- The Move menu: the same moves as a list of buttons, for a tap, a click or the keyboard.

  /** The moves that go somewhere new from this place, with Move up or Move down kept over a jump to the same place. */
  function choicesFor(index: number): { label: string; to: number }[] {
    const choices = [
      { label: 'Move to top', to: 0 },
      { label: 'Move up', to: index - 1 },
      { label: 'Move down', to: index + 1 },
      { label: 'Move to bottom', to: count - 1 },
    ];
    return choices.filter(
      ({ label, to }) =>
        to >= 0 && to < count && to !== index && !(label.startsWith('Move to') && Math.abs(to - index) === 1),
    );
  }

  function menuItems(id: string): HTMLButtonElement[] {
    return [...(rowOf(id)?.querySelectorAll<HTMLButtonElement>('.item') ?? [])];
  }

  async function openMenu(task: Task, focusAt: number | null, el: Element) {
    commit();
    menuId = task.id;
    playTactile(el, 'panel-open', 0.45);
    if (focusAt === null) return;
    await tick();
    menuItems(task.id).at(focusAt)?.focus();
  }

  function closeMenu(returnFocus: boolean) {
    const id = menuId;
    if (!id) return;
    menuId = null;
    if (returnFocus) rowOf(id)?.querySelector<HTMLElement>('.more')?.focus();
  }

  function onMoreClick(e: MouseEvent, task: Task) {
    if (lifted) return;
    const el = e.currentTarget as Element;
    if (menuId === task.id) {
      closeMenu(false);
      playTactile(el, 'panel-close', 0.45);
      return;
    }
    // A click with no pointer behind it came from Enter or Space, so focus moves into the menu.
    void openMenu(task, e.detail === 0 ? 0 : null, el);
  }

  function onMoreKeydown(e: KeyboardEvent, task: Task) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const first = e.key === 'ArrowDown' ? 0 : -1;
    if (menuId === task.id) menuItems(task.id).at(first)?.focus();
    else void openMenu(task, first, e.currentTarget as Element);
  }

  function onItemKeydown(e: KeyboardEvent, task: Task, k: number) {
    const items = menuItems(task.id);
    const last = items.length - 1;
    let next: number;
    if (e.key === 'ArrowDown') next = k === last ? 0 : k + 1;
    else if (e.key === 'ArrowUp') next = k === 0 ? last : k - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
      return;
    } else return;
    e.preventDefault();
    items[next]?.focus();
  }

  function pick(task: Task, to: number, e: MouseEvent) {
    const from = begin(task, 'menu');
    closeMenu(true);
    move = { id: task.id, from, to, via: 'menu' };
    counted(true, false);
    heard = `Moved ${task.title} to ${at(to, count)}.`;
    void say(heard, 'hit');
    playTactile(e.currentTarget as Element, 'drop');
    settle();
  }

  function onRowFocusOut(e: FocusEvent, task: Task) {
    if (menuId !== task.id) return;
    const next = e.relatedTarget;
    if (next instanceof Node && rowOf(task.id)?.contains(next)) return;
    closeMenu(false);
  }

  // Escape wherever focus is: a click does not focus a button in every browser.
  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape') return;
    if (menuId) {
      const row = rowOf(menuId);
      const more = row?.querySelector<HTMLElement>('.more');
      closeMenu(Boolean(row?.contains(document.activeElement)));
      if (more) playTactile(more, 'panel-close', 0.45);
      return;
    }
    if (!every || !dragging || !press || !move) return;
    e.preventDefault();
    const task = order.find((item) => item.id === move?.id);
    const el = press.el;
    const from = move.from;
    stopDrag();
    if (!task) return;
    heard = `Cancelled. ${task.title} is back at ${at(from, count)}.`;
    void say(heard);
    playTactile(el, 'release');
  }

  function onDocumentPointerDown(e: PointerEvent) {
    if (!menuId || !(e.target instanceof Node)) return;
    if (rowOf(menuId)?.contains(e.target)) return;
    closeMenu(false);
  }

  onDestroy(() => clearTimeout(commitTimer));
</script>

<svelte:window onkeydown={onWindowKeydown} />
<svelte:document onpointerdown={onDocumentPointerDown} />

<div class="kr">
  <div class="kr-stage ui-well">
    <p class="kr-head" id={`${idPrefix}-title`}>Priorities</p>
    <div class="kr-body">
      <ol class="kr-nums" aria-hidden="true">
        {#each order as _, index}
          <li>{index + 1}</li>
        {/each}
      </ol>
      <ol
        class="kr-rows"
        class:is-settling={settling}
        class:is-holding={lifted}
        aria-labelledby={`${idPrefix}-title`}
        bind:this={listEl}
      >
        {#each order as task, index (task.id)}
          {@const holding = move?.id === task.id && (lifted || dragging)}
          <li
            class="row"
            class:is-held={holding}
            class:is-dragging={dragging && move?.id === task.id}
            class:is-low={index >= count / 2}
            class:has-menu={menuId === task.id}
            data-id={task.id}
            style:translate={offsetOf(task, index)}
            onfocusout={(e) => onRowFocusOut(e, task)}
          >
            <button
              type="button"
              class="handle"
              aria-label={every ? `Reorder ${task.title}` : `Drag ${task.title}`}
              aria-describedby={every ? helpId : undefined}
              aria-pressed={every ? holding && lifted : undefined}
              onpointerdown={(e) => onPointerDown(e, task)}
              onpointermove={(e) => onPointerMove(e, task)}
              onpointerup={(e) => onPointerUp(e, task)}
              onpointercancel={onPointerCancel}
              onlostpointercapture={onPointerCancel}
              onkeydown={(e) => onHandleKeydown(e, task)}
              onclick={(e) => onHandleClick(e, task)}
              onblur={() => onHandleBlur(task)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M6 3.5h0M10 3.5h0M6 8h0M10 8h0M6 12.5h0M10 12.5h0" />
              </svg>
            </button>
            <span class="title">{task.title}</span>
            {#if every}
              {#if holding && lifted}
                <span class="keys" aria-hidden="true">
                  <kbd>↑</kbd><kbd>↓</kbd>
                </span>
              {:else}
                <button
                  type="button"
                  class="ui-btn ui-btn-sm more"
                  id={`${idPrefix}-more-${task.id}`}
                  aria-label={`Move ${task.title}`}
                  aria-haspopup="menu"
                  aria-expanded={menuId === task.id}
                  aria-controls={menuId === task.id ? `${idPrefix}-menu-${task.id}` : undefined}
                  disabled={dragging}
                  onclick={(e) => onMoreClick(e, task)}
                  onkeydown={(e) => onMoreKeydown(e, task)}
                >
                  Move
                </button>
              {/if}
              {#if menuId === task.id}
                <div
                  class="menu"
                  id={`${idPrefix}-menu-${task.id}`}
                  role="menu"
                  aria-labelledby={`${idPrefix}-more-${task.id}`}
                >
                  {#each choicesFor(index) as choice, k (choice.label)}
                    <button
                      type="button"
                      class="item"
                      role="menuitem"
                      tabindex="-1"
                      onclick={(e) => pick(task, choice.to, e)}
                      onkeydown={(e) => onItemKeydown(e, task, k)}
                    >
                      {choice.label}
                    </button>
                  {/each}
                </div>
              {/if}
            {/if}
          </li>
        {/each}
      </ol>
    </div>
  </div>

  <div class="ui-meter kr-meter" class:is-off={every && !showHeard}>
    <span class="ui-meter-dot" class:is-lit={heard !== ''}></span>
    <span class="ui-meter-label">Heard</span>
    <span class="kr-heard" class:is-none={!heard}>{heard || (moves > 0 || ignored > 0 ? 'Nothing' : 'Nothing yet')}</span>
  </div>

  <p class="ui-stats">
    <span class="ui-stat">Moves <span class="ui-count">{moves}</span></span>
    {#if every}
      <span class="ui-stat">
        Without dragging <span class="ui-count" class:is-ok={freeMoves > 0}>{freeMoves}</span>
      </span>
    {:else}
      <span class="ui-stat">
        Keys ignored <span class="ui-count" class:is-error={ignored > 0}>{ignored}</span>
      </span>
    {/if}
  </p>

  <p
    class="ui-hint"
    class:is-hit={!liftedTask && statusState === 'hit'}
    class:is-miss={!liftedTask && statusState === 'miss'}
    aria-hidden={statusText || liftedTask ? 'true' : undefined}
  >
    {#if liftedTask}
      <span>Press Up or Down Arrow to move {liftedTask.title}, then Space to drop it or Escape to cancel.</span>
    {:else if statusText}
      <span>{statusText}</span>
    {:else if every}
      <span class="ui-hint-pointer">Drag a handle, press Move, or Tab to a handle and press Space.</span>
      <span class="ui-hint-touch">Drag a task by its handle, or tap Move.</span>
    {:else}
      <span class="ui-hint-pointer">Drag a task by its handle, then try Tab and Space.</span>
      <span class="ui-hint-touch">Drag a task by its handle.</span>
    {/if}
  </p>
  <p class="vh" aria-live="polite">{statusText}</p>
  {#if every}
    <p class="vh" id={helpId}>Press Space to pick it up, Up or Down Arrow to move it, Space to drop it, Escape to cancel.</p>
  {/if}
</div>

<style>
  .kr {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .kr-stage {
    position: relative;
    padding: 0 8px 8px;
  }

  .kr-head {
    display: flex;
    align-items: center;
    min-height: 40px;
    padding: 0 6px;
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .kr-body {
    display: flex;
    gap: 6px;
  }

  .kr-nums,
  .kr-rows {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .kr-nums li {
    display: grid;
    place-items: center;
    width: 18px;
    height: 52px;
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    font-variant-numeric: tabular-nums;
  }

  .kr-rows {
    flex: 1;
    min-width: 0;
    user-select: none;
    -webkit-user-select: none;
  }

  .row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 2px;
    height: 52px;
    padding-right: 4px;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    transition:
      translate 300ms var(--ease-spring),
      box-shadow var(--t-quick) ease,
      transform var(--t-spring) var(--ease-spring);
  }

  .row.has-menu {
    z-index: 4;
  }

  .row.is-held {
    z-index: 3;
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      var(--ui-float);
    transform: scale(1.02);
  }

  .row.is-dragging {
    transform: scale(1.03) rotate(-0.8deg);
    transition:
      box-shadow var(--t-quick) ease,
      transform var(--t-spring) var(--ease-spring);
  }

  .kr-rows.is-settling .row {
    transition: none;
  }

  .handle {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 48px;
    padding: 0;
    border: 0;
    border-radius: var(--r-chip);
    background: none;
    color: var(--ui-muted);
    cursor: grab;
    touch-action: none;
    -webkit-tap-highlight-color: transparent;
  }

  .row.is-dragging .handle {
    cursor: grabbing;
  }

  /* A held row's own outline marks where focus is. */
  .row.is-held .handle:focus-visible {
    outline: none;
  }

  .row.is-held .handle {
    color: var(--ui-accent);
  }

  .handle svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
  }

  @media (hover: hover) and (pointer: fine) {
    .handle:hover {
      color: var(--ui-ink);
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

  .more {
    flex: none;
    padding: 0 12px;
    touch-action: manipulation;
  }

  .keys {
    display: flex;
    gap: 4px;
    padding-right: 8px;
  }

  .keys kbd {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: var(--r-chip);
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
    font-family: inherit;
    font-size: var(--fs-small);
    font-weight: 600;
    line-height: 1;
  }

  .menu {
    position: absolute;
    top: calc(100% + 4px);
    right: 0;
    z-index: 4;
    display: grid;
    width: 160px;
    padding: var(--s-1);
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    animation: kr-pop var(--t-settle) var(--ease-settle) both;
    transform-origin: 100% 0;
  }

  .row.is-low .menu {
    top: auto;
    bottom: calc(100% + 4px);
    transform-origin: 100% 100%;
  }

  .item {
    display: flex;
    align-items: center;
    width: 100%;
    height: 44px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--r-chip);
    background: transparent;
    color: var(--ui-ink);
    font-weight: 500;
    letter-spacing: -0.01em;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color 100ms ease,
      color 100ms ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .item:hover {
      background-color: var(--ui-accent-soft);
      color: var(--ui-accent-ink);
    }
  }

  .item:focus-visible {
    outline-offset: -2px;
    background-color: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
  }

  .item:active {
    background-color: var(--ui-accent-strong);
  }

  .kr-meter {
    min-width: 0;
    align-items: flex-start;
    line-height: 1.4;
  }

  .kr-meter .ui-meter-dot {
    margin-top: calc(0.7em - 4px);
  }

  .kr-heard {
    flex: 1;
    min-width: 0;
    min-height: 2.8em;
    color: var(--ui-ink);
    text-wrap: pretty;
  }

  .kr-heard.is-none {
    color: var(--ui-muted);
  }

  @keyframes kr-pop {
    from {
      opacity: 0;
      transform: scale(0.9);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .row,
    .row.is-held,
    .row.is-dragging {
      transform: none;
      transition: none;
    }

    .menu {
      animation: none;
    }
  }
</style>
