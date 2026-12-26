<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { flip } from 'svelte/animate';
  import { playTactile } from '../../lib/tactile-audio';
  import { HOST, LEVELS, SORTS, START, changes, choices, fromSearch, nameOf, toSearch, walksFor, type View } from './walks';

  type Person = 'you' | 'friend';
  type Note = { text: string; tone?: 'hit' | 'miss' };

  /** page: the view lives only in the page. address: every choice is written to the address too. */
  let { mode }: { mode: 'page' | 'address' } = $props();

  const writes = $derived(mode === 'address');

  let frameEl: HTMLDivElement | undefined = $state();
  let who = $state<Person>('you');
  /** Each person's browser: the view on its page, and the query string in its address bar. */
  let browsers = $state<Record<Person, { view: View; search: string }>>({
    you: { view: START, search: '' },
    friend: { view: START, search: '' },
  });
  let loads = $state(0);
  let lost = $state(0);
  let kept = $state(false);
  let note = $state<Note>({ text: '' });
  let said = $state('');
  let still = $state(false);

  const here = $derived(browsers[who]);
  const shown = $derived(walksFor(here.view));

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    said = '';
    await tick();
    said = text;
  }

  function sound(voice: 'select' | 'miss', amount: number) {
    if (frameEl) playTactile(frameEl, voice, amount);
  }

  /** What a page does when it opens: it reads its view from the address, which is all it has. */
  function load(person: Person, search: string) {
    browsers[person] = { view: fromSearch(search), search };
    loads += 1;
  }

  /** Counts what a load cost, against the view that was set up. */
  function settle(before: View, result: { same: string; kept: string; lost: (count: number) => string }) {
    const gone = changes(before, here.view);
    lost += gone;
    if (gone > 0) {
      note = { text: result.lost(gone), tone: 'miss' };
    } else if (changes(before, START) > 0) {
      kept = true;
      note = { text: result.kept, tone: 'hit' };
    } else {
      note = { text: result.same };
    }
    sound(gone > 0 ? 'miss' : 'select', 0.7);
  }

  function pick(view: View) {
    if (changes(view, here.view) === 0) return;
    browsers[who] = { view, search: writes ? toSearch(view) : here.search };
    if (!writes) note = { text: 'The list changed. The address did not.' };
    else if (here.search) note = { text: `The address now ends ${here.search}` };
    else note = { text: 'Back at the starting view, so the address is plain again.' };
    sound('select', 0.4);
    void say(`${shown.length} walks. ${note.text}`);
  }

  function pickSort(e: Event & { currentTarget: HTMLSelectElement }) {
    const picked = SORTS.find(({ value }) => value === e.currentTarget.value);
    if (picked) pick({ ...here.view, sort: picked.value });
  }

  function onReload() {
    const before = here.view;
    load(who, here.search);
    settle(before, {
      same: 'Nothing to lose: this is the starting view. Pick Easy or another sort first.',
      kept: `Reload kept the view: ${nameOf(before)}.`,
      lost: (count) => `Reload went back to ${nameOf(START)}. ${choices(count)} lost.`,
    });
    void say(note.text);
  }

  function visit(person: Person) {
    if (person === who) return;
    who = person;
    if (person === 'you') {
      note = { text: 'Back in your browser, as you left it.' };
      sound('select', 0.4);
    } else {
      const { view, search } = browsers.you;
      load('friend', search);
      settle(view, {
        same: 'Your friend sees the same list. Pick Easy or another sort first.',
        kept: `Your friend sees your view: ${nameOf(view)}.`,
        lost: () => `Your friend sees ${nameOf(START)}, not your ${nameOf(view)}.`,
      });
    }
    void say(note.text);
  }

  onMount(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (still = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
</script>

<div class="frame" bind:this={frameEl}>
  <div class="people" role="group" aria-label="Whose browser">
    <button type="button" class="opt" aria-pressed={who === 'you'} onclick={() => visit('you')}>Your browser</button>
    <button type="button" class="opt" aria-pressed={who === 'friend'} onclick={() => visit('friend')}>Friend opens your link</button>
  </div>

  <div class="bar">
    <button type="button" class="reload" aria-label="Reload" title="Reload" onclick={onReload}>
      {#key loads}
        <svg class:is-turning={loads > 0} viewBox="0 0 16 16" aria-hidden="true">
          <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
        </svg>
      {/key}
    </button>
    <p class="address">
      <span class="vh">Address: </span>
      <span class="host">{HOST}/</span>{#key here.search}<span class="query" class:is-new={here.search}>{here.search}</span>{/key}
    </p>
  </div>

  {#key loads}
    <div class="page" class:is-loaded={loads > 0}>
      <div class="controls">
        <div class="levels" role="group" aria-label="Level">
          {#each LEVELS as { value, label } (value)}
            <button
              type="button"
              class="opt"
              aria-pressed={here.view.level === value}
              onclick={() => pick({ ...here.view, level: value })}
            >
              {label}
            </button>
          {/each}
        </div>
        <label class="sort">
          <span class="sort-label">Sort</span>
          <select autocomplete="off" value={here.view.sort} onchange={pickSort}>
            {#each SORTS as { value, label } (value)}
              <option {value}>{label}</option>
            {/each}
          </select>
        </label>
      </div>
      <ul class="walks" aria-label="Walks">
        {#each shown as walk (walk.name)}
          <li animate:flip={{ duration: still ? 0 : 280 }}>
            <span class="name">{walk.name}</span>
            <span>{walk.level === 'easy' ? 'Easy' : 'Hard'}</span>
            <span class="num" class:is-key={here.view.sort !== 'near'}>{walk.km} km</span>
            <span class="num" class:is-key={here.view.sort === 'near'}>{walk.away} min away</span>
          </li>
        {/each}
      </ul>
    </div>
  {/key}
</div>

<p class="ui-stats">
  <span class="ui-stat">Page loads <span class="ui-count">{loads}</span></span>
  <span class="ui-stat">
    Choices lost
    <span class="ui-count" class:is-error={lost > 0} class:is-ok={lost === 0 && kept}>{lost}</span>
  </span>
</p>

<p
  class="ui-hint"
  class:is-hit={note.tone === 'hit'}
  class:is-miss={note.tone === 'miss'}
  aria-hidden={said ? 'true' : undefined}
>
  {note.text || 'Pick Easy, sort by Shortest, then press Reload.'}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .frame {
    position: relative;
    overflow: hidden;
    border-radius: var(--r-well);
    background: var(--ui-surface);
  }

  .frame::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px var(--ui-line);
    pointer-events: none;
  }

  .people,
  .bar {
    display: flex;
    align-items: center;
    background: var(--ui-sunken);
  }

  .people {
    gap: 4px;
    padding: 3px 4px;
  }

  /* One of a few choices. */
  .opt {
    position: relative;
    flex: 1 1 auto;
    min-width: 44px;
    height: 38px;
    padding: 0 10px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    color: var(--ui-muted);
    font: inherit;
    font-size: var(--fs-label);
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: background-color var(--t-quick) ease;
  }

  /* Reaches past the button to a 44 px target. */
  .opt::before {
    content: '';
    position: absolute;
    inset: -3px 0;
  }

  .opt[aria-pressed='true'] {
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-accent-ink);
  }

  .bar {
    gap: 2px;
    padding-right: 8px;
    border-bottom: 1px solid var(--ui-line);
  }

  .reload {
    display: grid;
    flex: none;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--ui-ink);
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .reload svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .reload svg.is-turning {
    animation: sa-turn var(--t-spring) var(--ease-settle);
  }

  .address {
    display: flex;
    flex: 1 1 auto;
    min-width: 0;
    padding: 5px 10px;
    border-radius: var(--r-pill);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    line-height: 1.5;
    white-space: nowrap;
  }

  /* On a narrow card the host gives way first, so the part that changes stays in view. */
  .host {
    min-width: 0;
    overflow: hidden;
    color: var(--ui-muted);
    text-overflow: ellipsis;
  }

  .query {
    flex: none;
    border-radius: 4px;
    color: var(--ui-accent);
    font-weight: 600;
  }

  .query.is-new {
    animation: sa-new 1.2s ease;
  }

  .page {
    padding: 8px;
  }

  .page.is-loaded {
    animation: sa-load var(--t-settle) ease;
  }

  .controls {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
  }

  .levels {
    display: flex;
    padding: 3px;
    border-radius: 12px;
    background: var(--ui-sunken);
  }

  .sort {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-weight: 500;
  }

  select {
    appearance: none;
    height: 44px;
    padding: 0 28px 0 11px;
    border: 0;
    border-radius: var(--r-control);
    background: var(--ui-surface)
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23566070' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4.5 6.5 8 10l3.5-3.5'/%3E%3C/svg%3E")
      right 8px center / 14px no-repeat;
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-ink);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  /* Room for all five, so a filter does not move what is under the list. */
  .walks {
    min-height: 150px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .walks li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 2.4em 3.2em 6em;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 4px;
    border-top: 1px solid var(--ui-line);
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .name {
    overflow: hidden;
    color: var(--ui-ink);
    font-size: var(--fs-small);
    font-weight: 500;
    text-overflow: ellipsis;
  }

  .num {
    text-align: right;
  }

  /* The column the list is sorted by. */
  .num.is-key {
    color: var(--ui-ink);
    font-weight: 600;
  }

  @media (hover: hover) and (pointer: fine) {
    .opt:not([aria-pressed='true']):hover,
    .reload:hover {
      background: var(--ui-accent-soft);
    }
  }

  .opt:active,
  .reload:active {
    background: var(--ui-accent-strong);
    transition-duration: var(--t-press);
  }

  .opt:focus-visible,
  .reload:focus-visible {
    outline-offset: -2px;
  }

  @container (max-width: 330px) {
    .controls {
      gap: 6px;
    }

    .opt {
      padding: 0 6px;
    }

    .sort-label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    select {
      padding: 0 24px 0 9px;
    }
  }

  /* 16 px on select so a phone does not zoom on focus; pills step up beside it. */
  @media (hover: none) {
    .opt {
      padding: 0 8px;
      font-size: var(--fs-small);
    }

    select {
      padding: 0 24px 0 9px;
      font-size: 1rem;
    }
  }

  @keyframes sa-turn {
    from {
      transform: rotate(-360deg);
    }
  }

  @keyframes sa-load {
    from {
      opacity: 0;
    }
  }

  @keyframes sa-new {
    from {
      background: var(--ui-accent-strong);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .reload svg.is-turning,
    .page.is-loaded,
    .query.is-new {
      animation: none;
    }
  }

  @media (forced-colors: active) {
    .frame,
    .address,
    .levels {
      border: 1px solid CanvasText;
    }

    .opt {
      border: 1px solid transparent;
    }

    .opt[aria-pressed='true'] {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
    }

    .reload {
      border: 1px solid ButtonText;
    }

    select {
      appearance: auto;
      padding-right: 8px;
      background-image: none;
    }
  }
</style>
