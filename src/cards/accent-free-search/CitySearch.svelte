<script lang="ts">
  import { onDestroy } from 'svelte';
  import { CITIES, ROWS, SAY_AFTER_MS, count, fold, foldedMatch, list, plainMatch, type Match } from './cities';

  interface Props {
    mode: 'plain' | 'folded';
    showFolded?: boolean;
    /** Called when the visitor steps into the box while the tray is typing into it. */
    ontakeover?: () => void;
  }

  let { mode, showFolded = false, ontakeover }: Props = $props();

  let value = $state('');
  let driven = $state(false);
  let said = $state('');
  let sayTimer = 0;

  const folded = $derived(mode === 'folded');
  const fieldId = $derived(`afs-${mode}`);
  const headId = $derived(`afs-${mode}-head`);
  const query = $derived(value.trim());
  const matchOf = $derived(folded ? foldedMatch : plainMatch);
  const matches = $derived(query ? CITIES.map((city) => matchOf(city, query)).filter((m): m is Match => m !== null) : []);
  /** Cities whose letters match but whose accents do not: what includes() leaves out. */
  const accented = $derived(
    query ? CITIES.filter((city) => foldedMatch(city, query) && !plainMatch(city, query)).map((city) => city.name) : [],
  );
  const missed = $derived(folded ? [] : accented);
  const rows = $derived.by(() => {
    const all: Match[] = query ? matches : CITIES.map((city) => ({ city, start: 0, end: 0 }));
    if (all.length <= ROWS) return { shown: all, more: 0 };
    return { shown: all.slice(0, ROWS - 1), more: all.length - (ROWS - 1) };
  });

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } => {
    if (!query) return { text: '' };
    if (missed.length > 0) {
      const first = CITIES.find((city) => city.name === missed[0]);
      const span = first && foldedMatch(first, query);
      const written = span ? first.name.slice(span.start, span.end) : '';
      return {
        text: `Missed ${list(missed)}: to includes(), “${query}” is not “${written}”, even in lower case.`,
        tone: 'miss',
      };
    }
    if (folded && accented.length > 0) {
      return { text: `Found ${list(accented)} by ${accented.length === 1 ? 'its' : 'their'} letters, accents aside.`, tone: 'hit' };
    }
    if (matches.length === 0) return { text: `No city on the list has “${query}” in its name.` };
    return {
      text: folded ? 'Compares letters with or without their accents.' : 'Compares letters exactly as typed, accents included.',
    };
  });

  function sayLater() {
    clearTimeout(sayTimer);
    said = '';
    if (!query) return;
    sayTimer = window.setTimeout(() => {
      said = matches.length > 0 ? `${count(matches.length, 'city', 'cities')} for “${query}”.` : `No cities match “${query}”.`;
    }, SAY_AFTER_MS);
  }

  function onFocus() {
    if (driven) ontakeover?.();
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !value) return;
    e.preventDefault();
    value = '';
    sayLater();
  }

  /** Types one character; `fresh` replaces what is in the box, as typing over a selection does. */
  export function typeChar(char: string, fresh = false) {
    driven = true;
    value = fresh ? char : value + char;
    // The tray reads out the run as a whole, so the box stays quiet while it types.
    clearTimeout(sayTimer);
    said = '';
  }

  export function release() {
    driven = false;
  }

  export function clear() {
    clearTimeout(sayTimer);
    driven = false;
    value = '';
    said = '';
  }

  /** What the box shows for its search, for the tray's closing line. */
  export function report(): string {
    const side = folded ? 'With' : 'Without';
    if (matches.length === 0) return `${side} found no cities.`;
    return `${side} found ${list(matches.map((m) => m.city.name))}.`;
  }

  onDestroy(() => clearTimeout(sayTimer));
</script>

<form class="bed" role="search" onsubmit={(e) => e.preventDefault()}>
  <label class="ui-label" for={fieldId}>Find a city</label>
  <div class="box">
    <svg class="box-icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M10.2 10.2l3.3 3.3M11.25 7a4.25 4.25 0 1 1-8.5 0 4.25 4.25 0 0 1 8.5 0Z" />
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
      oninput={sayLater}
      onkeydown={onKeydown}
      onfocus={onFocus}
    />
  </div>
</form>

<div class="results">
  <p class="head" id={headId}>
    <span class="head-for">
      {#if !query}
        {CITIES.length} cities
      {:else if matches.length > 0}
        {count(matches.length, 'city', 'cities')} for <q class="head-query">{query}</q>
      {:else}
        0 cities for <q class="head-query">{query}</q>
      {/if}
    </span>
    {#if folded && showFolded && fold(query)}
      <span class="head-note">Compared as <q class="key">{fold(query)}</q></span>
    {/if}
  </p>
  <ul class="list ui-well" class:is-empty={query && matches.length === 0} style:--rows={ROWS} aria-label="Cities">
    {#each rows.shown as m (m.city.name)}
      <li class="city">
        <span class="city-name"
          >{m.city.name.slice(0, m.start)}{#if m.end > m.start}<mark>{m.city.name.slice(m.start, m.end)}</mark
            >{/if}{m.city.name.slice(m.end)}</span
        >
        {#if folded && showFolded}
          <span class="city-key key">{fold(m.city.name)}</span>
        {:else}
          <span class="city-country">{m.city.country}</span>
        {/if}
      </li>
    {:else}
      <li class="city is-none">No cities match “{query}”.</li>
    {/each}
    {#if rows.more > 0}
      <li class="city is-more">and {count(rows.more, 'more city', 'more cities')}</li>
    {/if}
  </ul>
</div>

<p class="ui-stats">
  <span class="ui-stat">Matches <span class="ui-count">{matches.length}</span></span>
  <span class="ui-stat">
    Missed for accents
    <span class="ui-count" class:is-error={missed.length > 0} class:is-ok={folded && accented.length > 0}
      >{missed.length}</span
    >
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Type “sao” or “zurich”, without the accents.</span>
    <span class="ui-hint-touch">Type “sao” without the accent, or tap Type it for me.</span>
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
    stroke-linejoin: round;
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
    flex: 1 1 auto;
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
    flex: 0 1 auto;
    min-width: 0;
    max-width: 50%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: var(--fs-label);
  }

  .key {
    color: var(--ui-accent-ink);
    font-family: var(--font-mono);
    font-weight: 600;
  }

  /* A fixed number of slots, so the window is the same height whatever the search finds. */
  .list {
    flex: 1 1 auto;
    display: grid;
    grid-template-rows: repeat(var(--rows), minmax(28px, 1fr));
    margin: 0;
    padding: 0;
    list-style: none;
    overflow: hidden;
    transition: box-shadow 160ms ease;
  }

  .list.is-empty {
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ui-line) 80%, transparent);
  }

  .city {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-width: 0;
    padding: 0 14px;
    font-size: var(--fs-small);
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
    color: var(--ui-ink);
  }

  .city-name mark {
    padding: 1px 0;
    border-radius: 3px;
    background: var(--ui-accent-soft);
    box-shadow: 0 1.5px 0 var(--ui-accent);
    color: var(--ui-ink);
    font-weight: 650;
  }

  .city-country,
  .city-key {
    flex: none;
    max-width: 55%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
  }

  .city-key {
    color: var(--ui-accent-ink);
  }

  .city.is-more,
  .city.is-none {
    color: var(--ui-muted);
  }

  @media (prefers-reduced-motion: reduce) {
    .list {
      transition: none;
    }
  }
</style>
