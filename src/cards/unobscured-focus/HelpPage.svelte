<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { ARTICLES, quoted, type Cover } from './articles';

  interface Props {
    mode: 'plain' | 'padded';
    showPadding?: boolean;
  }

  type Bar = 'header' | 'cookie bar';
  type Seen = { cover: Cover | 'away'; bar: Bar };

  type Outcome =
    | { kind: 'covered'; name: string; cover: 'part' | 'hidden'; bar: Bar }
    | { kind: 'scrolled'; name: string; bar: Bar }
    | { kind: 'seen'; name: string }
    | { kind: 'cookie' };

  let { mode, showPadding = false }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let scrollEl: HTMLDivElement | undefined = $state();
  let headEl: HTMLDivElement | undefined = $state();
  let cookieEl: HTMLDivElement | undefined = $state();

  let cookie = $state(true);
  let moves = $state(0);
  let hidden = $state(0);
  let outcome = $state<Outcome | null>(null);
  const NOWHERE = 'Not in this page';
  let where = $state(NOWHERE);
  let whereCovered = $state(false);
  let statusText = $state('');

  /** The control that last held focus in the page, so Previous and Next carry on from it. */
  let lastEl: HTMLElement | null = null;
  /** Where the page rested before focus moved, to tell a scroll the browser made from none. */
  let restTop = 0;
  let measuring = false;
  /** Focus the page moved itself, after Accept, which keeps the cookie result on show. */
  let quietMove = false;

  const padded = $derived(mode === 'padded');
  const prefix = $derived(`uf-${mode}`);

  const nameOf = (el: Element): string => (el instanceof HTMLElement && el.dataset.name) || 'This page';

  const hint = $derived.by((): { text: string; keys?: string; tone?: 'hit' | 'miss' } | null => {
    if (!outcome) return null;
    switch (outcome.kind) {
      case 'covered':
        return {
          text:
            outcome.cover === 'hidden'
              ? `Focus went to ${quoted(outcome.name)}, hidden under the ${outcome.bar}.`
              : `Focus went to ${quoted(outcome.name)}, partly under the ${outcome.bar}.`,
          tone: 'miss',
        };
      case 'scrolled':
        return { text: `${quoted(outcome.name)} scrolled into view, clear of the ${outcome.bar}.`, tone: 'hit' };
      case 'seen':
        return {
          text: `Focus went to ${quoted(outcome.name)}, in view.`,
          keys: outcome.name === 'Contact us' ? 'Press Tab to go down the page.' : undefined,
        };
      case 'cookie':
        return { text: 'Closed the cookie bar, so nothing covers the bottom of the page now.' };
    }
  });

  function focusables(): HTMLElement[] {
    return scrollEl ? [...scrollEl.querySelectorAll<HTMLElement>('a[href], button')] : [];
  }

  const inBar = (el: Element): boolean => !!headEl?.contains(el) || !!cookieEl?.contains(el);

  /** How much of `el` the sticky header and cookie bar leave in sight. */
  function seenOf(el: HTMLElement): Seen {
    if (!scrollEl || !headEl) return { cover: 'clear', bar: 'header' };
    if (inBar(el)) return { cover: 'clear', bar: 'header' };
    const r = el.getBoundingClientRect();
    const port = scrollEl.getBoundingClientRect();
    if (r.bottom <= port.top + 1 || r.top >= port.bottom - 1) return { cover: 'away', bar: 'header' };
    const top = headEl.getBoundingClientRect().bottom;
    const bottom = cookie && cookieEl ? cookieEl.getBoundingClientRect().top : port.bottom;
    const seen = Math.max(0, Math.min(r.bottom, bottom) - Math.max(r.top, top));
    const underHead = Math.max(0, Math.min(r.bottom, top) - r.top);
    const underCookie = Math.max(0, r.bottom - Math.max(r.top, bottom));
    const bar: Bar = underHead >= underCookie ? 'header' : 'cookie bar';
    return { cover: seen <= 1 ? 'hidden' : seen < r.height - 1 ? 'part' : 'clear', bar };
  }

  function readFocus() {
    const el = document.activeElement;
    if (!(el instanceof HTMLElement) || !scrollEl?.contains(el)) {
      where = NOWHERE;
      whereCovered = false;
      return;
    }
    const seen = seenOf(el);
    whereCovered = seen.cover === 'hidden' || seen.cover === 'part';
    where =
      seen.cover === 'hidden'
        ? 'Hidden'
        : seen.cover === 'part'
          ? 'Partly hidden'
          : seen.cover === 'away'
            ? 'Scrolled out of view'
            : 'In view';
  }

  function onFocusIn(e: FocusEvent) {
    const el = e.target;
    if (!(el instanceof HTMLElement)) return;
    lastEl = el;
    measuring = true;
    // The browser scrolls a newly focused control into view once focus has moved. Measure after that.
    requestAnimationFrame(() => {
      measuring = false;
      if (document.activeElement !== el || !scrollEl) return;
      const top = scrollEl.scrollTop;
      const scrolled = Math.abs(top - restTop) > 1;
      const down = top > restTop;
      restTop = top;
      if (quietMove) {
        quietMove = false;
        readFocus();
        return;
      }
      moves += 1;
      const seen = seenOf(el);
      const name = nameOf(el);
      if (seen.cover === 'hidden' || seen.cover === 'part') {
        hidden += 1;
        outcome = { kind: 'covered', name, cover: seen.cover, bar: seen.bar };
        if (stageEl) playTactile(stageEl, 'miss', 0.5);
      } else if (scrolled && padded && !inBar(el) && (cookie || !down)) {
        outcome = { kind: 'scrolled', name, bar: down ? 'cookie bar' : 'header' };
      } else {
        outcome = { kind: 'seen', name };
      }
      readFocus();
    });
  }

  function onFocusOut() {
    requestAnimationFrame(readFocus);
  }

  function onScroll() {
    if (measuring || !scrollEl) return;
    restTop = scrollEl.scrollTop;
    readFocus();
  }

  function step(by: 1 | -1) {
    const items = focusables();
    if (items.length === 0) return;
    const at = lastEl ? items.indexOf(lastEl) : -1;
    const next = at === -1 ? (by === 1 ? 0 : items.length - 1) : Math.min(items.length - 1, Math.max(0, at + by));
    // At either end the arrow puts focus back where it was, which is not a move.
    if (next === at) quietMove = true;
    items[next].focus();
  }

  /** A click or tap focuses what it lands on, which is in sight, so it is not counted as a move. */
  function onPointerDown(e: PointerEvent) {
    if (!(e.target instanceof Element) || !e.target.closest('a[href], button')) return;
    quietMove = true;
    requestAnimationFrame(() => requestAnimationFrame(() => (quietMove = false)));
  }

  function onLink(e: MouseEvent) {
    e.preventDefault();
    (e.currentTarget as HTMLElement).focus();
  }

  async function acceptCookies(e: MouseEvent) {
    playTactile(e.currentTarget as Element, 'panel-close', 0.45);
    cookie = false;
    outcome = { kind: 'cookie' };
    statusText = 'Cookie bar closed.';
    await tick();
    // The button that held focus is gone, so focus goes to the last link rather than the page.
    const links = focusables();
    quietMove = true;
    links[links.length - 1]?.focus();
  }

  onMount(() => {
    readFocus();
  });
</script>

<div class="uf" class:is-padded={padded}>
  <div class="uf-stage ui-well" bind:this={stageEl}>
    <div
      class="uf-scroll"
      class:is-padded={padded}
      class:has-cookie={cookie}
      bind:this={scrollEl}
      onfocusin={onFocusIn}
      onfocusout={onFocusOut}
      onscroll={onScroll}
      onpointerdown={onPointerDown}
    >
      <div class="uf-head" bind:this={headEl}>
        <span class="uf-brand">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 0 1 0-11M6.3 6.4a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.7.6-.7 1.1M8 11.2v.1" /></svg>
          Help
        </span>
        <a class="uf-contact" href={`#${prefix}-contact`} data-name="Contact us" onclick={onLink}>Contact us</a>
      </div>

      <h2 class="uf-title" id={`${prefix}-title`}>Billing</h2>
      <ul class="uf-list" aria-labelledby={`${prefix}-title`}>
        {#each ARTICLES as article (article.id)}
          <li>
            <a class="uf-link" href={`#${prefix}-${article.id}`} data-name={article.title} onclick={onLink}>
              <span class="uf-link-title">{article.title}</span>
              <span class="uf-link-line">{article.line}</span>
            </a>
          </li>
        {/each}
      </ul>

      {#if cookie}
        <div class="uf-cookie" bind:this={cookieEl}>
          <p>This site uses cookies.</p>
          <button type="button" class="ui-btn ui-btn-sm" data-name="Accept" onclick={acceptCookies}>Accept</button>
        </div>
      {/if}
    </div>

    {#if padded}
      <div class="uf-pad" class:is-on={showPadding} class:has-cookie={cookie} aria-hidden="true">
        <i class="uf-pad-top"></i>
        {#if cookie}<i class="uf-pad-bottom"></i>{/if}
      </div>
    {/if}
  </div>

  <div class="uf-row">
    <div class="ui-meter uf-meter">
      <span class="ui-meter-dot" class:is-lit={where !== NOWHERE}></span>
      <span class="ui-meter-label">Focus</span>
      <span class="uf-where" class:is-covered={whereCovered}>{where}</span>
    </div>
    <div class="uf-steps">
      <button type="button" class="ui-btn ui-btn-sm ui-btn-icon" aria-label="Move focus up" onclick={() => step(-1)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 12.5v-9M4 7.5l4-4 4 4" /></svg>
      </button>
      <button type="button" class="ui-btn ui-btn-sm ui-btn-icon" aria-label="Move focus down" onclick={() => step(1)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M4 8.5l4 4 4-4" /></svg>
      </button>
    </div>
  </div>

  <p class="ui-stats">
    <span class="ui-stat">Focus moves <span class="ui-count">{moves}</span></span>
    <span class="ui-stat">
      Hidden
      <span class="ui-count" class:is-ok={padded && moves > 0 && hidden === 0} class:is-error={hidden > 0}>{hidden}</span>
    </span>
  </p>

  <p class="ui-hint" class:is-hit={hint?.tone === 'hit'} class:is-miss={hint?.tone === 'miss'}>
    {#if hint}
      <span>
        {hint.text}
        {#if hint.keys}<span class="ui-hint-pointer">{hint.keys}</span>{/if}
      </span>
    {:else}
      <span class="ui-hint-pointer">Press Tab down through the links, then Shift+Tab back up.</span>
      <span class="ui-hint-touch">Tap the down arrow to move focus down the page, then the up arrow.</span>
    {/if}
  </p>

  <p class="vh" aria-live="polite">{statusText}</p>
</div>

<style>
  .uf {
    --uf-head: 48px;
    --uf-cookie: 56px;
    --uf-gap: 8px;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .uf-stage {
    position: relative;
    flex: none;
    height: 280px;
    overflow: hidden;
  }

  .uf-scroll {
    --uf-thumb: color-mix(in srgb, var(--ui-ink) 28%, transparent);
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  /* The fix: the page keeps focus scrolling clear of its sticky bars, with a gap for the ring. */
  .uf-scroll.is-padded {
    scroll-padding-top: calc(var(--uf-head) + var(--uf-gap));
    scroll-padding-bottom: var(--uf-gap);
  }

  .uf-scroll.is-padded.has-cookie {
    scroll-padding-bottom: calc(var(--uf-cookie) + var(--uf-gap));
  }

  @supports not selector(::-webkit-scrollbar) {
    .uf-scroll {
      scrollbar-width: thin;
      scrollbar-color: var(--uf-thumb) transparent;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .uf-scroll::-webkit-scrollbar {
      width: 10px;
    }

    .uf-scroll::-webkit-scrollbar-thumb {
      border: 3px solid transparent;
      border-radius: var(--r-pill);
      background: var(--uf-thumb) padding-box;
    }
  }

  .uf-head {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    height: var(--uf-head);
    padding: 0 6px 0 14px;
    border-bottom: 1px solid var(--ui-line);
    background: var(--ui-surface);
  }

  .uf-brand {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .uf-brand svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .uf-contact {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 10px;
    border-radius: var(--r-control);
    color: var(--ui-accent);
    font-size: var(--fs-small);
    font-weight: 500;
    text-decoration: none;
  }

  .uf-title {
    margin: 0;
    padding: 14px 14px 6px;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .uf-list {
    margin: 0;
    padding: 0 0 6px;
    list-style: none;
  }

  .uf-list li + li {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .uf-link {
    display: grid;
    gap: 2px;
    align-content: center;
    min-height: 56px;
    padding: 0 14px;
    color: var(--ui-ink);
    text-decoration: none;
  }

  .uf-link-title {
    color: var(--ui-accent);
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .uf-link-line {
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    line-height: 1.2;
  }

  @media (hover: hover) {
    .uf-link:hover .uf-link-title,
    .uf-contact:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }

  /* A ring however focus arrived: browsers draw none after a click, and the arrows focus from a click. */
  .uf-scroll :focus {
    outline: 3px solid var(--ui-accent-vivid);
    outline-offset: -3px;
  }

  .uf-link:focus {
    border-radius: var(--r-control);
  }

  .uf-cookie {
    position: sticky;
    bottom: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: var(--s-3);
    min-height: var(--uf-cookie);
    padding: 0 8px 0 14px;
    border-top: 1px solid var(--ui-line);
    background: var(--ui-sunken);
  }

  .uf-cookie p {
    flex: 1;
    margin: 0;
    color: var(--ui-ink);
    font-size: var(--fs-micro);
    line-height: 1.3;
  }

  .uf-cookie .ui-btn {
    flex: none;
  }

  .uf-pad {
    position: absolute;
    inset: 0;
    z-index: 3;
    pointer-events: none;
    opacity: 0;
    transition: opacity var(--t-quick) ease;
  }

  .uf-pad.is-on {
    opacity: 1;
  }

  .uf-pad i {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 1px dashed var(--ui-accent-vivid);
  }

  .uf-pad-top {
    top: calc(var(--uf-head) + var(--uf-gap));
  }

  .uf-pad-bottom {
    bottom: calc(var(--uf-cookie) + var(--uf-gap));
  }

  .uf-row {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-width: 0;
  }

  .uf-meter {
    flex: 1;
    min-width: 0;
  }

  .uf-where {
    min-width: 0;
    overflow: hidden;
    color: var(--ui-ink);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .uf-where.is-covered {
    color: var(--ui-error);
  }

  .uf-steps {
    flex: none;
    display: flex;
    gap: 12px;
  }

  .uf-steps .ui-btn {
    touch-action: manipulation;
  }

  @media (prefers-reduced-motion: reduce) {
    .uf-pad {
      transition: none;
    }
  }
</style>
