<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { PARTS, WEEK, request, seconds, type PartId } from './today';

  interface Props {
    /** together: nothing shows until every answer is in. each: a part shows when its own answer is in. */
    mode: 'together' | 'each';
    /** How long the slow part's request takes, in ms. */
    slow: number;
    /** The slow part's request fails. */
    fails: boolean;
  }

  type State = 'loading' | 'ready' | 'failed';
  type Note = { text: string; tone?: 'hit' | 'miss' };

  /** A part shown this long after its answer came, in ms, was kept back. */
  const KEPT = 100;
  const TALLEST = Math.max(...WEEK);
  const HOURS = WEEK.reduce((sum, hours) => sum + hours, 0);

  const blank = (): Record<PartId, State> => ({ meeting: 'loading', weather: 'loading', messages: 'loading', week: 'loading' });

  let { mode, slow, fails }: Props = $props();

  const each = $derived(mode === 'each');

  let stageEl: HTMLDivElement | undefined = $state();
  let titleEl: HTMLHeadingElement | undefined = $state();
  let weekEl: HTMLElement | undefined = $state();

  /** What the requests have brought back, shown or not. */
  let answers = $state(blank());
  let shown = $state(blank());
  /** Awaited together, one failed request is the whole screen's. */
  let down = $state(false);
  let elapsed = $state(0);
  /** From the start of the load to Join being there, and how long Join's answer had been in by then. */
  let waited = $state<number | null>(null);
  let kept = $state(0);
  let joined = $state(false);
  let note = $state<Note>({ text: '' });
  let said = $state('');

  let startedAt = 0;
  let meetingIn = 0;
  let byHand = false;
  let clock: ReturnType<typeof setInterval> | undefined;
  let controller = new AbortController();

  const loaded = $derived(PARTS.filter((part) => answers[part.id] === 'ready').length);
  const since = () => performance.now() - startedAt;

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    said = '';
    await tick();
    said = text;
  }

  function ask(id: PartId, ms: number | undefined, signal: AbortSignal): Promise<void> {
    return request(ms ?? slow, ms === undefined && fails, signal).then(
      () => {
        answers[id] = 'ready';
        if (id === 'meeting') meetingIn = since();
      },
      (error: unknown) => {
        if (!signal.aborted) answers[id] = 'failed';
        throw error;
      },
    );
  }

  function show(id: PartId) {
    shown[id] = answers[id];
    if (id === 'meeting' && shown[id] === 'ready') {
      clearInterval(clock);
      waited = since();
      kept = waited - meetingIn;
    }
    if (PARTS.every((part) => shown[part.id] !== 'loading')) finish();
  }

  /** One message for the whole screen, however many parts it came in. */
  function finish() {
    const failed = PARTS.find((part) => shown[part.id] === 'failed');
    let result: Note;
    if (down) result = { text: `One part failed, so nothing showed. ${loaded} of ${PARTS.length} had loaded.`, tone: 'miss' };
    else if (failed) result = { text: `${failed.name} failed in its own place. The other ${PARTS.length - 1} stayed.`, tone: 'hit' };
    else if (kept > KEPT) result = { text: `Join showed after ${seconds(waited ?? 0)}. Its answer had been in since ${seconds(meetingIn)}.`, tone: 'miss' };
    else result = { text: `Join showed after ${seconds(waited ?? 0)}, as soon as its answer was in.`, tone: 'hit' };
    // Someone who has joined already has their result, and hears only that the rest is in.
    const late = joined && !down && !failed;
    if (!joined) note = result;
    void say(late ? 'The rest of Today loaded.' : result.text);
    if (byHand && stageEl) playTactile(stageEl, result.tone === 'miss' ? 'miss' : 'select', result.tone === 'miss' ? 0.7 : 0.9);
  }

  async function load(pressed: boolean) {
    controller.abort();
    controller = new AbortController();
    const { signal } = controller;
    clearInterval(clock);
    byHand = pressed;
    startedAt = performance.now();
    answers = blank();
    shown = blank();
    down = false;
    elapsed = 0;
    waited = null;
    joined = false;
    note = { text: '' };
    said = '';
    clock = setInterval(() => (elapsed = since()), 100);

    if (each) {
      for (const { id, ms } of PARTS) {
        void ask(id, ms, signal).then(
          () => show(id),
          () => {
            if (!signal.aborted) show(id);
          },
        );
      }
      return;
    }

    try {
      await Promise.all(PARTS.map(({ id, ms }) => ask(id, ms, signal)));
    } catch {
      if (signal.aborted) return;
      clearInterval(clock);
      down = true;
      finish();
      return;
    }
    for (const { id } of PARTS) show(id);
  }

  function reloadAll() {
    void load(true);
    titleEl?.focus({ preventScroll: true });
  }

  /** Only the part that failed is asked for again. */
  function reloadWeek() {
    const { signal } = controller;
    answers.week = 'loading';
    shown.week = 'loading';
    if (!joined) note = { text: '' };
    byHand = true;
    void ask('week', undefined, signal).then(
      () => show('week'),
      () => {
        if (!signal.aborted) show('week');
      },
    );
    weekEl?.focus({ preventScroll: true });
  }

  function join() {
    if (joined) return;
    joined = true;
    const at = seconds(since());
    const left = PARTS.filter((part) => shown[part.id] === 'loading').length;
    if (kept > KEPT) note = { text: `Joined after ${at}. The meeting had been in since ${seconds(meetingIn)}.`, tone: 'miss' };
    else if (left) note = { text: `Joined after ${at}, with ${left} ${left === 1 ? 'part' : 'parts'} still loading.`, tone: 'hit' };
    else note = { text: `Joined after ${at}. Join had been there since ${seconds(waited ?? 0)}.`, tone: 'hit' };
    void say(note.text);
  }

  onMount(() => {
    void load(false);
    return () => {
      controller.abort();
      clearInterval(clock);
    };
  });
</script>

<div class="today ui-well" bind:this={stageEl}>
  <div class="bar">
    <h2 class="title" tabindex="-1" bind:this={titleEl}>Today</h2>
    <button type="button" class="ui-btn ui-btn-sm reload" onclick={() => load(true)}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reload
    </button>
  </div>

  {#if down}
    <div class="down">
      <p>Today did not load.</p>
      <button type="button" class="ui-btn ui-btn-sm retry" onclick={reloadAll}>Try again</button>
    </div>
  {:else}
    <div class="parts">
      <section class="part part-meeting" aria-label="Next meeting" aria-busy={shown.meeting === 'loading'}>
        <div class="in in-bones" class:is-gone={shown.meeting !== 'loading'} aria-hidden="true">
          <div class="words">
            <p class="main"><i class="bone" style:width="58%"></i></p>
            <p class="sub"><i class="bone" style:width="82%"></i></p>
          </div>
          <span class="join-slot"><i class="bone-box"></i></span>
        </div>
        {#if shown.meeting === 'ready'}
          <div class="in is-in">
            <div class="words">
              <p class="main">Design review</p>
              <p class="sub">Starts at 10:00, in 5 min</p>
            </div>
            <span class="join-slot">
              <button type="button" class="ui-btn ui-btn-sm ui-btn-primary join" class:is-done={joined} aria-disabled={joined} onclick={join}>
                {#if joined}
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4l2.9 2.9 6.1-6.4" /></svg>
                {/if}
                {joined ? 'Joined' : 'Join'}
              </button>
            </span>
          </div>
        {:else}
          <span class="vh">Loading</span>
        {/if}
      </section>

      <section class="part part-weather" aria-label="Weather" aria-busy={shown.weather === 'loading'}>
        <div class="in in-bones" class:is-gone={shown.weather !== 'loading'} aria-hidden="true">
          <i class="icon bone-box"></i>
          <div class="words">
            <p class="main"><i class="bone" style:width="42%"></i></p>
            <p class="sub"><i class="bone" style:width="78%"></i></p>
          </div>
        </div>
        {#if shown.weather === 'ready'}
          <div class="in is-in">
            <span class="icon" aria-hidden="true">
              <svg viewBox="0 0 16 16"><path d="M4.7 9.9a2.5 2.5 0 0 1 .2-5 3.5 3.5 0 0 1 6.7.9 2.1 2.1 0 0 1-.3 4.1ZM5.6 12.1l-.7 1.6M8.3 12.1l-.7 1.6M11 12.1l-.7 1.6" /></svg>
            </span>
            <div class="words">
              <p class="main">18°</p>
              <p class="sub">Light rain</p>
            </div>
          </div>
        {:else}
          <span class="vh">Loading</span>
        {/if}
      </section>

      <section class="part part-messages" aria-label="Messages" aria-busy={shown.messages === 'loading'}>
        <div class="in in-bones" class:is-gone={shown.messages !== 'loading'} aria-hidden="true">
          <i class="icon bone-box"></i>
          <div class="words">
            <p class="main"><i class="bone" style:width="70%"></i></p>
            <p class="sub"><i class="bone" style:width="92%"></i></p>
          </div>
        </div>
        {#if shown.messages === 'ready'}
          <div class="in is-in">
            <span class="icon" aria-hidden="true">
              <svg viewBox="0 0 16 16"><path d="M2.5 4.25h11v7.5h-11ZM2.8 4.6 8 8.7l5.2-4.1" /></svg>
            </span>
            <div class="words">
              <p class="main">2 unread</p>
              <p class="sub">Mina, Tom</p>
            </div>
          </div>
        {:else}
          <span class="vh">Loading</span>
        {/if}
      </section>

      <section
        class="part part-week"
        class:is-failed={shown.week === 'failed'}
        aria-label="This week"
        aria-busy={shown.week === 'loading'}
        tabindex="-1"
        bind:this={weekEl}
      >
        <div class="in in-bones" class:is-gone={shown.week !== 'loading'} aria-hidden="true">
          <div class="words">
            <p class="main"><i class="bone" style:width="66%"></i></p>
            <p class="sub"><i class="bone" style:width="38%"></i></p>
          </div>
          <div class="chart is-bones">
            {#each WEEK}
              <i></i>
            {/each}
          </div>
        </div>
        {#if shown.week === 'ready'}
          <div class="in is-in">
            <div class="words">
              <p class="main">{HOURS} h in meetings</p>
              <p class="sub">This week</p>
            </div>
            <div class="chart" role="img" aria-label={`Hours from Monday to Friday: ${WEEK.join(', ')}`}>
              {#each WEEK as hours}
                <i style:height={`${(hours / TALLEST) * 100}%`}></i>
              {/each}
            </div>
          </div>
        {:else if shown.week === 'failed'}
          <div class="in is-in">
            <div class="words">
              <p class="main failed">This week did not load.</p>
            </div>
            <button type="button" class="ui-btn ui-btn-sm retry" onclick={reloadWeek}>Try again</button>
          </div>
        {:else}
          <span class="vh">Loading</span>
        {/if}
      </section>
    </div>
  {/if}
</div>

<p class="ui-stats">
  <span class="ui-stat">Loaded <span class="ui-count loaded">{loaded} of {PARTS.length}</span></span>
  <span class="ui-stat">
    Wait for Join
    <span class="ui-count wait" class:is-ok={waited !== null && kept <= KEPT} class:is-error={down || (waited !== null && kept > KEPT)}>
      {#if down}
        <span class="vh">Join never showed</span><span aria-hidden="true">–</span>
      {:else}
        {seconds(waited ?? elapsed)}
      {/if}
    </span>
  </span>
</p>

<p
  class="ui-hint"
  class:is-hit={note.tone === 'hit'}
  class:is-miss={note.tone === 'miss'}
  aria-hidden={said && said === note.text ? 'true' : undefined}
>
  {note.text || 'Press Reload, then Join as soon as it is there.'}
</p>
<p class="vh" role="status">{said}</p>

<style>
  /* Every part has its final size from the first frame, so nothing moves when one fills in. */
  .today {
    --row: 76px;
    --tall: 100px;
    flex: none;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-2);
    height: 52px;
    padding: 0 var(--well-pad) 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .title {
    margin: 0;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .parts {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: var(--row) var(--row) var(--tall);
  }

  .down {
    display: grid;
    align-content: center;
    justify-items: center;
    gap: var(--s-3);
    height: calc(var(--row) * 2 + var(--tall));
    color: var(--ui-error);
    font-size: var(--fs-small);
    font-weight: 500;
  }

  .part {
    display: grid;
    min-width: 0;
    padding: 0 14px;
  }

  .part-meeting,
  .part-week {
    grid-column: 1 / -1;
  }

  .part-meeting,
  .part-week.is-failed {
    padding-right: var(--well-pad);
  }

  .part-weather,
  .part-messages,
  .part-week {
    border-top: 1px solid var(--ui-line);
  }

  .part-messages {
    border-left: 1px solid var(--ui-line);
  }

  .in {
    grid-area: 1 / 1;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .in-bones {
    pointer-events: none;
  }

  .in-bones.is-gone {
    opacity: 0;
    transition: opacity var(--t-settle) ease;
  }

  .is-in {
    animation: ready-in var(--t-settle) ease both;
  }

  .words {
    flex: 1 1 auto;
    min-width: 0;
  }

  .main,
  .sub {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .main {
    font-weight: 600;
    line-height: 22px;
    letter-spacing: -0.014em;
  }

  .sub {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 20px;
  }

  .failed {
    color: var(--ui-error);
    font-size: var(--fs-small);
    font-weight: 500;
  }

  .icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
  }

  .icon svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .join-slot {
    flex: none;
    display: grid;
    width: 96px;
    height: 40px;
  }

  .join {
    padding: 0;
  }

  /* The tint lies on the surface, not on the well, which would leave its text under 4.5:1. */
  .join.is-done {
    background: color-mix(in srgb, var(--ui-accent-vivid) 12%, var(--ui-surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
    color: var(--ui-accent-ink);
    cursor: default;
  }

  .chart {
    flex: none;
    display: flex;
    align-items: flex-end;
    gap: 6px;
    height: 64px;
  }

  .chart i {
    width: 14px;
    border-radius: var(--r-pill);
    background: var(--ui-accent);
  }

  .chart.is-bones i {
    height: 55%;
  }

  /* Placeholders: each has the size and the place of what it stands in for. */
  .bone,
  .bone-box,
  .chart.is-bones i {
    background: var(--ui-line);
    animation: bone-pulse 1.5s ease-in-out infinite alternate;
  }

  .bone {
    display: inline-block;
    height: 9px;
    border-radius: var(--r-pill);
    vertical-align: middle;
  }

  .sub .bone {
    height: 8px;
  }

  .join-slot .bone-box {
    border-radius: var(--r-control);
  }

  @media (hover: hover) and (pointer: fine) {
    .join.is-done:hover {
      background: color-mix(in srgb, var(--ui-accent-vivid) 12%, var(--ui-surface));
    }
  }

  @keyframes ready-in {
    from {
      opacity: 0;
    }
  }

  @keyframes bone-pulse {
    from {
      opacity: 1;
    }
    to {
      opacity: 0.5;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .in-bones.is-gone {
      transition: none;
    }

    .is-in {
      animation: none;
    }
  }

  /* The clock runs up to four digits wide, and the stats must not wrap as it does. */
  .wait {
    min-width: 3.4em;
  }

  .loaded {
    min-width: 4.4em;
  }
</style>
