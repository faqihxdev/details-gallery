<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { HOLD, ROUNDS, TEAMS, distanceTo, ordinal, pathThrough, times, traced, type Point } from './league';

  interface Props {
    /** Fades the other lines while one is pointed at, and keeps the pointer on that one through a crossing. */
    quiet?: boolean;
  }

  let { quiet = false }: Props = $props();

  const AXIS = 22;
  const NAMES = 76;
  const TOP = 16;
  const FOOT = 26;
  /** How far a press may move, in px, and still be a tap. */
  const TAP = 8;
  const LAST = ROUNDS - 1;

  let chartEl: HTMLDivElement | undefined = $state();
  let width = $state(0);
  let height = $state(0);

  /** What the pointer is on, what the keyboard is on, and what a tap is holding. */
  let pointed = $state<number | null>(null);
  let focused = $state<number | null>(null);
  let held = $state<number | null>(null);
  /** The round the pointer is nearest, while it is over the lines. */
  let round = $state<number | null>(null);
  let outcome = $state<{ text: string; tone: 'hit' | 'miss' } | null>(null);
  let said = $state('');
  let sayTimer = 0;

  /** One go at following a line: whose it is, where it set off, and which other lines took the highlight on the way. */
  let trip: { team: number; from: number | null; strays: number[]; over: boolean } | null = null;
  let downAt: Point | null = null;
  let dragged = false;

  const active = $derived(pointed ?? focused ?? held);

  const step = $derived((width - AXIS - NAMES) / LAST);
  const row = $derived(Math.max(0, Math.min(52, (height - TOP - FOOT) / 5)));
  const top = $derived(TOP + (height - TOP - FOOT - row * 5) / 2);
  const xOf = (r: number) => AXIS + r * step;
  const yOf = (place: number) => top + (place - 1) * row;

  const lines = $derived(
    TEAMS.map((team) => {
      const points = team.places.map((place, r) => ({ x: xOf(r), y: yOf(place) }));
      return { points, d: pathThrough(points), trace: traced(points) };
    }),
  );

  const mark = $derived(active === null ? null : lines[active].points[round ?? LAST]);
  const reading = $derived.by(() => {
    if (active === null) return null;
    const at = round ?? LAST;
    return { name: TEAMS[active].name, round: at + 1, place: ordinal(TEAMS[active].places[at]) };
  });

  const local = (event: PointerEvent | MouseEvent): Point => {
    const box = chartEl!.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const overLines = ({ x, y }: Point) =>
    x >= AXIS - 14 && x <= xOf(LAST) + 8 && y >= yOf(1) - row / 2 && y <= yOf(6) + row / 2;

  const nameAt = (event: Event) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>('.qr-name') : null;
    return button ? Number(button.dataset.team) : null;
  };

  function nearest(at: Point): number {
    let best = 0;
    let least = Infinity;
    lines.forEach(({ trace }, i) => {
      const far = distanceTo(trace, at);
      if (far < least) [best, least] = [i, far];
    });
    return best;
  }

  /** The line the pointer is on. With the detail, it stays on a line until it is plainly nearer another. */
  function lineAt(at: Point): number {
    const near = nearest(at);
    if (!quiet || active === null || active === near) return near;
    return distanceTo(lines[active].trace, at) <= distanceTo(lines[near].trace, at) + HOLD ? active : near;
  }

  /** Emptied first, so the same words said twice are read out twice. */
  function say(text: string) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  /** A go starts at a name, or at a line that a tap holds. */
  function setOff(team: number) {
    trip = { team, from: null, strays: [], over: false };
  }

  /** `reached` is the round whose column the pointer is in, if it is in one. */
  function follow(team: number, near: number, reached: number | null) {
    if (!trip || trip.over) return;
    trip.from ??= near;
    if (team !== trip.team && team !== pointed) trip.strays.push(team);
    const end = trip.from >= ROUNDS / 2 ? 0 : LAST;
    if (reached !== end || Math.abs(end - trip.from) < 5) return;
    trip.over = true;
    const { name, places } = TEAMS[trip.team];
    const others = [...new Set(trip.strays)];
    outcome = others.length
      ? {
          tone: 'miss',
          text: `Lost ${name} ${times(trip.strays.length)}: the highlight jumped to ${others.length === 1 ? TEAMS[others[0]].name : `${others.length} other teams`} on the way.`,
        }
      : {
          tone: 'hit',
          text: end === 0 ? `Followed ${name} back to round 1, where they were ${ordinal(places[0])}.` : `Followed ${name} to round ${ROUNDS}, where they finished ${ordinal(places[LAST])}.`,
        };
    say(outcome.text);
    if (chartEl && outcome.tone !== 'hit') playTactile(chartEl, 'dud', { level: -1.9 });
  }

  function onMove(event: PointerEvent) {
    if (!width) return;
    const at = local(event);
    if (downAt && Math.hypot(at.x - downAt.x, at.y - downAt.y) > TAP) dragged = true;
    const name = nameAt(event);
    if (name !== null) {
      if (name !== pointed || round !== null) setOff(name);
      pointed = name;
      round = null;
    } else if (overLines(at)) {
      const team = lineAt(at);
      const near = Math.max(0, Math.min(LAST, Math.round((at.x - AXIS) / step)));
      follow(team, near, Math.abs(at.x - xOf(near)) < step * 0.3 ? near : null);
      pointed = team;
      round = near;
    } else if (!quiet) {
      pointed = null;
      round = null;
    }
  }

  function onDown(event: PointerEvent) {
    // A finger's events stay with what it first touched, which is a name as often as a line, unless they are let go.
    const first = event.target;
    if (first instanceof Element && first.hasPointerCapture(event.pointerId)) first.releasePointerCapture(event.pointerId);
    downAt = local(event);
    dragged = false;
    onMove(event);
  }

  function onLeave() {
    pointed = null;
    round = null;
    downAt = null;
    if (held === null) trip = null;
    else setOff(held);
  }

  function hold(team: number | null) {
    held = team === held ? null : team;
    if (chartEl) {
      playTactile(chartEl, 'latch', held === null ? { size: 1.07, level: -1.5 } : { size: 0.95 });
    }
  }

  /** A tap holds a line until the next tap. A drag along a line is not a tap. */
  function onClick(event: MouseEvent) {
    const wasDrag = dragged;
    downAt = null;
    dragged = false;
    const name = nameAt(event);
    if (name !== null) {
      hold(name);
      if (held !== null) setOff(held);
      return;
    }
    if (wasDrag) return;
    const at = local(event);
    if (overLines(at)) {
      hold(lineAt(at));
      if (held !== null) setOff(held);
    } else if (held !== null) hold(null);
  }

  function onFocus(event: FocusEvent, team: number) {
    if (!(event.currentTarget as HTMLElement).matches(':focus-visible')) return;
    focused = team;
  }

  onMount(() => () => clearTimeout(sayTimer));
</script>

<div class="qr-head">
  <p class="qr-title">League table, round by round</p>
  <p class="qr-reading" aria-hidden="true">
    {#if reading}
      <strong>{reading.name}</strong> after round {reading.round}: <span class="qr-value">{reading.place}</span>
    {:else}
      Six teams, {ROUNDS} rounds
    {/if}
  </p>
</div>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (the names are buttons, and they do all the lines do) -->
<div
  class="qr-chart"
  class:is-quiet={quiet && active !== null}
  class:is-held={held !== null}
  bind:this={chartEl}
  bind:clientWidth={width}
  bind:clientHeight={height}
  onpointermove={onMove}
  onpointerdown={onDown}
  onpointerleave={onLeave}
  onpointercancel={onLeave}
  onclick={onClick}
>
  {#if width && row}
    <svg class="qr-svg" {width} {height} role="img" aria-label={`Line chart: the place of six teams in the table after each of ${ROUNDS} rounds. Each team’s name is a button after the chart.`}>
      <g class="qr-grid" aria-hidden="true">
        {#each { length: ROUNDS }, r}
          <path d={`M${xOf(r)} ${yOf(1) - 10}V${yOf(6) + 10}`} />
          <text x={xOf(r)} y={height - 6} text-anchor="middle">{r + 1}</text>
        {/each}
        {#each { length: 6 }, p}
          <text x={AXIS - 14} y={yOf(p + 1) + 4} text-anchor="end">{p + 1}</text>
        {/each}
      </g>
      {#each lines as line, i (TEAMS[i].name)}
        <g class="qr-line" class:is-on={i === active} data-team={TEAMS[i].name} style:--c={TEAMS[i].colour} aria-hidden="true">
          <path d={line.d} />
          {#each line.points as point}
            <circle cx={point.x} cy={point.y} r="3" />
          {/each}
        </g>
      {/each}
      {#if active !== null}
        <g class="qr-top" style:--c={TEAMS[active].colour} aria-hidden="true">
          {#if quiet}
            <path class="qr-halo" d={lines[active].d} />
            <path d={lines[active].d} />
            {#each lines[active].points as point}
              <circle cx={point.x} cy={point.y} r="3.75" />
            {/each}
          {/if}
          {#if mark}
            <circle class="qr-mark" cx={mark.x} cy={mark.y} r="6" />
          {/if}
        </g>
      {/if}
    </svg>
    {#each TEAMS as team, i (team.name)}
      <button
        type="button"
        class="qr-name"
        class:is-on={i === active}
        data-team={i}
        aria-pressed={held === i}
        style:--c={team.colour}
        style:left={`${xOf(LAST) + 9}px`}
        style:top={`${yOf(team.places[LAST]) - Math.min(row, 44) / 2}px`}
        style:height={`${Math.min(row, 44)}px`}
        onfocus={(event) => onFocus(event, i)}
        onblur={() => (focused = null)}
      >
        <span>{team.name}</span>
        <span class="vh">, {ordinal(team.places[0])} after round 1, {ordinal(team.places[LAST])} after round {ROUNDS}</span>
      </button>
    {/each}
  {/if}
</div>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    {outcome.text}
  {:else}
    <span class="ui-hint-pointer">Point at a team’s name, then follow its line back to round 1.</span>
    <span class="ui-hint-touch">Tap a team’s name, then drag along its line back to round 1.</span>
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .qr-head {
    display: grid;
    gap: 2px;
  }

  .qr-title {
    color: var(--ui-ink);
    font-weight: 700;
    line-height: 1.3;
  }

  .qr-reading {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.4;
  }

  .qr-reading strong {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .qr-value {
    color: var(--ui-ink);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .qr-chart {
    position: relative;
    flex: 1 1 auto;
    min-height: 268px;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  /* A held line can be followed by a finger at any slope. Until then an up or down drag scrolls the page. */
  .qr-chart.is-held {
    touch-action: none;
  }

  .qr-svg {
    position: absolute;
    inset: 0;
    display: block;
    overflow: visible;
  }

  .qr-grid path {
    stroke: var(--ui-line);
    stroke-width: 1;
  }

  .qr-grid text {
    fill: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: 11px;
  }

  .qr-line,
  .qr-top {
    fill: var(--c);
    stroke: var(--c);
  }

  .qr-line {
    transition: opacity var(--t-quick) ease;
  }

  .qr-line path,
  .qr-top path {
    fill: none;
    stroke-width: 2.25;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .qr-line circle,
  .qr-top circle {
    stroke: var(--ui-surface);
    stroke-width: 1.5;
  }

  /* All a plain chart does for the line under the pointer. */
  .qr-line.is-on path {
    stroke-width: 3.25;
  }

  .is-quiet .qr-line:not(.is-on) {
    opacity: 0.2;
  }

  .qr-top path {
    stroke-width: 3.75;
  }

  .qr-top .qr-halo {
    stroke: var(--ui-surface);
    stroke-width: 8;
  }

  .qr-top .qr-mark {
    stroke-width: 2.5;
  }

  .qr-name {
    position: absolute;
    display: flex;
    align-items: center;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ui-ink);
    font-size: var(--fs-small);
    font-weight: 500;
    letter-spacing: -0.01em;
    white-space: nowrap;
    cursor: pointer;
    transition: color var(--t-quick) ease;
  }

  .qr-name > span:first-child {
    padding: 3px 7px;
    border-radius: var(--r-chip);
    transition: background-color var(--t-quick) ease;
  }

  .is-quiet .qr-name:not(.is-on) {
    color: var(--ui-muted);
  }

  .qr-name.is-on {
    font-weight: 700;
  }

  .qr-name.is-on > span:first-child {
    background: color-mix(in srgb, var(--c) 14%, var(--ui-surface));
    color: color-mix(in oklab, var(--c) 50%, #000000);
  }

  /* The ring marks the line a tap holds, and the tint stays with the line that stands out. */
  .qr-name[aria-pressed='true'] > span:first-child {
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 70%, transparent);
  }

  .qr-name.is-on[aria-pressed='true'] > span:first-child {
    background: color-mix(in srgb, var(--c) 22%, var(--ui-surface));
  }

  .qr-name:focus-visible {
    outline: none;
  }

  .qr-name:focus-visible > span:first-child {
    outline: 2px solid var(--ui-focus);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .qr-line,
    .qr-name,
    .qr-name > span:first-child {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .qr-name[aria-pressed='true'] > span:first-child {
      border: 1.5px solid Highlight;
    }
  }
</style>
