<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { SORTS, clock, sorted, type Room, type Sort } from './rooms';

  interface Props {
    /** `through`: the click that closes the menu also lands on what is under it. `kept`: it only closes the menu. */
    mode: 'through' | 'kept';
    showState?: boolean;
  }

  let { mode, showState = false }: Props = $props();

  const careful = $derived(mode === 'kept');
  const uid = $props.id();

  let stageEl: HTMLDivElement | undefined = $state();
  let menuEl: HTMLDivElement | undefined = $state();
  let sortEl: HTMLButtonElement | undefined = $state();

  let open = $state(true);
  let sort = $state<Sort>('people');
  let room = $state<Room | null>(null);
  let closes = $state(0);
  let slips = $state(0);
  let note = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });
  let said = $state('');
  let mark = $state<{ x: number; y: number; left: number; top: number } | null>(null);

  const rooms = $derived(sorted(sort));
  const aim = $derived(room?.id === 'hiring' ? 'Board update' : 'Hiring panel');

  const NAMES_W = 140;
  const LABEL_W = 116;

  let byPointer = false;
  /** A press that began in the menu and slid off it is a change of mind, not a click outside. */
  let fromMenu = false;
  /** What a click did on its way to closing the menu. */
  let alsoDid = '';

  async function tell(text: string, tone?: 'hit' | 'miss') {
    note = { text, tone };
    said = '';
    await tick();
    said = text;
  }

  const inMenu = (target: EventTarget | null) =>
    target instanceof Node && Boolean(menuEl?.contains(target) || sortEl?.contains(target));

  function close() {
    if (menuEl?.contains(document.activeElement)) sortEl?.focus({ preventScroll: true });
    open = false;
  }

  async function show() {
    open = true;
    mark = null;
    note = { text: '' };
    said = '';
    if (stageEl) playTactile(stageEl, 'panel-open', 0.4);
    await tick();
    menuEl?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
  }

  function toggle() {
    if (!open) {
      void show();
      return;
    }
    close();
    void tell('Closed the menu with its button.');
  }

  function choose(next: (typeof SORTS)[number]) {
    sort = next.id;
    close();
    if (stageEl) playTactile(stageEl, 'select', 0.5);
    void tell(next.said);
  }

  function join(next: Room) {
    const from = room;
    room = next;
    if (from?.id === next.id) {
      if (!open) void tell(`You are already in ${next.name}.`);
      return;
    }
    if (open) {
      alsoDid = from ? `left ${from.name} for ${next.name}` : `joined ${next.name}`;
      return;
    }
    if (stageEl) playTactile(stageEl, 'check-on', 0.5);
    void tell(`${from ? `Left ${from.name} for` : 'Joined'} ${next.name}. The menu was already closed.`);
  }

  function leave() {
    if (!room) return;
    const { id, name } = room;
    room = null;
    if (open) alsoDid = `left ${name}`;
    else void tell(`Left ${name}.`);
    // The Leave button goes with the room, so the focus moves to the room's own row once this click is done.
    void tick().then(() => stageEl?.querySelector<HTMLElement>(`[data-room="${id}"]`)?.focus({ preventScroll: true }));
  }

  /** Keeps a press outside the menu from moving the focus. */
  function onMouseDownCapture(e: MouseEvent) {
    if (careful && open && !inMenu(e.target)) e.preventDefault();
  }

  /** The capture phase comes before the room's own listener, so a click stopped here never reaches it. */
  function onClickCapture(e: MouseEvent) {
    // A click sent by a key or a screen reader has detail 0. It was aimed at that button.
    if (!careful || !open || inMenu(e.target) || fromMenu || e.detail === 0) return;
    e.preventDefault();
    e.stopPropagation();
    const box = stageEl?.getBoundingClientRect();
    if (box) {
      const x = e.clientX - box.left;
      // The label starts past the room names, and goes to the other side of the ring where it would run off the edge.
      const after = Math.max(x + 16, NAMES_W);
      const left = after + LABEL_W < box.width ? after : Math.max(4, x - 14 - LABEL_W);
      const y = e.clientY - box.top;
      mark = { x, y, left, top: Math.min(Math.max(y, 15), box.height - 15) };
    }
    const under = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-name]')?.dataset.name : undefined;
    closes += 1;
    close();
    if (stageEl) playTactile(stageEl, 'panel-close', 0.5);
    void tell(`Closed the menu and nothing else.${under ? ` ${under} was under the click.` : ''}`, 'hit');
  }

  function onClick(e: MouseEvent) {
    const did = alsoDid;
    alsoDid = '';
    if (!open || inMenu(e.target) || (fromMenu && e.detail > 0)) return;
    close();
    if (e.detail === 0) {
      void tell(`Closed the menu${did ? ` and ${did}` : ''}.`);
      return;
    }
    closes += 1;
    if (did) slips += 1;
    if (stageEl) playTactile(stageEl, did ? 'miss' : 'panel-close', 0.5);
    if (did) void tell(`Closed the menu and ${did} too.`, 'miss');
    else void tell('Closed the menu. The click had nothing new to press.');
  }

  function onPointerDownCapture(e: PointerEvent) {
    byPointer = true;
    fromMenu = inMenu(e.target);
    mark = null;
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !open) return;
    e.preventDefault();
    close();
    void tell('Closed the menu with Escape.');
  }

  /** Focus that moves on by keyboard closes the menu. A press outside moves it too, but the click is still to come. */
  function onFocus(to: EventTarget | null) {
    if (!open || byPointer || !to || inMenu(to)) return;
    open = false;
    void tell('Closed the menu when the focus moved on.');
  }

  function onSortKeydown(e: KeyboardEvent) {
    if (e.key !== 'ArrowDown') return;
    e.preventDefault();
    void show();
  }

  function onMenuKeydown(e: KeyboardEvent) {
    if (e.key === 'Tab') {
      // From the Sort button, the browser's own Tab then goes to the first room.
      close();
      void tell('Closed the menu when the focus moved on.');
      return;
    }
    const items = [...(menuEl?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
    const at = items.findIndex((item) => item === document.activeElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    items.at(to % items.length)?.focus();
  }
</script>

<svelte:window onpointerdowncapture={onPointerDownCapture} onkeydowncapture={() => (byPointer = false)} />

<div
  class="stage ui-well"
  class:is-holding={careful && open}
  role="presentation"
  bind:this={stageEl}
  onmousedowncapture={onMouseDownCapture}
  onclickcapture={onClickCapture}
  onclick={onClick}
  onkeydown={onKeydown}
  onfocusin={(e) => onFocus(e.target)}
  onfocusout={(e) => onFocus(e.relatedTarget)}
>
  <div class="head">
    <h2 class="heading">Rooms</h2>
    <button
      type="button"
      class="ui-btn ui-btn-sm sort"
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={open ? `${uid}-menu` : undefined}
      bind:this={sortEl}
      onclick={toggle}
      onkeydown={onSortKeydown}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.5h11M4.5 8h7M6.5 11.5h3" /></svg>
      Sort <span class="vh">rooms</span>
    </button>
  </div>

  {#if open}
    <div
      class="menu"
      id={`${uid}-menu`}
      role="menu"
      aria-label="Sort rooms"
      tabindex="-1"
      bind:this={menuEl}
      onkeydown={onMenuKeydown}
    >
      {#each SORTS as item (item.id)}
        <button
          type="button"
          class="item"
          role="menuitemradio"
          aria-checked={sort === item.id}
          tabindex="-1"
          onclick={() => choose(item)}
        >
          <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.3 5.7 10 11 4.4" /></svg>
          {item.label}
        </button>
      {/each}
    </div>
  {/if}

  <ul class="list" aria-label="Rooms">
    {#each rooms as item (item.id)}
      {@const here = room?.id === item.id}
      <li>
        <button type="button" class="room" class:is-in={here} data-room={item.id} data-name={item.name} onclick={() => join(item)}>
          <span class="text">
            <span class="name">{item.name}</span>
            <span class="meta">{item.people + (here ? 1 : 0)} people, since {clock(item.started)}</span>
          </span>
          <span class="act">{here ? 'You’re in' : 'Join'}</span>
        </button>
      </li>
    {/each}
  </ul>

  <div class="call" class:is-live={room}>
    {#if room}
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 2.2a2 2 0 0 1 2 2v3.4a2 2 0 0 1-4 0V4.2a2 2 0 0 1 2-2ZM3.8 7.4a4.2 4.2 0 0 0 8.4 0M8 11.6v2.2" />
      </svg>
      <span class="live">Mic on in {room.name}</span>
      <button type="button" class="ui-btn ui-btn-sm leave" data-name="Leave" onclick={leave}>Leave</button>
    {:else}
      <span class="live">You are in no room</span>
    {/if}
  </div>

  {#if careful && showState && mark}
    <span class="mark" aria-hidden="true" style:left={`${mark.x}px`} style:top={`${mark.y}px`}></span>
    <span class="mark-label" aria-hidden="true" style:width={`${LABEL_W}px`} style:left={`${mark.left}px`} style:top={`${mark.top}px`}>
      Closed the menu
    </span>
  {/if}
</div>

<p class="ui-stats">
  <span class="ui-stat">Clicks to close <span class="ui-count">{closes}</span></span>
  <span class="ui-stat">
    Went through
    <span class="ui-count" class:is-error={slips > 0} class:is-ok={careful && closes > 0}>{slips}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={note.tone === 'hit'} class:is-miss={note.tone === 'miss'} aria-hidden={said ? 'true' : undefined}>
  {#if note.text}
    <span>{note.text}</span>
  {:else}
    <span class="ui-hint-pointer">Close the menu with a click outside it, on {aim}.</span>
    <span class="ui-hint-touch">Close the menu with a tap outside it, on {aim}.</span>
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .stage {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    user-select: none;
    -webkit-user-select: none;
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 52px;
    padding: 0 6px 0 14px;
  }

  .heading {
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .sort,
  .leave {
    touch-action: manipulation;
  }

  .sort[aria-expanded='true'] {
    background: color-mix(in srgb, var(--ui-accent-vivid) 12%, var(--ui-surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
    color: var(--ui-accent-ink);
  }

  .menu {
    position: absolute;
    z-index: 2;
    top: 50px;
    right: 6px;
    display: grid;
    width: 152px;
    padding: var(--s-1);
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
  }

  .item {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    width: 100%;
    height: 48px;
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
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .item svg {
    flex: none;
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0;
  }

  .item[aria-checked='true'] {
    color: var(--ui-accent-ink);
  }

  .item[aria-checked='true'] svg {
    opacity: 1;
  }

  .item:focus-visible {
    outline-offset: -2px;
  }

  .list {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
  }

  li {
    flex: 1 1 52px;
    display: flex;
    min-height: 52px;
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .room {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    width: 100%;
    padding: 0 14px;
    border: 0;
    background: transparent;
    color: var(--ui-ink);
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .room:focus-visible {
    border-radius: var(--r-chip);
    outline-offset: -2px;
  }

  .room.is-in {
    background: var(--ui-accent-soft);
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
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
  }

  .act {
    flex: none;
    color: var(--ui-accent-ink);
    font-size: var(--fs-small);
    font-weight: 600;
  }

  .call {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    height: 52px;
    padding: 0 6px 0 14px;
    border-top: 1px solid var(--ui-line);
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .call.is-live {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .call > svg {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 1.65;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .live {
    flex: 1;
    min-width: 0;
  }

  .mark {
    position: absolute;
    z-index: 3;
    width: 18px;
    height: 18px;
    margin: -9px 0 0 -9px;
    border: 2px dashed var(--ui-accent-vivid);
    border-radius: 50%;
    pointer-events: none;
  }

  .mark-label {
    position: absolute;
    z-index: 3;
    padding: 2px 7px;
    border-radius: var(--r-pill);
    background: var(--ui-accent-ink);
    color: #fff;
    font-size: var(--fs-micro);
    font-weight: 600;
    white-space: nowrap;
    pointer-events: none;
    text-align: center;
    transform: translateY(-50%);
  }

  /* While the menu is open a click outside it presses nothing, so nothing there answers as if it would. */
  .is-holding .room,
  .is-holding .leave {
    cursor: default;
  }

  .is-holding .leave:is(:hover, :active) {
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    transform: none;
  }

  @media (hover: hover) and (pointer: fine) {
    .item:hover {
      background: var(--ui-accent-soft);
    }

    .stage:not(.is-holding) .room:hover {
      background: var(--ui-accent-soft);
    }
  }
</style>
