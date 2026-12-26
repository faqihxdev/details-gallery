<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { flip } from 'svelte/animate';
  import { scrollFade } from '../../lib/scroll-fade';
  import { playTactile } from '../../lib/tactile-audio';
  import { COMPARE, listOf, outOfOrder, pieces, shortName, type SortMode } from './lessons';

  interface Props {
    /** plain: localeCompare, digit by digit. natural: an Intl.Collator with numeric: true. */
    mode: SortMode;
    /** Every lesson, in the order it was added. */
    names: readonly string[];
    /** The lesson just added from the tray, marked New. */
    fresh?: string;
    showNumbers?: boolean;
  }

  type Note = { text: string; tone?: 'hit' | 'miss' };

  let { mode, names, fresh = '', showNumbers = false }: Props = $props();

  const natural = $derived(mode === 'natural');
  const id = $derived(`ns-${mode}`);

  let sortEl: HTMLButtonElement | undefined = $state();
  let listEl: HTMLOListElement | undefined = $state();
  let sorted = $state(false);
  let note = $state<Note>({ text: '' });
  let said = $state('');
  let sayTimer = 0;
  let still = $state(false);
  /** Whether the list scrolls inside its card: only where the pair sits side by side at full height. */
  let scrolls = $state(false);

  const shown = $derived(sorted ? [...names].sort(COMPARE[mode]) : [...names]);
  const misplaced = $derived(sorted ? outOfOrder(shown) : new Set<string>());

  /** Empties the live region first, so the same words said twice are read out twice. */
  function say(text: string) {
    clearTimeout(sayTimer);
    said = '';
    if (text) sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function sortedNote(): Note {
    const bad = shown.filter((name) => misplaced.has(name)).map(shortName);
    if (bad.length === 0) return { text: `Sorted A to Z: all ${shown.length} lessons in reading order.`, tone: 'hit' };
    return { text: `Sorted A to Z, with ${listOf(bad)} out of reading order.`, tone: 'miss' };
  }

  /** Moves the list so a row is in view, as a list in an app does after a change. */
  function reveal(row: number) {
    if (!listEl) return;
    if (row === 0) {
      listEl.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
      return;
    }
    const item = listEl.children[row];
    if (!(item instanceof HTMLElement)) return;
    const top = item.offsetTop - listEl.offsetTop;
    const bottom = top + item.offsetHeight;
    const target = top < listEl.scrollTop ? top : bottom > listEl.scrollTop + listEl.clientHeight ? bottom - listEl.clientHeight : listEl.scrollTop;
    if (target !== listEl.scrollTop) listEl.scrollTo({ top: target, behavior: still ? 'auto' : 'smooth' });
  }

  function sort() {
    sorted = true;
    note = sortedNote();
    if (sortEl) playTactile(sortEl, note.tone === 'hit' ? 'select' : 'miss');
    say(note.text);
    reveal(0);
  }

  /** Where a lesson landed, said the way the tray reads it out. */
  export function landed(name: string): { row: number; text: string; tone?: 'hit' | 'miss' } {
    const row = shown.indexOf(name);
    const short = shortName(name);
    const of = `row ${row + 1} of ${shown.length}`;
    if (!sorted) return { row, text: `Added ${short} at the end, ${of}.` };
    const before = row > 0 ? shortName(shown[row - 1]) : '';
    const after = row < shown.length - 1 ? shortName(shown[row + 1]) : '';
    const where = before && after ? `between ${before} and ${after}` : before ? `after ${before}` : `before ${after}`;
    return { row, text: `Added ${short} at ${of}, ${where}.`, tone: misplaced.size > 0 ? 'miss' : 'hit' };
  }

  /** Called once the tray has added a lesson, so the result line says where it went. */
  export async function added(name: string) {
    const place = landed(name);
    note = { text: place.text, tone: place.tone };
    await tick();
    reveal(place.row);
  }

  export function reset() {
    sorted = false;
    listEl?.scrollTo({ top: 0 });
    note = { text: '' };
    say('');
  }

  onMount(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const framed = window.matchMedia('(min-width: 720px) and (min-height: 600px)');
    const update = () => {
      still = query.matches;
      scrolls = framed.matches;
    };
    update();
    query.addEventListener('change', update);
    framed.addEventListener('change', update);
    return () => {
      query.removeEventListener('change', update);
      framed.removeEventListener('change', update);
      clearTimeout(sayTimer);
    };
  });
</script>

<div class="head">
  <div class="title-group">
    <p class="title" id={`${id}-title`}>Watercolour basics</p>
    <p class="count">{shown.length} lessons</p>
  </div>
  <button type="button" class="ui-btn ui-btn-sm" bind:this={sortEl} onclick={sort}>
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4.5 2.5v11M2 11l2.5 2.5L7 11M9.5 4h4.5M9.5 8h3.5M9.5 12h2" />
    </svg>
    Sort A to Z
  </button>
</div>

<div class="list-wrap">
  <ol
    class="list ui-scroll"
    aria-labelledby={`${id}-title`}
    aria-describedby={`${id}-order`}
    tabindex={scrolls ? 0 : undefined}
    bind:this={listEl}
    use:scrollFade
  >
    {#each shown as name (name)}
      {@const bad = misplaced.has(name)}
      <li class="row" class:is-bad={bad} class:is-new={name === fresh} animate:flip={{ duration: still ? 0 : 320 }}>
        <span class="name">
          {#each pieces(name) as piece, i (i)}
            {#if piece.digits && natural && showNumbers}
              <b class="num">{piece.text}</b>
            {:else}
              {piece.text}
            {/if}
          {/each}
        </span>
        {#if name === fresh}
          <span class="tag tag-new">New</span>
        {/if}
        {#if bad}
          <span class="tag tag-bad">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M8 2.5v8M8 13.4v.1" />
            </svg>
            Out of order
          </span>
        {/if}
      </li>
    {/each}
  </ol>
</div>
<p class="vh" role="status">{said}</p>

<p class="ui-stats" id={`${id}-order`}>
  <span class="ui-stat">
    Order
    <span class="ui-count order">{sorted ? 'A to Z' : 'As added'}</span>
  </span>
  <span class="ui-stat" class:is-idle={!sorted}>
    Out of order
    <span class="ui-count" class:is-error={sorted && misplaced.size > 0} class:is-ok={sorted && misplaced.size === 0}>
      {misplaced.size}
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={note.tone === 'hit'} class:is-miss={note.tone === 'miss'}>
  {#if note.text}
    {note.text}
  {:else}
    Press Sort A to Z, then find Lesson 2.
  {/if}
</p>

<style>
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
  }

  .title-group {
    min-width: 0;
  }

  .title {
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .count {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-variant-numeric: tabular-nums;
  }

  .ui-btn svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .list-wrap {
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-radius: var(--r-chip);
  }

  /* Focus sits on the wrapper so .ui-scroll's edge mask never clips the outline. */
  .list-wrap:has(> .list:focus-visible) {
    outline: 2px solid var(--ui-focus);
    outline-offset: 2px;
  }

  .list {
    display: flex;
    flex-direction: column;
    gap: 3px;
    margin: 0;
    padding: 0;
    border-radius: var(--r-chip);
    list-style: none;
  }

  .list:focus-visible {
    outline: none;
  }

  /* Where the pair is side by side at a card's full height (pair.css), the list takes the
     height the card has left and scrolls inside it. Elsewhere the page scrolls instead. */
  @media (min-width: 720px) and (min-height: 600px) {
    .list-wrap {
      flex: 1 1 0;
      min-height: 9.5rem;
    }

    .list {
      flex: 1 1 0;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
  }

  .row {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-width: 0;
    min-height: 30px;
    padding: 3px 10px;
    border-radius: var(--r-chip);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    font-size: var(--fs-small);
    line-height: 1.3;
  }

  .row.is-bad {
    background: color-mix(in srgb, var(--ui-error) 9%, var(--ui-surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-error) 38%, transparent);
  }

  .row.is-new {
    animation: ns-arrive 1.4s var(--ease-settle);
  }

  @keyframes ns-arrive {
    from {
      box-shadow: inset 0 0 0 2px var(--ui-accent-vivid);
    }
  }

  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* A run of digits read as one number: the overlay the With card's switch shows. */
  .num {
    display: inline-block;
    margin: 0 -1px;
    padding: 0 3px;
    border-radius: 4px;
    background: color-mix(in srgb, var(--ui-accent-vivid) 12%, var(--ui-surface));
    box-shadow: inset 0 0 0 1px var(--ui-accent-strong);
    color: var(--ui-accent-ink);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.35;
  }

  .tag {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 3px;
    padding: 1px 7px;
    border-radius: var(--r-pill);
    font-size: var(--fs-micro);
    font-weight: 600;
    line-height: 1.5;
    white-space: nowrap;
  }

  .tag svg {
    width: 11px;
    height: 11px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }

  .tag-bad {
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-error) 40%, transparent);
    color: var(--ui-error);
  }

  .tag-new {
    background: color-mix(in srgb, var(--ui-accent-vivid) 12%, var(--ui-surface));
    color: var(--ui-accent-ink);
  }

  .order {
    min-width: 5.2em;
  }

  .is-idle {
    visibility: hidden;
  }

  @media (prefers-reduced-motion: reduce) {
    .row.is-new {
      animation: none;
      box-shadow: inset 0 0 0 2px var(--ui-accent-vivid);
    }
  }

  @media (forced-colors: active) {
    .row,
    .tag {
      border: 1px solid CanvasText;
    }

    .row.is-bad {
      border: 2px solid Highlight;
    }
  }
</style>
