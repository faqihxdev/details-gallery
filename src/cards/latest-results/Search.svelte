<script lang="ts">
  import { onDestroy } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import {
    CITIES,
    DEBOUNCE_MS,
    LANE_MIN_MS,
    LANE_ROWS,
    ROWS,
    count,
    normalise,
    ordinal,
    send,
    type City,
  } from './cities';

  interface Props {
    mode: 'arrival' | 'latest';
    showState?: boolean;
    /** Called when the visitor steps into the box while the tray is typing into it. */
    ontakeover?: () => void;
  }

  type Verdict = 'waiting' | 'shown' | 'ignored' | 'replaced';

  interface Sent {
    seq: number;
    query: string;
    sentAt: number;
    latency: number;
    arrival: number;
    verdict: Verdict;
  }

  interface Shown {
    seq: number;
    query: string;
    cities: City[];
  }

  const VERDICT: Record<Verdict, string> = {
    waiting: 'Waiting',
    shown: 'Shown',
    ignored: 'Ignored',
    replaced: 'Replaced newer',
  };

  let { mode, showState = false, ontakeover }: Props = $props();

  let listEl: HTMLUListElement | undefined = $state();
  let value = $state('');
  let shown = $state<Shown | null>(null);
  let newest = $state<Shown | null>(null);
  let requests = $state<Sent[]>([]);
  let runStart = $state(0);
  let latestSeq = $state(0);
  let searches = $state(0);
  let wrong = $state(0);
  let ignored = $state(0);
  let runIgnored = $state(0);
  let staleQuery = $state('');
  let driven = $state(false);
  let said = $state('');

  let seq = 0;
  let arrivals = 0;
  let lastIssued = '';
  let debounceTimer = 0;
  let controller = new AbortController();

  const latest = $derived(mode === 'latest');
  const fieldId = $derived(`lr-${mode}`);
  const headId = $derived(`lr-${mode}-head`);
  const boxQuery = $derived(normalise(value));
  const pendingLatest = $derived(requests.find((r) => r.seq === latestSeq && r.verdict === 'waiting'));
  const updating = $derived(latest && pendingLatest !== undefined);
  const outOfOrder = $derived(!latest && shown !== null && newest !== null && shown.seq < newest.seq);
  const listed = $derived(shown?.query ? shown : null);
  const rows = $derived.by(() => {
    if (!listed) return { cities: [] as City[], more: 0 };
    const all = listed.cities;
    if (all.length <= ROWS) return { cities: all, more: 0 };
    return { cities: all.slice(0, ROWS - 1), more: all.length - (ROWS - 1) };
  });
  const laneRows = $derived(requests.slice(-LANE_ROWS));
  const span = $derived(
    Math.max(LANE_MIN_MS, ...requests.map((r) => r.sentAt - runStart + r.latency)),
  );

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } => {
    if (searches === 0) return { text: '' };
    if (!latest) {
      if (outOfOrder && newest) {
        return newest.query
          ? {
              text: `The answer for “${staleQuery}” came back after the one for “${newest.query}”, and replaced it.`,
              tone: 'miss',
            }
          : { text: `The answer for “${staleQuery}” came back after you cleared the box.`, tone: 'miss' };
      }
      return { text: 'Each answer is shown when it comes back, in whatever order.' };
    }
    if (pendingLatest && listed) {
      return { text: `Keeping “${listed.query}” on screen until “${pendingLatest.query}” comes back.` };
    }
    if (pendingLatest) return { text: `Waiting for the answer for “${pendingLatest.query}”.` };
    if (runIgnored > 0) {
      return {
        text: `Ignored ${count(runIgnored, 'older answer')} that came back late.`,
        tone: 'hit',
      };
    }
    return { text: 'Only the answer for what is in the box is shown.' };
  });

  function show(next: Shown) {
    shown = next;
    if (!newest || next.seq > newest.seq) newest = next;
    if (!next.query) return;
    said =
      next.cities.length > 0
        ? `${count(next.cities.length, 'city', 'cities')} for “${next.query}”.`
        : `No cities for “${next.query}”.`;
  }

  async function request(query: string, id: number) {
    const now = performance.now();
    if (!requests.some((r) => r.verdict === 'waiting')) {
      requests = [];
      runStart = now;
      arrivals = 0;
      runIgnored = 0;
    }
    const { latency, response } = send(query, controller.signal);
    searches += 1;
    requests.push({ seq: id, query, sentAt: now, latency, arrival: 0, verdict: 'waiting' });

    let cities: City[];
    try {
      cities = await response;
    } catch {
      return;
    }

    const entry = requests.find((r) => r.seq === id);
    if (!entry) return;
    arrivals += 1;
    entry.arrival = arrivals;

    if (latest) {
      if (id !== latestSeq) {
        entry.verdict = 'ignored';
        ignored += 1;
        runIgnored += 1;
        return;
      }
      entry.verdict = 'shown';
      show({ seq: id, query, cities });
      if (listEl) playTactile(listEl, 'select', 0.4);
      return;
    }

    const late = newest !== null && id < newest.seq;
    entry.verdict = late ? 'replaced' : 'shown';
    show({ seq: id, query, cities });
    if (late) {
      wrong += 1;
      staleQuery = query;
    }
    if (listEl) playTactile(listEl, late ? 'miss' : 'select', late ? 0.7 : 0.4);
  }

  function issue() {
    clearTimeout(debounceTimer);
    const query = boxQuery;
    if (query === lastIssued) return;
    lastIssued = query;
    seq += 1;
    latestSeq = seq;
    if (query) void request(query, seq);
    else show({ seq, query: '', cities: [] });
  }

  function onInput() {
    clearTimeout(debounceTimer);
    if (!boxQuery) issue();
    else debounceTimer = window.setTimeout(issue, DEBOUNCE_MS);
  }

  function onFocus() {
    if (driven) ontakeover?.();
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !value) return;
    e.preventDefault();
    value = '';
    onInput();
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    issue();
  }

  /** Types one character; `fresh` replaces what is in the box, as typing over a selection does. */
  export function typeChar(char: string, fresh = false) {
    driven = true;
    value = fresh ? char : value + char;
    onInput();
  }

  export function release() {
    driven = false;
  }

  export function clear() {
    controller.abort();
    controller = new AbortController();
    clearTimeout(debounceTimer);
    driven = false;
    value = '';
    shown = null;
    newest = null;
    requests = [];
    latestSeq = seq;
    lastIssued = '';
    searches = 0;
    wrong = 0;
    ignored = 0;
    runIgnored = 0;
    staleQuery = '';
    said = '';
  }

  onDestroy(() => {
    controller.abort();
    clearTimeout(debounceTimer);
  });
</script>

<form class="bed" role="search" onsubmit={onSubmit}>
  <label class="ui-label" for={fieldId}>Search cities</label>
  <div class="box">
    <svg class="box-icon" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="7" cy="7" r="4.25" />
      <path d="m10.2 10.2 3.3 3.3" />
    </svg>
    <input
      class="ui-field field"
      class:is-driven={driven}
      id={fieldId}
      type="search"
      autocomplete="off"
      autocapitalize="none"
      spellcheck="false"
      enterkeyhint="search"
      aria-describedby={headId}
      bind:value
      oninput={onInput}
      onkeydown={onKeydown}
      onfocus={onFocus}
    />
  </div>
</form>

<div class="results">
  <p class="head" id={headId}>
    <span class="head-for">
      {#if listed}
        Results for <q class="head-query">{listed.query}</q>
      {:else}
        Results
      {/if}
    </span>
    {#if updating}
      <span class="head-note is-updating">
        <span class="spinner" aria-hidden="true"></span>
        Updating
      </span>
    {:else if outOfOrder}
      <span class="head-note is-wrong">
        {#if boxQuery}Box says <q>{boxQuery}</q>{:else}Box is empty{/if}
      </span>
    {:else if listed}
      <span class="head-note">{count(listed.cities.length, 'city', 'cities')}</span>
    {/if}
  </p>
  <ul
    class="list ui-well"
    class:is-dim={updating && listed !== null}
    class:is-wrong={outOfOrder}
    style:--rows={ROWS}
    aria-label="Results"
    aria-busy={updating ? 'true' : undefined}
    bind:this={listEl}
  >
    {#key shown?.seq}
      {#if listed && rows.cities.length > 0}
        {#each rows.cities as city (city.name)}
          <li class="city">
            <span class="city-name"
              ><b>{city.name.slice(0, listed.query.length)}</b>{city.name.slice(listed.query.length)}</span
            >
            <span class="city-country">{city.country}</span>
          </li>
        {/each}
        {#if rows.more > 0}
          <li class="city is-more">and {count(rows.more, 'more city', 'more cities')}</li>
        {/if}
      {:else if listed}
        <li class="city is-empty">No cities start with “{listed.query}”.</li>
      {:else if boxQuery && requests.some((r) => r.verdict === 'waiting')}
        <li class="city is-empty">Searching…</li>
      {:else}
        <li class="city is-empty">Type to search {CITIES.length} cities.</li>
      {/if}
    {/key}
  </ul>
</div>

<ol class="lane ui-well" class:is-off={latest && !showState} aria-label="Requests, oldest first">
  {#each laneRows as req (req.seq)}
    <li class="req" data-verdict={req.verdict}>
      <q class="req-query">{req.query}</q>
      <span class="req-track" aria-hidden="true">
        <span
          class="req-bar"
          style:left={`${((req.sentAt - runStart) / span) * 100}%`}
          style:width={`${(req.latency / span) * 100}%`}
          style:--ms={`${req.latency}ms`}
        ></span>
      </span>
      <span class="req-order">
        {#if req.arrival}<span class="vh">arrived </span>{ordinal(req.arrival)}{/if}
      </span>
      <span class="req-verdict">{VERDICT[req.verdict]}</span>
    </li>
  {:else}
    <li class="req is-empty">Requests show here as they go out.</li>
  {/each}
</ol>

<p class="ui-stats">
  <span class="ui-stat">Searches <span class="ui-count">{searches}</span></span>
  <span class="ui-stat">
    Wrong lists shown
    <span class="ui-count" class:is-error={wrong > 0} class:is-ok={latest && ignored > 0}>{wrong}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Type a letter, pause, then type the rest of a city.</span>
    <span class="ui-hint-touch">Type a city with a pause after the first letter, or tap Type it for me.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .bed {
    flex: none;
    display: grid;
    gap: 6px;
  }

  .box {
    position: relative;
  }

  .box-icon {
    position: absolute;
    top: 50%;
    left: 14px;
    width: 16px;
    height: 16px;
    margin-top: -8px;
    fill: none;
    stroke: var(--ui-muted);
    stroke-width: 1.6;
    stroke-linecap: round;
    pointer-events: none;
  }

  .field {
    padding-left: 40px;
  }

  .field.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  .results {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 0;
  }

  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 1.4em;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 500;
    line-height: 1.4;
  }

  .head-for {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .head-query {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .head-note {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
  }

  .head-note.is-updating {
    color: var(--ui-accent-ink);
    font-weight: 600;
  }

  .head-note.is-wrong {
    padding: 1px 6px;
    border-radius: var(--r-chip);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-error) 45%, transparent);
    color: var(--ui-error);
    font-weight: 600;
  }

  .spinner {
    flex: none;
    width: 11px;
    height: 11px;
    border: 2px solid color-mix(in srgb, currentColor 26%, transparent);
    border-top-color: currentColor;
    border-radius: 50%;
    animation: spin 760ms linear infinite;
  }

  /* A fixed number of slots, so the window is the same height whatever the answer. */
  .list {
    flex: 1 1 auto;
    display: grid;
    grid-template-rows: repeat(var(--rows), minmax(28px, 1fr));
    margin: 0;
    padding: 0;
    list-style: none;
    overflow: hidden;
    transition:
      opacity 160ms ease,
      box-shadow 160ms ease;
  }

  .list.is-dim {
    opacity: 0.55;
  }

  .list.is-wrong {
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ui-error) 55%, transparent);
  }

  .city {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-width: 0;
    padding: 0 14px;
    font-size: var(--fs-small);
    animation: list-in 180ms ease both;
  }

  .city + .city {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .city-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--ui-muted);
  }

  .city-name b {
    color: var(--ui-ink);
    font-weight: 650;
  }

  .city-country {
    flex: none;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
  }

  .city.is-more,
  .city.is-empty {
    color: var(--ui-muted);
  }

  .lane {
    flex: none;
    display: grid;
    grid-template-rows: repeat(3, 22px);
    margin: 0;
    padding: 4px 10px;
    list-style: none;
    transition:
      opacity 160ms ease,
      visibility 160ms;
  }

  .lane.is-off {
    visibility: hidden;
    opacity: 0;
  }

  .req {
    display: grid;
    grid-template-columns: 9ch minmax(24px, 1fr) 3.2ch 8.6em;
    align-items: center;
    gap: var(--s-2);
    min-width: 0;
    font-size: var(--fs-micro);
    line-height: 1.2;
    color: var(--ui-muted);
  }

  .req.is-empty {
    display: flex;
  }

  .req-query {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--ui-ink);
    font-family: var(--font-mono);
  }

  .req-track {
    position: relative;
    height: 6px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--ui-line) 60%, transparent);
  }

  .req-bar {
    position: absolute;
    top: 0;
    bottom: 0;
    min-width: 3px;
    border-radius: inherit;
    background: var(--ui-accent-vivid);
    transform-origin: left center;
  }

  .req[data-verdict='waiting'] .req-bar {
    opacity: 0.7;
    animation: grow var(--ms) linear both;
  }

  .req[data-verdict='ignored'] .req-bar {
    background: var(--ui-muted);
    opacity: 0.45;
  }

  .req[data-verdict='replaced'] .req-bar {
    background: var(--ui-error);
  }

  .req-order {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .req-verdict {
    white-space: nowrap;
  }

  .req[data-verdict='shown'] .req-verdict {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .req[data-verdict='replaced'] .req-verdict {
    color: var(--ui-error);
    font-weight: 600;
  }

  @keyframes spin {
    to {
      transform: rotate(1turn);
    }
  }

  @keyframes list-in {
    from {
      opacity: 0;
    }
  }

  @keyframes grow {
    from {
      transform: scaleX(0);
    }
  }

  /* Without motion the label alone says the list is updating, and a request's bar appears whole when its answer lands. */
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      display: none;
    }

    .city {
      animation: none;
    }

    .list,
    .lane {
      transition: none;
    }

    .req[data-verdict='waiting'] .req-bar {
      animation: none;
      visibility: hidden;
    }
  }
</style>
