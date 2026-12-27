<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { scrollFade } from '../../lib/scroll-fade';
  import { playTactile } from '../../lib/tactile-audio';
  import { MONTHS, NOTCH, START } from './months';

  interface Props {
    /** loose: a scroll past the end of the list goes on to the article. contained: it stops at the list. */
    mode: 'loose' | 'contained';
    showState?: boolean;
  }

  type Note = { text: string; tone?: 'hit' | 'miss' };

  let { mode, showState = false }: Props = $props();

  const contained = $derived(mode === 'contained');

  /** A scroll is over once nothing has moved for this long. */
  const REST_MS = 600;
  const HELD_MS = 260;
  /** How far past the end a scroll goes before it counts as one, by wheel or finger. */
  const PAST = 40;
  const ROW = 44;
  /** The room a month's heading keeps under the bar. */
  const GAP = 12;
  const SCROLL_KEYS: Record<string, number> = {
    ArrowDown: 1,
    PageDown: 1,
    End: 1,
    ArrowUp: -1,
    PageUp: -1,
    Home: -1,
  };

  let frameEl: HTMLDivElement | undefined = $state();
  let articleEl: HTMLDivElement | undefined = $state();
  let headEl: HTMLDivElement | undefined = $state();
  let buttonEl: HTMLButtonElement | undefined = $state();
  let listEl: HTMLElement | undefined = $state();

  let open = $state(true);
  let reading = $state(START);
  /** How far the list's own scrolling has moved the article, and the month it was open at before. */
  let slid = $state(0);
  let slidFrom = $state(START);
  let list = $state({ top: 0, max: 0 });
  /** Which end of the list a scroll has run past, if any. */
  let past = $state<'start' | 'end' | null>(null);
  /** Whether the article has nowhere to go either, so that a scroll let through moves nothing. */
  let stuck = $state(false);
  let held = $state(false);
  let picked = $state<number | null>(null);
  let touch = $state(false);
  let said = $state('');

  /** Whether the last thing the visitor scrolled, touched or pressed was the list. */
  let fromList = false;
  /** The article is on its way to a month chosen from the list, or resting there. */
  let atPick = false;
  let lastTop = 0;
  let pushed = 0;
  let fingerY = 0;
  let restTimer = 0;
  let heldTimer = 0;
  let sayTimer = 0;
  let lastSaid = '';

  const monthAt = (index: number) => MONTHS[index][0];

  const result = $derived.by((): Note | null => {
    if (slid !== 0) {
      const places = slidFrom === reading ? '' : `, from ${monthAt(slidFrom)} to ${monthAt(reading)}`;
      return { text: `The list ran out, so the article moved ${Math.abs(slid)}\u00a0px${places}.`, tone: 'miss' };
    }
    if (past && contained) {
      return { text: `The list stopped at its ${past}, and the article stayed at ${monthAt(reading)}.`, tone: 'hit' };
    }
    if (past && open) {
      if (stuck) return { text: `The list and the article are both at their ${past}. Reset both to try again.` };
      return { text: `The list is at its ${past}. ${touch ? 'Lift your finger, then swipe on.' : 'Pause, then scroll on.'}` };
    }
    if (picked !== null) return { text: `Went to ${monthAt(picked)}.` };
    return null;
  });

  const left = $derived(Math.max(0, Math.round(list.max - list.top)));

  /** Empties the live region first, so the same words said twice are read out twice. */
  function say(text: string) {
    clearTimeout(sayTimer);
    said = '';
    if (text) sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function settleSoon() {
    clearTimeout(restTimer);
    restTimer = window.setTimeout(() => {
      const text = result?.text ?? '';
      if (!text || text === lastSaid) return;
      lastSaid = text;
      say(text);
    }, REST_MS);
  }

  function forget() {
    clearTimeout(restTimer);
    slid = 0;
    past = null;
    held = false;
    picked = null;
    pushed = 0;
    lastSaid = '';
  }

  const topOf = (index: number) => {
    const section = articleEl?.querySelectorAll<HTMLElement>('section')[index];
    return section && headEl ? section.offsetTop - headEl.offsetHeight - GAP : 0;
  };

  function readPlace() {
    if (!articleEl || !headEl || atPick) return;
    const { scrollTop, scrollHeight, clientHeight } = articleEl;
    if (scrollTop >= scrollHeight - clientHeight - 1) {
      reading = MONTHS.length - 1;
      return;
    }
    // The first heading whose bottom still sits clear below the bar is the one the reader sees.
    const cutoff = scrollTop + headEl.offsetHeight + 4;
    const headings = articleEl.querySelectorAll<HTMLElement>('h3');
    let index = MONTHS.length - 1;
    for (let i = 0; i < headings.length; i += 1) {
      if (headings[i].offsetTop + headings[i].offsetHeight >= cutoff) {
        index = i;
        break;
      }
    }
    reading = index;
  }

  function onArticleScroll() {
    if (!articleEl) return;
    const top = Math.round(articleEl.scrollTop);
    const by = top - lastTop;
    lastTop = top;
    if (by === 0) return;
    if (fromList) {
      // A move back the other way is a move of its own, not one that undoes the last.
      if (Math.sign(slid) !== Math.sign(by)) {
        slid = 0;
        slidFrom = reading;
        playTactile(articleEl, 'dud', { level: -4.4 });
      }
      slid += by;
      settleSoon();
    } else if (!atPick) {
      forget();
    }
    readPlace();
  }

  function readList() {
    if (listEl) list = { top: listEl.scrollTop, max: listEl.scrollHeight - listEl.clientHeight };
  }

  function onListScroll() {
    readList();
    if (!past) return;
    if (past === 'end' ? list.top < list.max - 1 : list.top > 1) {
      past = null;
      pushed = 0;
      lastSaid = '';
    }
  }

  /** A scroll of the list by this much, asked for by a wheel, a finger or a key. */
  function push(by: number, enough = PAST) {
    if (!listEl || by === 0) return;
    readList();
    const end = by > 0 ? 'end' : 'start';
    if (by > 0 ? list.top < list.max - 1 : list.top > 1) {
      pushed = 0;
      return;
    }
    pushed = Math.sign(pushed) === Math.sign(by) ? pushed + by : by;
    if (Math.abs(pushed) < enough) return;
    past = end;
    if (articleEl) {
      const { scrollTop, scrollHeight, clientHeight } = articleEl;
      stuck = by > 0 ? scrollTop >= scrollHeight - clientHeight - 1 : scrollTop <= 1;
    }
    picked = null;
    held = true;
    clearTimeout(heldTimer);
    heldTimer = window.setTimeout(() => (held = false), HELD_MS);
    settleSoon();
  }

  const inList = (e: Event) => Boolean(listEl?.contains(e.target as Node));

  function listen(el: HTMLElement, signal: AbortSignal) {
    const passive = { passive: true, signal };
    // The browser can move the article before its wheel event is heard, so where the pointer is counts too.
    el.addEventListener('pointerover', (e) => (fromList = inList(e)), passive);
    el.addEventListener(
      'wheel',
      (e) => {
        // The mat scrolls its page when a wheel lands outside a scroll area it knows. This
        // article is one, so the wheel stays here.
        e.stopPropagation();
        if (e.ctrlKey) return;
        fromList = inList(e);
        const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? NOTCH * 3 : 1;
        if (fromList) push(e.deltaY * unit);
      },
      passive,
    );
    el.addEventListener(
      'touchstart',
      (e) => {
        fromList = inList(e);
        fingerY = e.touches[0].clientY;
        pushed = 0;
      },
      passive,
    );
    el.addEventListener(
      'touchmove',
      (e) => {
        const y = e.touches[0].clientY;
        if (fromList) push(fingerY - y);
        fingerY = y;
      },
      passive,
    );
    el.addEventListener(
      'keydown',
      (e) => {
        fromList = inList(e);
        const way = SCROLL_KEYS[e.key];
        if (fromList && way) push(way, 1);
      },
      passive,
    );
    for (const type of ['pointerdown', 'wheel', 'touchstart', 'keydown'] as const) {
      el.addEventListener(type, () => (atPick = false), passive);
    }
  }

  onMount(() => {
    const noHover = window.matchMedia('(hover: none)');
    touch = noHover.matches;
    const controller = new AbortController();
    const { signal } = controller;
    noHover.addEventListener('change', () => (touch = noHover.matches), { signal });
    if (frameEl) listen(frameEl, signal);
    start();
    return () => {
      controller.abort();
      clearTimeout(restTimer);
      clearTimeout(heldTimer);
      clearTimeout(sayTimer);
    };
  });

  /** Puts the article at a month with nothing counted as a move. */
  function start() {
    if (!articleEl) return;
    articleEl.scrollTo({ top: topOf(START), behavior: 'auto' });
    lastTop = Math.round(articleEl.scrollTop);
    listEl?.scrollTo({ top: 0, behavior: 'auto' });
    readPlace();
    readList();
  }

  async function toggle() {
    open = !open;
    if (!open) return;
    forget();
    await tick();
    // The month being read is in view when the list opens.
    if (listEl) listEl.scrollTop = Math.max(0, (reading - 2) * ROW);
    readList();
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !open) return;
    e.preventDefault();
    open = false;
    buttonEl?.focus({ preventScroll: true });
  }

  function pick(index: number) {
    forget();
    fromList = false;
    picked = index;
    reading = index;
    atPick = true;
    open = false;
    articleEl?.querySelectorAll<HTMLElement>('h3')[index]?.focus({ preventScroll: true });
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    articleEl?.scrollTo({ top: topOf(index), behavior: still ? 'auto' : 'smooth' });
    settleSoon();
  }
</script>

<div class="frame" bind:this={frameEl}>
  <div class="article" bind:this={articleEl} use:scrollFade onscroll={onArticleScroll}>
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="head" bind:this={headEl} onkeydown={onKeydown}>
      <h2 class="title">The kitchen garden</h2>
      <button type="button" class="ui-btn ui-btn-sm months" aria-expanded={open} aria-controls={`cs-${mode}-list`} bind:this={buttonEl} onclick={toggle}>
        Months
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 6.5 8 10l3.5-3.5" /></svg>
      </button>
      {#if open}
        <div class="panel">
          <nav
            class="list ui-scroll"
            class:is-contained={contained}
            id={`cs-${mode}-list`}
            aria-label="Months"
            bind:this={listEl}
            use:scrollFade
            onscroll={onListScroll}
          >
            <ul>
              {#each MONTHS as [month], index (month)}
                <li>
                  <button type="button" class="month" aria-current={index === reading ? 'true' : undefined} onclick={() => pick(index)}>{month}</button>
                </li>
              {/each}
            </ul>
          </nav>
          {#if contained && showState}
            <span class="edge" class:is-held={held} aria-hidden="true"></span>
          {/if}
        </div>
      {/if}
    </div>

    <div class="text">
      {#each MONTHS as [month, body] (month)}
        <section>
          <h3 tabindex="-1">{month}</h3>
          <p>{body}</p>
        </section>
      {/each}
    </div>
  </div>
  <i class="fade fade-top" aria-hidden="true"></i>
  <i class="fade fade-bottom" aria-hidden="true"></i>
</div>
<p class="vh" role="status">{said}</p>

{#if contained}
  <div class="ui-meter" class:is-off={!showState || !open}>
    <span class="ui-meter-dot" class:is-lit={held}></span>
    <span class="ui-meter-label">List</span>
    <span class="ui-meter-track">
      <span class="ui-meter-fill" style={`transform:scaleX(${list.max ? Math.min(1, list.top / list.max) : 0})`}></span>
    </span>
    <span class="ui-meter-note left">{left > 1 ? `${left} px to go` : 'At its end'}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">
    Reading
    <span class="ui-count place">{monthAt(reading)}</span>
  </span>
  <span class="ui-stat">
    Article moved
    <span class="ui-count wide" class:is-ok={contained && result?.tone === 'hit'} class:is-error={slid !== 0}>{Math.abs(slid)} px</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={result?.tone === 'hit'} class:is-miss={result?.tone === 'miss'}>
  {#if result}
    {result.text}
  {:else if !open}
    Press Months to open the list again.
  {:else}
    <span class="ui-hint-pointer">Scroll the months to the end, pause, then keep scrolling.</span>
    <span class="ui-hint-touch">Swipe the months to the end, then keep swiping.</span>
  {/if}
</p>

<style>
  .frame {
    position: relative;
    isolation: isolate;
    display: flex;
    flex: 1 1 0;
    min-height: 268px;
    max-height: 320px;
    overflow: hidden;
    border-radius: var(--r-well);
    background: var(--ui-surface);
  }

  .frame::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 3;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px var(--ui-line);
    pointer-events: none;
  }

  .article,
  .list {
    overflow: hidden auto;
  }

  .article {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    overscroll-behavior: contain;
    scrollbar-width: none;
  }

  .article::-webkit-scrollbar {
    display: none;
  }

  /* A finger that reaches the end of this article carries on to the real page. */
  @media (hover: none) {
    .article {
      overscroll-behavior: auto;
    }
  }

  /* The detail. */
  .list.is-contained {
    overscroll-behavior: contain;
  }

  /* Fades the article text without masking the sticky header or the floating months list inside it. */
  .fade {
    position: absolute;
    left: 1px;
    right: 1px;
    z-index: 1;
    height: 28px;
    opacity: 0;
    pointer-events: none;
  }

  .fade-top {
    top: 52px;
    background: var(--ui-surface);
    -webkit-mask-image: linear-gradient(to top, var(--fade-in));
    mask-image: linear-gradient(to top, var(--fade-in));
  }

  .fade-bottom {
    bottom: 1px;
    border-radius: 0 0 calc(var(--r-well) - 1px) calc(var(--r-well) - 1px);
    background: var(--ui-surface);
    -webkit-mask-image: linear-gradient(to bottom, var(--fade-in));
    mask-image: linear-gradient(to bottom, var(--fade-in));
  }

  .article:global(.is-above) ~ .fade-top,
  .article:global(.is-below) ~ .fade-bottom {
    opacity: 1;
  }

  .head {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-2);
    height: 52px;
    padding: 0 var(--well-pad) 0 14px;
    border-bottom: 1px solid var(--ui-line);
    background: var(--ui-surface);
  }

  .title {
    min-width: 0;
    margin: 0;
    overflow: hidden;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .months svg {
    transition: transform var(--t-settle) var(--ease-settle);
  }

  .months[aria-expanded="true"] svg {
    transform: rotate(180deg);
  }

  .panel {
    position: absolute;
    top: calc(100% + 6px);
    right: 6px;
    width: 148px;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
  }

  .list {
    height: 184px;
    border-radius: inherit;
  }

  .list ul {
    padding: var(--s-1);
  }

  .month {
    display: flex;
    align-items: center;
    width: 100%;
    height: 44px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--r-chip);
    background: none;
    color: var(--ui-ink);
    font-size: var(--fs-small);
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .month:focus-visible {
    outline-offset: -2px;
  }

  @media (hover: hover) and (pointer: fine) {
    .month:hover {
      background: var(--ui-sunken);
    }
  }

  .month[aria-current="true"] {
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
    font-weight: 600;
  }

  /* The overlay: the edge a scroll stops at. */
  .edge {
    position: absolute;
    inset: -3px;
    border: 1.5px dashed var(--ui-accent-vivid);
    border-radius: calc(var(--r-control) + 3px);
    pointer-events: none;
  }

  .edge.is-held {
    border-style: solid;
    box-shadow: 0 0 0 3px var(--ui-accent-strong);
  }

  .text {
    display: grid;
    gap: 18px;
    padding: 14px;
  }

  .text h3 {
    margin: 0 0 var(--s-1);
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .text p {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.5;
  }

  /* Room for the longest value from the start, so nothing beside it shifts as it changes. */
  .left {
    min-width: 5.6em;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .wide {
    min-width: 5.4em;
  }

  .place {
    min-width: 6.8em;
  }

  @media (forced-colors: active) {
    .fade {
      display: none;
    }

    .frame,
    .panel {
      border: 1px solid CanvasText;
    }

    .month[aria-current="true"] {
      forced-color-adjust: none;
      background: Highlight;
      color: HighlightText;
    }
  }
</style>
