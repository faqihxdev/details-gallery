<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import {
    BOOKED,
    CALL,
    DAY_END,
    DAY_START,
    HALF_HOURS,
    HOURS,
    LAST_START,
    PX_PER_MIN,
    STEP,
    clashAt,
    clock,
    inDay,
    nextLine,
    snapped,
    toMinutes,
    toPx,
  } from './day';

  interface Props {
    /** Whether the call goes to the nearest sensible place, or stays where the hand has it. */
    snaps: boolean;
    showPull?: boolean;
  }

  let { snaps, showPull = false }: Props = $props();

  const uid = $props.id();

  const LAST_PX = toPx(LAST_START);

  /** The top of the call, in px from the top of the morning. */
  let at = $state(toPx(CALL.start));
  /** Where the hand has the call, which is not where it stands when it snaps. Kept after it lets go, until the next move. */
  let handAt = $state<number | null>(null);
  let dragging = $state(false);
  /** A key held during the drag that places the call by the minute. */
  let byMinute = $state(false);
  /** How far from the nearest sensible place the hand let go, in px. It is 0 only when the minute it let go on is that place, so 0 px and "exactly" always agree. */
  let off = $state<number | null>(null);
  let moved = $state(false);
  let statusText = $state('');
  let statusState = $state<'hit' | 'miss' | null>(null);
  let spoken = $state('');

  let held: { id: number; y: number; from: number } | null = null;

  const start = $derived(Math.round(toMinutes(at)));
  const clash = $derived(clashAt(start));
  const span = (from: number) => `${clock(from)}–${clock(from + CALL.length)}`;

  const over = (found: NonNullable<typeof clash>) =>
    found.part === 'middle'
      ? `over ${found.minutes} min of ${found.event.name}`
      : found.part === 'all'
        ? `over all ${found.minutes} min of ${found.event.name}`
        : `over the ${found.part} ${found.minutes} min of ${found.event.name}`;

  function say(text: string, state: 'hit' | 'miss' | null) {
    statusText = text;
    statusState = state;
  }

  /** Emptied first, so the same words are spoken again when the same thing happens twice. */
  async function announce(text: string) {
    spoken = '';
    await tick();
    spoken = text;
  }

  function place(hand: number, el: Element) {
    handAt = hand;
    if (!snaps) {
      at = hand;
      return;
    }
    const next = byMinute ? toPx(Math.round(toMinutes(hand))) : toPx(snapped(toMinutes(hand)));
    if (next === at) return;
    at = next;
    if (!byMinute) playTactile(el, 'detent', 0.7);
  }

  function drop(el: Element, from: number) {
    const hand = handAt ?? at;
    dragging = false;
    held = null;
    if (hand === from) {
      // A press that went nowhere is not a move, and what the last one did still stands.
      handAt = null;
      byMinute = false;
      return;
    }
    const meant = snapped(toMinutes(hand));
    off = Math.round(toMinutes(hand)) === meant ? 0 : Math.max(1, Math.round(Math.abs(hand - toPx(meant))));
    moved = true;

    if (!snaps) {
      handAt = null;
      if (clash) say(`Call landed at ${clock(start)}, ${over(clash)}.`, 'miss');
      else if (start % STEP) say(`Call landed at ${clock(start)}, where the hand let go.`, 'miss');
      else say(`Call landed on ${clock(start)} exactly.`, 'hit');
      playTactile(el, clash || start % STEP ? 'miss' : 'drop');
    } else if (byMinute) {
      handAt = null;
      say(`Placed Call at ${clock(start)} by the minute${clash ? `, ${over(clash)}` : ''}.`, clash ? 'miss' : null);
      playTactile(el, 'drop');
    } else {
      if (!off) handAt = null;
      const how = off ? `, from ${off} px away` : '';
      if (clash) say(`Call went to ${clock(start)}${how}, ${over(clash)}.`, 'miss');
      else say(`Call went to ${clock(start)}${how}.`, 'hit');
      playTactile(el, 'drop');
    }
    byMinute = false;
    void announce(`${statusText} ${span(start)}.`);
  }

  function cancel() {
    if (!held) return;
    at = held.from;
    held = null;
    handAt = null;
    dragging = false;
    byMinute = false;
    say('Put Call back.', null);
    void announce(`Put Call back. ${span(start)}.`);
  }

  function onDown(event: PointerEvent) {
    if (event.button !== 0 || held) return;
    const el = event.currentTarget as HTMLElement;
    el.setPointerCapture(event.pointerId);
    held = { id: event.pointerId, y: event.clientY, from: at };
    handAt = at;
    dragging = true;
    byMinute = snaps && event.shiftKey;
    playTactile(el, 'lift');
  }

  function onMove(event: PointerEvent) {
    if (held?.id !== event.pointerId) return;
    byMinute = snaps && event.shiftKey;
    place(Math.min(LAST_PX, Math.max(0, held.from + event.clientY - held.y)), event.currentTarget as Element);
  }

  function onUp(event: PointerEvent) {
    if (held?.id === event.pointerId) drop(event.currentTarget as Element, held.from);
  }

  function onKey(event: KeyboardEvent) {
    if ((event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || event.ctrlKey || event.metaKey || held) return;
    event.preventDefault();
    const way = event.key === 'ArrowUp' ? -1 : 1;
    const next = event.shiftKey ? inDay(start + way) : snaps ? nextLine(start, way) : inDay(start + way * STEP);
    if (next === start) return;
    at = toPx(next);
    handAt = null;
    off = null;
    moved = true;
    spoken = '';
    const found = clashAt(next);
    say(`Moved Call to ${clock(next)}${found ? `, ${over(found)}` : ''}.`, found ? 'miss' : null);
    playTactile(event.currentTarget as Element, 'detent', 0.7);
  }

  /** The key is heard while the hand holds still too, and Escape puts the call back. */
  function onWindowKey(event: KeyboardEvent) {
    if (!held) return;
    if (event.key === 'Escape' && event.type === 'keydown') {
      event.preventDefault();
      cancel();
    } else if (event.key === 'Shift' && snaps) {
      byMinute = event.type === 'keydown';
      const el = document.getElementById(`sl-call-${uid}`);
      if (el && handAt !== null) place(handAt, el);
    }
  }
</script>

<svelte:window onkeydown={onWindowKey} onkeyup={onWindowKey} />

<div class="day ui-well" class:is-dragging={dragging} role="group" aria-label="Tuesday morning">
  <div class="hours" aria-hidden="true">
    {#each HOURS as hour}
      <span style:top={`${toPx(hour)}px`}>{clock(hour)}</span>
    {/each}
  </div>

  <div class="lane" style:height={`${toPx(DAY_END)}px`}>
    {#each HOURS as hour}
      <i class="line" style:top={`${toPx(hour)}px`}></i>
    {/each}
    {#each HALF_HOURS as half}
      <i class="line is-half" style:top={`${toPx(half)}px`}></i>
    {/each}

    {#each BOOKED as event}
      <p class="event" style:top={`${toPx(event.start)}px`} style:height={`${(event.end - event.start) * PX_PER_MIN - 1}px`}>
        <span class="name">{event.name}</span>
        <span class="time">{clock(event.start)}–{clock(event.end)}</span>
      </p>
    {/each}

    {#if snaps && showPull && dragging && !byMinute}
      <i class="held-line" style:translate={`0 ${at}px`}></i>
    {/if}

    <div
      id={`sl-call-${uid}`}
      class="event is-mine"
      class:is-loose={!snaps}
      class:is-lifted={dragging}
      role="slider"
      tabindex="0"
      aria-label={CALL.name}
      aria-orientation="vertical"
      aria-valuemin={DAY_START}
      aria-valuemax={LAST_START}
      aria-valuenow={start}
      aria-valuetext={`${clock(start)} to ${clock(start + CALL.length)}${clash ? `, ${over(clash)}` : ''}`}
      aria-describedby={`sl-keys-${uid}`}
      style:translate={`0 ${at}px`}
      style:height={`${CALL.length * PX_PER_MIN - 1}px`}
      onpointerdown={onDown}
      onpointermove={onMove}
      onpointerup={onUp}
      onpointercancel={cancel}
      onlostpointercapture={cancel}
      onkeydown={onKey}
    >
      {#if clash && moved && !dragging}
        <i class="clash" style:top={`${Math.max(0, clash.event.start - start) * PX_PER_MIN}px`} style:height={`${clash.minutes * PX_PER_MIN}px`}></i>
      {/if}
      <span class="name">{CALL.name}</span>
      <span class="time">{span(start)}</span>
    </div>

    {#if snaps && showPull && !byMinute && handAt !== null && handAt !== at}
      <i class="hand-at" style:translate={`0 ${handAt}px`} style:height={`${CALL.length * PX_PER_MIN - 1}px`}></i>
    {/if}
  </div>
</div>

<p class="vh" id={`sl-keys-${uid}`}>
  {snaps
    ? 'Up and Down Arrow move it to the next quarter hour. With Shift they move it by one minute.'
    : 'Up and Down Arrow move it by 15 minutes. With Shift they move it by one minute.'}
</p>

<p class="ui-stats">
  <span class="ui-stat">Hand off by <span class="ui-count">{off === null ? '–' : `${off} px`}</span></span>
  <span class="ui-stat"
    >Overlap <span class="ui-count" class:is-ok={moved && !clash} class:is-error={moved && clash}>{clash?.minutes ?? 0} min</span></span
  >
</p>

<p class={['ui-hint', statusState && `is-${statusState}`]} aria-hidden={statusText ? 'true' : undefined}>
  {#if statusText}
    {statusText}
  {:else if snaps}
    <span class="ui-hint-pointer">Drag Call up to 10:00, between the other two. Hold Shift to place it by the minute.</span>
    <span class="ui-hint-touch">Drag Call up to 10:00, between the other two.</span>
  {:else}
    Drag Call up to 10:00, between the other two.
  {/if}
</p>
<p class="vh" aria-live="polite">{spoken}</p>

<style>
  .day {
    position: relative;
    flex: none;
    padding: 10px 10px 10px 52px;
    user-select: none;
    -webkit-user-select: none;
  }

  .hours {
    position: absolute;
    inset: 10px auto 10px 0;
    width: 46px;
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    font-variant-numeric: tabular-nums;
    line-height: 1;
    text-align: right;
  }

  .hours span {
    position: absolute;
    right: 0;
    margin-top: -0.5em;
  }

  .lane {
    position: relative;
  }

  .line {
    position: absolute;
    inset: 0 0 auto;
    height: 1px;
    margin-top: -1px;
    background: var(--ui-line);
  }

  .line.is-half {
    background: color-mix(in srgb, var(--ui-line) 55%, transparent);
  }

  .event {
    position: absolute;
    inset: 0 0 auto;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-2);
    padding: 7px 10px 0;
    overflow: hidden;
    border-radius: var(--r-chip);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    font-size: var(--fs-small);
    line-height: 1.3;
  }

  .name {
    min-width: 0;
    overflow: hidden;
    font-weight: 600;
    letter-spacing: -0.012em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .time {
    flex: none;
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    font-variant-numeric: tabular-nums;
  }

  /* The line round it is the calendar's own colour, so where it lies over another event its edge still shows. */
  .is-mine {
    z-index: 2;
    background: var(--ui-accent);
    box-shadow: 0 0 0 1.5px var(--ui-sunken);
    color: #ffffff;
    cursor: grab;
    touch-action: none;
    -webkit-tap-highlight-color: transparent;
    transition:
      translate 110ms var(--ease-settle),
      box-shadow var(--t-quick) ease;
  }

  .is-mine .time {
    color: inherit;
  }

  .is-mine.is-lifted {
    box-shadow:
      0 0 0 1.5px var(--ui-sunken),
      var(--ui-float);
    cursor: grabbing;
  }

  /* It is under the hand, pixel for pixel. */
  .is-loose.is-lifted {
    transition: box-shadow var(--t-quick) ease;
  }

  .is-mine:focus-visible {
    outline-offset: 3px;
  }

  .held-line {
    position: absolute;
    z-index: 1;
    inset: 0 -4px auto -8px;
    height: 2px;
    margin-top: -1px;
    border-radius: var(--r-pill);
    background: var(--ui-accent);
    transition: translate 110ms var(--ease-settle);
  }

  /* The minutes the call shares with another event, once it has been let go. Under its words, and cut to its corners. */
  .clash {
    position: absolute;
    z-index: -1;
    inset: 0 0 auto;
    background: var(--ui-error);
    pointer-events: none;
  }

  /* Where the hand has the call, while the call itself keeps to the line. */
  .hand-at {
    position: absolute;
    z-index: 3;
    inset: 0 0 auto;
    border: 1.5px dashed var(--ui-accent-ink);
    border-radius: var(--r-chip);
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .is-mine,
    .held-line {
      transition-property: box-shadow;
    }
  }
</style>
