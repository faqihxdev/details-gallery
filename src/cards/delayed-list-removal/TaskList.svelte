<script lang="ts">
  import { onDestroy, tick, untrack } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { slide } from 'svelte/transition';
  import { playTactile } from '../../lib/tactile-audio';
  import { AIM_MS, LEAVE_MS, REST_MS, TASKS, type Task, type View } from './tasks';

  interface Props {
    /** at-once: a row goes the moment it stops matching the filter. held: it waits until the visitor is out of the way. */
    mode: 'at-once' | 'held';
    showState?: boolean;
    /** Runs when a visitor acts in this window. */
    ontake: () => void;
  }

  let { mode, showState = false, ontake }: Props = $props();

  const careful = $derived(mode === 'held');

  let stageEl: HTMLDivElement | undefined = $state();
  let viewsEl: HTMLDivElement | undefined = $state();

  let tasks = $state<Task[]>(TASKS.map((task) => ({ ...task })));
  let view = $state<View>('open');
  /** Rows that no longer match the filter and have not left yet. */
  let held = $state<string[]>([]);
  let left = $state(0);
  let limit = $state(REST_MS);
  let ticks = $state(0);
  let wrong = $state(0);
  let note = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });
  let said = $state('');
  let ghost = $state<{ x: number; y: number; down: boolean } | null>(null);

  const matches = (task: Task) => task.done === (view === 'done');
  const rows = $derived(tasks.filter((task) => matches(task) || held.includes(task.id)));
  const openCount = $derived(tasks.filter((task) => !task.done).length);
  const hint = $derived.by(() => {
    if (view === 'open') return 'Tick Pay the rent, then Book the dentist, as fast as you can.';
    return rows.length ? 'Untick a task to send it back to Open.' : 'Tick a task under Open to see it here.';
  });
  const shown = $derived(prefersReducedMotion.current ? Math.ceil(left / 1000) * 1000 : left);

  /** What was in each place before the rows last moved, and when that was. */
  let lastMove: { at: number; titles: string[] } | undefined;
  let lastTicked = '';

  let byPointer = false;
  let touch = false;
  let inside = false;
  let pressed = false;
  let spot = { x: 0, y: 0 };

  let quiet = 0;
  let frame = 0;
  let lastFrameAt = 0;

  /** Each play of the tray's clicks has a number, so a newer one or a reset ends it. */
  let plays = 0;
  let playing = false;
  let ghostInside = false;

  /** The tray reads both results out itself, so a window it plays stays quiet. */
  async function tell(text: string, tone?: 'hit' | 'miss') {
    note = { text, tone };
    said = '';
    if (playing || !text) return;
    await tick();
    said = `${text} ${openCount} open.`;
  }

  function keyboardInside(): boolean {
    const active = document.activeElement;
    return Boolean(active && stageEl?.contains(active) && active.matches(':focus-visible'));
  }

  function step(now: number) {
    // A background tab stops sending frames; the cap keeps the wait from running out unseen.
    const elapsed = Math.min(now - lastFrameAt, 100);
    lastFrameAt = now;
    quiet = pressed ? 0 : quiet + elapsed;
    // A finger is never over the list between two taps, so touch always gets the longer wait.
    limit = inside || ghostInside || touch || keyboardInside() ? REST_MS : LEAVE_MS;
    left = Math.max(0, limit - quiet);
    if (left > 0) frame = requestAnimationFrame(step);
    else void release();
  }

  function startWait() {
    quiet = 0;
    if (frame) return;
    lastFrameAt = performance.now();
    frame = requestAnimationFrame(step);
  }

  function stopWait() {
    cancelAnimationFrame(frame);
    frame = 0;
    left = 0;
  }

  const inputOf = (id: string) => stageEl?.querySelector<HTMLInputElement>(`[data-task="${id}"]`);

  /** Takes every held row out in one move. */
  async function release() {
    const paused = limit === REST_MS;
    stopWait();
    const leaving = rows.filter((task) => held.includes(task.id));
    if (!leaving.length) return;

    const at = rows.findIndex((task) => inputOf(task.id) === document.activeElement);
    if (at !== -1 && held.includes(rows[at].id)) {
      const stays = (task: Task) => !held.includes(task.id);
      const next = rows.slice(at).find(stays) ?? rows.slice(0, at).findLast(stays);
      const target = next ? inputOf(next.id) : viewsEl?.querySelector<HTMLElement>('[aria-pressed="true"]');
      target?.focus({ preventScroll: true });
    }

    lastMove = { at: performance.now(), titles: rows.map((task) => task.title) };
    held = [];
    const names = leaving.map((task) => task.title);
    const who = names.length > 2 ? `${names.length} tasks` : names.join(' and ');
    const together = names.length > 1 ? ' together' : '';
    void tell(`${who} left the list${together} once you had ${paused ? 'paused' : 'moved away'}.`, 'hit');
  }

  /** The row that was in this one's place, if the rows moved too recently to have been aimed at as they are now. */
  function swappedFor(task: Task): { title: string; ago: string } | undefined {
    if (!byPointer || !lastMove) return undefined;
    const ago = performance.now() - lastMove.at;
    const title = lastMove.titles[rows.findIndex((row) => row.id === task.id)];
    if (ago > AIM_MS || !title || title === task.title) return undefined;
    return { title, ago: `${Math.max(0.1, ago / 1000).toFixed(1)} s` };
  }

  async function toggle(task: Task) {
    const swapped = swappedFor(task);
    const titles = rows.map((row) => row.title);
    const before = held.length > 0 ? lastTicked : '';

    task.done = !task.done;
    // Also true for a row caught while the gap is closing, which comes back.
    const cancelled = matches(task);
    ticks += 1;
    lastTicked = task.title;
    const did = `${task.done ? 'Ticked' : 'Unticked'} ${task.title}`;
    if (stageEl) playTactile(stageEl, swapped ? 'miss' : task.done ? 'check-on' : 'check-off', 0.6);

    if (careful) {
      held = cancelled ? held.filter((id) => id !== task.id) : [...held, task.id];
      if (held.length) startWait();
      else stopWait();
    } else {
      lastMove = { at: performance.now(), titles };
    }

    if (swapped) {
      wrong += 1;
      void tell(`${did}. ${swapped.ago} earlier, ${swapped.title} was in that place.`, 'miss');
    } else if (cancelled) {
      void tell(`${did} in time, so it stays on the list.`, 'hit');
    } else if (!careful) {
      await tick();
      const lost = !byPointer && document.activeElement === document.body;
      void tell(`${did}. It went at once${lost ? ', and the focus with it' : ''}.`, lost ? 'miss' : undefined);
    } else if (before) {
      void tell(`${did}. Nothing had moved since ${before}.`, 'hit');
    } else {
      void tell(`${did}. It keeps its place until you pause or move away.`);
    }
  }

  function show(next: View) {
    if (next === view) return;
    stopWait();
    held = [];
    lastMove = undefined;
    view = next;
    void tell('');
  }

  function onPointerDown(e: PointerEvent) {
    byPointer = true;
    touch = e.pointerType === 'touch';
    if (!touch) inside = true;
    pressed = true;
    quiet = 0;
  }

  /** Browsers also send a move when the page shifts under a still pointer, so the place has to have changed. */
  function onPointerMove(e: PointerEvent) {
    if (e.pointerType === 'touch' || (e.clientX === spot.x && e.clientY === spot.y)) return;
    spot = { x: e.clientX, y: e.clientY };
    touch = false;
    inside = true;
    quiet = 0;
  }

  function onPointerLeave(e: PointerEvent) {
    if (e.pointerType === 'touch') return;
    inside = false;
    quiet = 0;
  }

  function onKeydown() {
    byPointer = false;
    touch = false;
    quiet = 0;
  }

  /** A click elsewhere also takes the focus out, but the pointer has already said when it left. */
  function onFocusOut(e: FocusEvent) {
    if (!byPointer && !stageEl?.contains(e.relatedTarget as Node | null)) quiet = 0;
  }

  /** Ends the tray's clicks where they are. */
  export function stop() {
    plays += 1;
    playing = false;
    ghostInside = false;
    ghost = null;
  }

  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

  /** The tray's two clicks: both places are picked before the first one, as a hand in a hurry does. */
  export async function play(): Promise<string> {
    stop();
    const run = plays;
    const boxes = [...(stageEl?.querySelectorAll('.box') ?? [])].slice(1, 3);
    if (!stageEl || boxes.length < 2) return '';
    playing = true;
    ghostInside = true;
    const still = prefersReducedMotion.current;
    const origin = stageEl.getBoundingClientRect();
    const [first, second] = boxes.map((box) => {
      const rect = box.getBoundingClientRect();
      return { x: rect.left - origin.left + rect.width / 2, y: rect.top - origin.top + rect.height / 2 };
    });

    const glide = async (from: { x: number; y: number }, to: { x: number; y: number }, ms: number) => {
      const start = performance.now();
      for (let t = 0; t < 1 && run === plays; ) {
        await new Promise(requestAnimationFrame);
        t = still ? 1 : Math.min(1, (performance.now() - start) / ms);
        const eased = cubicOut(t);
        if (run === plays) ghost = { x: from.x + (to.x - from.x) * eased, y: from.y + (to.y - from.y) * eased, down: false };
      }
    };
    const click = async (point: { x: number; y: number }) => {
      if (run !== plays || !stageEl) return;
      const y = stageEl.getBoundingClientRect().top + point.y;
      const row = [...stageEl.querySelectorAll('li')].find((li) => {
        const rect = li.getBoundingClientRect();
        return y >= rect.top && y < rect.bottom;
      });
      ghost = { ...point, down: true };
      byPointer = true;
      touch = false;
      row?.querySelector('input')?.click();
      await pause(110);
      if (run === plays) ghost = { ...point, down: false };
    };

    const away = { x: first.x + 90, y: second.y + 120 };
    await glide(away, first, 560);
    await click(first);
    await glide(first, second, 260);
    await click(second);
    if (run !== plays) return '';
    const result = note.text;
    await pause(700);
    if (run !== plays) return '';
    ghostInside = false;
    quiet = 0;
    await glide(second, away, 420);
    if (run !== plays) return '';
    ghost = null;
    while (held.length && run === plays) await new Promise(requestAnimationFrame);
    if (run !== plays) return '';
    playing = false;
    return note.text === result ? result : `${result} ${note.text}`;
  }

  /** Rows with no wait go in the same frame; held ones close the gap in one short move. */
  const leave = (node: Element) =>
    slide(node, { duration: untrack(() => careful) && !prefersReducedMotion.current ? 200 : 0, easing: cubicOut });

  onDestroy(() => {
    plays += 1;
    if (frame) cancelAnimationFrame(frame);
  });
</script>

<svelte:window onpointerup={() => (pressed = false)} onpointercancel={() => (pressed = false)} />

<div class="root" role="presentation" onkeydown={ontake} onpointerdowncapture={(e) => e.isTrusted && ontake()}>
  <div class="head">
    <h2 class="heading">To do</h2>
    <div class="views" role="group" aria-label="Show tasks" bind:this={viewsEl}>
      <button type="button" class="ui-btn ui-btn-sm" aria-pressed={view === 'open'} onclick={() => show('open')}>
        Open <span class="n">{openCount}</span>
      </button>
      <button type="button" class="ui-btn ui-btn-sm" aria-pressed={view === 'done'} onclick={() => show('done')}>
        Done <span class="n">{tasks.length - openCount}</span>
      </button>
    </div>
  </div>

  <div
    class="stage ui-well"
    role="presentation"
    style:--rows={TASKS.length}
    bind:this={stageEl}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerleave={onPointerLeave}
    onkeydown={onKeydown}
    onfocusout={onFocusOut}
  >
    {#key view}
      <ul class="list" aria-label={view === 'open' ? 'Open tasks' : 'Done tasks'}>
        {#each rows as task (task.id)}
          <li out:leave>
            <label class="row" class:is-done={task.done}>
              <input type="checkbox" class="box" data-task={task.id} checked={task.done} onchange={() => toggle(task)} />
              <span class="title">{task.title}</span>
            </label>
          </li>
        {/each}
      </ul>
    {/key}
    {#if rows.length === 0}
      <p class="empty">{view === 'open' ? 'Nothing left to do.' : 'Nothing done yet.'}</p>
    {/if}

    {#if ghost}
      <svg class="ghost" class:is-down={ghost.down} viewBox="0 0 24 24" aria-hidden="true" style:left={`${ghost.x}px`} style:top={`${ghost.y}px`}>
        <path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z" />
      </svg>
    {/if}
  </div>
</div>

{#if careful}
  <div class="ui-meter" class:is-off={!showState} aria-hidden="true">
    <span class="ui-meter-dot" class:is-lit={held.length > 0}></span>
    <span class="ui-meter-label">{held.length ? `Holding ${held.length}` : 'Holding none'}</span>
    <span class="ui-meter-track">
      <span class="ui-meter-fill" style:transform={`scaleX(${(shown / REST_MS).toFixed(4)})`}></span>
    </span>
    <span class="ui-meter-note">Leaves in</span>
    <span class="ui-meter-value">{(shown / 1000).toFixed(1)} s</span>
  </div>
{:else}
  <div class="ui-meter-gap"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Ticks <span class="ui-count">{ticks}</span></span>
  <span class="ui-stat">
    Wrong task
    <span class="ui-count" class:is-error={wrong > 0} class:is-ok={wrong === 0 && ticks > 1}>{wrong}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={note.tone === 'hit'} class:is-miss={note.tone === 'miss'} aria-hidden={said ? 'true' : undefined}>
  <span>
    {note.text || hint}
  </span>
</p>
<p class="vh" role="status">{said}</p>

<style>
  .root {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 10px;
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .heading {
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .views {
    display: flex;
    gap: 6px;
  }

  .n {
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  .stage {
    --row-h: 44px;
    position: relative;
    flex: 1 1 auto;
    min-height: calc(var(--row-h) * var(--rows));
  }

  .list {
    border-radius: inherit;
    overflow: hidden;
  }

  li {
    height: var(--row-h);
  }

  li + li {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    height: var(--row-h);
    padding: 0 14px;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  .box {
    -webkit-appearance: none;
    appearance: none;
    flex: none;
    width: 20px;
    height: 20px;
    margin: 0;
    border-radius: var(--r-chip);
    background: var(--ui-surface) center / 14px 14px no-repeat;
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ui-muted) 80%, transparent);
    cursor: pointer;
  }

  .box:checked {
    background-color: var(--ui-accent);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 14'%3E%3Cpath d='M3 7.3 5.7 10 11 4.4' fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    box-shadow: none;
  }

  .title {
    min-width: 0;
    overflow: hidden;
    font-weight: 500;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .is-done .title {
    color: var(--ui-muted);
    text-decoration: line-through;
  }

  .row:has(:focus-visible) {
    border-radius: var(--r-well);
    outline: 2px solid var(--ui-accent);
    outline-offset: -2px;
  }

  .row .box:focus-visible {
    outline: none;
  }

  .empty {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: var(--ui-muted);
  }

  .ghost {
    position: absolute;
    z-index: 3;
    width: 24px;
    height: 24px;
    margin: -2px 0 0 -4px;
    fill: #111922;
    stroke: #fff;
    stroke-width: 1.8;
    stroke-linejoin: round;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
    pointer-events: none;
    transform-origin: 4px 2px;
    transition: transform var(--t-press) var(--ease-press);
  }

  .ghost.is-down {
    transform: scale(0.86);
  }

  .ui-meter-label {
    min-width: 6.2em;
  }

  @media (hover: hover) and (pointer: fine) {
    .row:hover {
      background: var(--ui-accent-soft);
    }
  }
</style>
