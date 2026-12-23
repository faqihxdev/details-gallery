<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { KINDS, MOTION, MOTION_TOTAL, PACE, RECEIPTS, seconds } from './receipts';

  interface Props {
    /** animated: a menu plays its way in and out. calm: it is there, then gone. */
    mode: 'animated' | 'calm';
  }

  let { mode }: Props = $props();

  const calm = $derived(mode === 'calm');
  const uid = $derived(`cfa-${mode}`);
  const total = RECEIPTS.length;

  let stageEl: HTMLDivElement | undefined = $state();
  let againEl: HTMLButtonElement | undefined = $state();
  let triggerEls: (HTMLButtonElement | undefined)[] = $state([]);
  let menuEls: (HTMLDivElement | undefined)[] = $state([]);

  /** What each receipt is filed under, as an index into KINDS. */
  let filed = $state<(number | null)[]>(RECEIPTS.map(() => null));
  let open = $state<number | null>(null);
  let done = $state(false);
  let driven = $state(false);
  let lit = $state<number | null>(null);
  let note = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });
  let said = $state('');
  /** How long any menu has been on its way in or out, in ms. */
  let moved = $state(0);

  let startedAt = 0;
  /** Each run of the tray has a number, so a newer one or a visitor's own press ends it. */
  let plays = 0;

  const count = $derived(filed.filter((kind) => kind !== null).length);
  const next = $derived(filed.indexOf(null));

  // ---- The menus' motion, and how long it lasts ----

  interface Run {
    row: number;
    animation: Animation;
    length: number;
  }

  let runs: Run[] = [];
  let countedTo = 0;
  let frame = 0;
  let waiting: (() => void)[] = [];

  /** Adds the time since the last count in which at least one menu was moving. */
  function countMotion() {
    const now = Number(document.timeline.currentTime);
    const spans = runs
      .filter(({ animation }) => animation.startTime !== null)
      .map(({ animation, length }) => ({ from: Number(animation.startTime), to: Number(animation.startTime) + length }));
    if (spans.length) {
      const from = Math.max(countedTo, Math.min(...spans.map((span) => span.from)));
      const to = Math.min(now, Math.max(...spans.map((span) => span.to)));
      if (to > from) {
        moved += to - from;
        countedTo = to;
      }
    }
    runs = runs.filter(({ animation, length }) => animation.startTime === null || now < Number(animation.startTime) + length);
  }

  function watch() {
    countMotion();
    if (runs.length) {
      frame = requestAnimationFrame(watch);
      return;
    }
    frame = 0;
    settle();
  }

  function settle() {
    waiting.forEach((go) => go());
    waiting = [];
  }

  function animate(row: number, opening: boolean) {
    const el = menuEls[row];
    if (calm || prefersReducedMotion.current || !el) return;
    const away = { opacity: '0', transform: `translateY(${row < total / 2 ? -10 : 10}px) scale(0.86)` };
    const here = { opacity: '1', transform: 'none' };
    let from = opening ? away : here;
    const running = runs.find((run) => run.row === row);
    if (running) {
      const { opacity, transform } = getComputedStyle(el);
      from = { opacity, transform };
      countMotion();
      runs = runs.filter((run) => run !== running);
      running.animation.cancel();
    }
    const length = opening ? MOTION.open : MOTION.close;
    const animation = el.animate(
      [from, opening ? here : away].map((step) => ({ ...step, visibility: 'visible' })),
      { duration: length, easing: opening ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'cubic-bezier(0.4, 0, 1, 1)' },
    );
    runs.push({ row, animation, length });
    frame ||= requestAnimationFrame(watch);
  }

  /** Resolves when no menu is moving. */
  const atRest = () => (runs.length ? new Promise<void>((go) => waiting.push(go)) : Promise.resolve());

  // ---- Filing ----

  function sound(voice: Parameters<typeof playTactile>[1], amount: number) {
    if (stageEl) playTactile(stageEl, voice, amount);
  }

  const itemsOf = (row: number) => [...(menuEls[row]?.querySelectorAll<HTMLButtonElement>('.item') ?? [])];

  async function openMenu(row: number, focusAt: number | null) {
    // The last menu is still on its way out, and the message at the end is next.
    if (count === total) return;
    if (open !== null) closeMenu(false);
    startedAt ||= performance.now();
    open = row;
    animate(row, true);
    sound('panel-open', 0.35);
    if (focusAt === null) return;
    await tick();
    if (open === row) itemsOf(row).at(focusAt)?.focus({ preventScroll: true });
  }

  function closeMenu(refocus: boolean) {
    const row = open;
    if (row === null) return;
    open = null;
    lit = null;
    animate(row, false);
    if (refocus) triggerEls[row]?.focus({ preventScroll: true });
  }

  async function file(kind: number) {
    const row = open;
    if (row === null) return;
    filed[row] = kind;
    const text = `Filed ${RECEIPTS[row].name} under ${KINDS[kind].name}.`;
    note = { text };
    // Read out with how far along the list is. The tray reads its own result, so a list it plays stays quiet.
    if (!driven) said = `${text} ${count} of ${total} sorted.`;
    sound('select', 0.6);
    closeMenu(false);
    if (!driven) triggerEls[next === -1 ? row : next]?.focus({ preventScroll: true });
    if (count === total) await finish();
  }

  /** The end of the list comes round once, so its message is animated in both cards. */
  async function finish() {
    await atRest();
    if (count < total || done || !stageEl) return;
    const took = seconds(performance.now() - startedAt);
    const lead = `Sorted ${total} receipts in ${took}.`;
    if (moved > 0) note = { text: `${lead} The menus were moving for ${seconds(moved)} of it.`, tone: 'miss' };
    else if (prefersReducedMotion.current) note = { text: `${lead} Reduced motion is on, so no menu moved.` };
    else note = { text: `${lead} The menus never moved.`, tone: 'hit' };
    const held = stageEl.contains(document.activeElement);
    done = true;
    sound('like-on', 0.6);
    if (driven) return;
    said = note.text;
    await tick();
    if (held) againEl?.focus({ preventScroll: true });
  }

  function clear() {
    runs.forEach(({ animation }) => animation.cancel());
    runs = [];
    cancelAnimationFrame(frame);
    frame = 0;
    settle();
    filed = RECEIPTS.map(() => null);
    open = null;
    lit = null;
    done = false;
    note = { text: '' };
    said = '';
    moved = 0;
    startedAt = 0;
  }

  async function again() {
    clear();
    await tick();
    triggerEls[0]?.focus({ preventScroll: true });
  }

  // ---- Input ----

  function onTrigger(e: MouseEvent, row: number) {
    if (open === row) {
      closeMenu(false);
      sound('panel-close', 0.35);
      return;
    }
    // A click with no pointer behind it came from Enter or Space, so focus moves into the menu.
    void openMenu(row, e.detail === 0 ? 0 : null);
  }

  function onTriggerKeydown(e: KeyboardEvent, row: number) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const at = e.key === 'ArrowDown' ? 0 : -1;
    if (open === row) itemsOf(row).at(at)?.focus({ preventScroll: true });
    else void openMenu(row, at);
  }

  function onItemKeydown(e: KeyboardEvent, row: number, at: number) {
    const last = KINDS.length - 1;
    const to = { ArrowDown: at === last ? 0 : at + 1, ArrowUp: at === 0 ? last : at - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    itemsOf(row)[to]?.focus({ preventScroll: true });
  }

  function onKeydown(e: KeyboardEvent) {
    // Enter held down would file the whole list by itself.
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    if (open === null) return;
    if (e.key === 'Escape') {
      closeMenu(true);
      sound('panel-close', 0.35);
      return;
    }
    if (e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const kind = KINDS.findIndex(({ key }) => key === e.key.toLowerCase());
    if (kind === -1) return;
    e.preventDefault();
    void file(kind);
  }

  function onFocusOut(e: FocusEvent) {
    if (driven || open === null) return;
    const row = open;
    const to = e.relatedTarget;
    if (to instanceof Node && (menuEls[row]?.contains(to) || triggerEls[row]?.contains(to))) return;
    // A press on nothing focusable is left to the pointer's own handler.
    if (to) closeMenu(false);
  }

  function onDocumentPointerDown(e: PointerEvent) {
    if (driven || open === null || !(e.target instanceof Node)) return;
    if (menuEls[open]?.contains(e.target) || triggerEls.some((el) => el?.contains(e.target as Node))) return;
    closeMenu(false);
  }

  // ---- The tray's run ----

  const pause = (ms: number) => new Promise((go) => setTimeout(go, ms));

  /** Ends the tray's run in this card, and leaves the list as far as it got with its clock running. */
  function stop() {
    plays += 1;
    if (!driven) return;
    driven = false;
    lit = null;
  }

  export function reset() {
    stop();
    clear();
  }

  /** Files every receipt at one pace. Like someone reading, it waits for a menu to be still. Gives the result, or nothing if it was ended early. */
  export async function play(): Promise<string> {
    reset();
    const mine = plays;
    driven = true;
    await pause(PACE.start);
    for (const [row, receipt] of RECEIPTS.entries()) {
      if (mine !== plays) return '';
      void openMenu(row, null);
      await atRest();
      if (mine !== plays) return '';
      lit = receipt.fits;
      await pause(PACE.find);
      if (mine !== plays) return '';
      void file(receipt.fits);
      await atRest();
      if (row < total - 1) await pause(PACE.next);
    }
    await tick();
    if (mine !== plays) return '';
    driven = false;
    return note.text;
  }

  onDestroy(() => {
    plays += 1;
    // Also runs on the server, where there are no frames.
    if (frame) cancelAnimationFrame(frame);
  });
</script>

<svelte:document onpointerdown={onDocumentPointerDown} />

<div class="head">
  <h2 class="ui-label" id={`${uid}-title`}>Receipts</h2>
  <span class="count">{count} of {total} sorted</span>
</div>

<div
  class="stage ui-well"
  role="presentation"
  bind:this={stageEl}
  onkeydowncapture={stop}
  onpointerdowncapture={stop}
  onkeydown={onKeydown}
  onfocusout={onFocusOut}
>
  <ul class="list" class:is-done={done} aria-labelledby={`${uid}-title`} inert={done}>
    {#each RECEIPTS as receipt, i (receipt.id)}
      {@const kind = filed[i]}
      <li class="row">
        <span class="name">{receipt.name}</span>
        <span class="amount">{receipt.amount}</span>
        <button
          type="button"
          class="ui-btn trigger"
          class:ui-btn-primary={i === next && open !== i}
          class:is-filed={kind !== null}
          id={`${uid}-${receipt.id}`}
          aria-label={kind === null ? `Sort ${receipt.name}` : `${KINDS[kind].name}, category of ${receipt.name}`}
          aria-haspopup="menu"
          aria-expanded={open === i}
          aria-controls={`${uid}-${receipt.id}-menu`}
          bind:this={triggerEls[i]}
          onclick={(e) => onTrigger(e, i)}
          onkeydown={(e) => onTriggerKeydown(e, i)}
        >
          {#if kind === null}
            Sort
          {:else}
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d={KINDS[kind].icon} /></svg>
            {KINDS[kind].name}
          {/if}
        </button>

        <div
          class="menu"
          class:is-open={open === i}
          class:is-above={i >= total / 2}
          id={`${uid}-${receipt.id}-menu`}
          role="menu"
          tabindex="-1"
          aria-labelledby={`${uid}-${receipt.id}`}
          bind:this={menuEls[i]}
        >
          {#each KINDS as { name, key, icon }, k (key)}
            <button
              type="button"
              class="item"
              class:is-lit={open === i && lit === k}
              role="menuitemradio"
              aria-checked={kind === k}
              aria-keyshortcuts={key.toUpperCase()}
              tabindex="-1"
              onclick={() => file(k)}
              onkeydown={(e) => onItemKeydown(e, i, k)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d={icon} /></svg>
              {name}
              <kbd aria-hidden="true">{key.toUpperCase()}</kbd>
            </button>
          {/each}
        </div>
      </li>
    {/each}
  </ul>

  {#if done}
    <div class="done">
      <svg class="tick" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="22" />
        <path d="m15 24.5 6.5 6.5L33.5 18" pathLength="1" />
      </svg>
      <p class="done-title">All sorted</p>
      <button type="button" class="ui-btn" bind:this={againEl} onclick={again}>Sort again</button>
    </div>
  {/if}
</div>

<div class="ui-meter">
  <span class="ui-meter-label">Menus moving</span>
  <span class="ui-meter-track">
    <span class="ui-meter-fill" style:transform={`scaleX(${Math.min(1, moved / MOTION_TOTAL)})`}></span>
  </span>
  <span class="ui-meter-value">{seconds(moved)}</span>
</div>

<p
  class="ui-hint"
  class:is-hit={note.tone === 'hit'}
  class:is-miss={note.tone === 'miss'}
  aria-hidden={said ? 'true' : undefined}
>
  {#if note.text}
    <span>{note.text}</span>
  {:else}
    <span class="ui-hint-pointer">Sort all six receipts. On the keyboard, press Enter, then F, T or O.</span>
    <span class="ui-hint-touch">Sort all six receipts, one after the other.</span>
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: -6px;
  }

  .count {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-variant-numeric: tabular-nums;
  }

  .stage {
    position: relative;
    flex: none;
    touch-action: manipulation;
  }

  .list {
    margin: 0;
    padding: 0 4px 0 14px;
    list-style: none;
    transition: opacity 200ms ease;
  }

  .list.is-done {
    opacity: 0.35;
  }

  .row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 46px;
  }

  .row + .row {
    border-top: 1px solid var(--ui-line);
  }

  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .amount {
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-label);
  }

  /* The button looks 36 px tall and is pressed at 44 px. */
  .trigger {
    width: 94px;
    min-height: 36px;
    padding: 0 8px;
    font-size: var(--fs-small);
  }

  .trigger::before {
    content: '';
    position: absolute;
    inset: -4px 0;
  }

  /* The tint is mixed with white, since the well behind it is too dark for this text at 4.5:1. */
  .trigger.is-filed {
    background: color-mix(in srgb, var(--ui-accent-vivid) 12%, var(--ui-surface));
    box-shadow: none;
    color: var(--ui-accent-ink);
  }

  .trigger[aria-expanded='true'] {
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 2px var(--ui-accent);
    color: var(--ui-ink);
  }

  /* No transition here: a menu is open or it is not. The Without card adds its motion in script. */
  .menu {
    position: absolute;
    top: calc(100% - 1px);
    right: 0;
    z-index: 2;
    display: grid;
    width: 152px;
    padding: var(--s-1);
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    transform-origin: calc(100% - 46px) 0;
    visibility: hidden;
    pointer-events: none;
  }

  .menu.is-above {
    top: auto;
    bottom: calc(100% - 1px);
    transform-origin: calc(100% - 46px) 100%;
  }

  .menu.is-open {
    visibility: visible;
    pointer-events: auto;
  }

  .item {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 44px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--r-chip);
    background: transparent;
    color: var(--ui-ink);
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .item svg {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  kbd {
    min-width: 22px;
    margin-left: auto;
    padding: 1px 6px;
    border-radius: var(--r-chip);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-weight: 500;
    text-align: center;
  }

  @media (hover: hover) and (pointer: fine) {
    .item:hover {
      background: var(--ui-accent-soft);
      color: var(--ui-accent-ink);
    }
  }

  .item.is-lit,
  .item:focus-visible {
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
  }

  .item:focus-visible {
    outline-offset: -2px;
  }

  .item:active {
    background: var(--ui-accent-strong);
  }

  /* The message at the end comes round once a list, so it can afford to arrive. */
  .done {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 3;
    display: grid;
    justify-items: center;
    gap: 10px;
    width: 196px;
    margin: -91px 0 0 -98px;
    padding: 18px 16px 16px;
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    animation: cfa-arrive 460ms var(--ease-spring) backwards;
  }

  .tick {
    width: 52px;
    height: 52px;
    fill: none;
    animation: cfa-pop 620ms var(--ease-pop) 120ms backwards;
  }

  .tick circle {
    fill: var(--ui-accent);
  }

  .tick path {
    stroke: #ffffff;
    stroke-width: 4;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 1;
    animation: cfa-draw 320ms ease-out 380ms backwards;
  }

  .done-title {
    font-size: 1.125rem;
    font-weight: 700;
    letter-spacing: var(--tracking-tight);
  }

  @keyframes cfa-arrive {
    from {
      opacity: 0;
      transform: translateY(18px) scale(0.9);
    }
  }

  @keyframes cfa-pop {
    from {
      transform: scale(0.2);
    }
  }

  @keyframes cfa-draw {
    from {
      stroke-dashoffset: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .done,
    .tick,
    .tick path {
      animation: none;
    }

    .list {
      transition: none;
    }
  }
</style>
