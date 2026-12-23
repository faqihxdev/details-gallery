<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { CURRENT, FIRST_CONTENT, MENU_COUNT, SIDE_LINKS, TOP_LINKS, quoted } from './links';

  interface Props {
    mode: 'plain' | 'skip';
  }

  type Outcome =
    | { kind: 'menu'; name: string; n: number }
    | { kind: 'offer' }
    | { kind: 'skipped' }
    | { kind: 'reached'; tabs: number; passed: number }
    | { kind: 'opened'; name: string }
    | { kind: 'stopped' }
    | { kind: 'below' };

  /** How focus moved when it was not a Tab press: a click, the skip link, or the Tab and Enter under the page. */
  type Move = 'pointer' | 'skip' | 'enter' | 'button';

  let { mode }: Props = $props();

  const skip = $derived(mode === 'skip');
  const prefix = $derived(`sl-${mode}`);

  let pageEl: HTMLDivElement | undefined = $state();
  let targetEl: HTMLHeadingElement | undefined = $state();

  let tabs = $state(0);
  let passed = $state(0);
  let reached = $state(false);
  /** True while the run is counted: it began at the first stop, from above. */
  let counting = $state(false);
  /** A click or tap moved focus in this run, so it is no longer counted. */
  let stopped = false;
  /** The Tab press on which each stop was first reached, drawn on the stop as its path. */
  let visits = $state<Record<string, number>>({});
  let outcome = $state<Outcome | null>(null);
  const NOWHERE = 'Not in this page';
  let where = $state(NOWHERE);
  let statusText = $state('');

  /** The stop that last held focus, so the on-screen Tab and Enter carry on from it. */
  let lastEl: HTMLElement | null = null;
  let moveBy: Move | null = null;

  const links = (n: number): string => `${n} menu ${n === 1 ? 'link' : 'links'}`;

  const hint = $derived.by(
    (): { text: string; touchText?: string; keys?: [string, string]; tone?: 'hit' | 'miss' } | null => {
      if (!outcome) return null;
      switch (outcome.kind) {
        case 'menu':
          return {
            text: `Focus is on ${quoted(outcome.name)}, menu link ${outcome.n} of ${MENU_COUNT}.`,
            keys: ['Keep pressing Tab.', 'Keep tapping Tab.'],
          };
        case 'offer':
          return {
            text: 'Skip to content appeared on the first Tab.',
            keys: ['Press Enter to use it.', 'Tap Enter to use it.'],
          };
        case 'skipped':
          return {
            text: `Skipped all ${MENU_COUNT} menu links. Focus is on the lesson’s heading.`,
            keys: ['Press Tab once more.', 'Tap Tab once more.'],
            tone: 'hit',
          };
        case 'reached':
          return outcome.passed === 0
            ? {
                text: `Reached ${quoted(FIRST_CONTENT)} on Tab press ${outcome.tabs}, past every menu link.`,
                tone: 'hit',
              }
            : {
                text: `Reached ${quoted(FIRST_CONTENT)} on Tab press ${outcome.tabs}, after ${links(outcome.passed)}.`,
                tone: 'miss',
              };
        case 'opened':
          return {
            text: `${quoted(outcome.name)} would open another page, where the count starts again.`,
            keys: ['Press Tab to go on.', 'Tap Tab to go on.'],
          };
        case 'stopped':
          return {
            text: 'Clicked into the page, so the count stopped. Tab in from above the page, or reset both, to count again.',
            touchText: 'Tapped into the page, so the count stopped. Reset both to count again.',
          };
        case 'below':
          return { text: 'Came in below the first link, so the count waits. Tab in from above the page to count.' };
      }
    },
  );

  function stops(): HTMLElement[] {
    return pageEl ? [...pageEl.querySelectorAll<HTMLElement>('a[href]')] : [];
  }

  const nameOf = (el: Element): string => (el instanceof HTMLElement && el.dataset.name) || 'This page';

  function newRun() {
    tabs = 0;
    passed = 0;
    reached = false;
    counting = false;
    stopped = false;
    visits = {};
    outcome = null;
    statusText = '';
  }

  /** Clears the live region first, so the same words said again are announced again. */
  async function announce(text: string) {
    statusText = '';
    await tick();
    statusText = text;
  }

  function onFocusIn(e: FocusEvent) {
    const el = e.target;
    if (!(el instanceof HTMLElement)) return;
    const how = moveBy;
    moveBy = null;
    // Tab and Enter under the page and the skip link move focus within the run; anything else
    // that brings focus in from beyond the page starts a new one.
    const from = e.relatedTarget;
    const fromOutside = (how === null || how === 'pointer') && !(from instanceof Node && pageEl?.contains(from));
    if (fromOutside) newRun();
    lastEl = el;
    where = nameOf(el);

    if (how === 'enter') return;
    if (how === 'skip') {
      outcome = { kind: 'skipped' };
      announce('Skipped to the lesson.');
      return;
    }
    if (how === 'pointer') {
      if (!reached) outcome = { kind: 'stopped' };
      stopped = true;
      counting = false;
      return;
    }

    // A Tab press, by key or by the Tab under the page. A run counts from the first stop.
    if (stopped || reached) return;
    if (!counting) {
      counting = stops()[0] === el;
      if (!counting) {
        outcome = { kind: 'below' };
        return;
      }
    }

    tabs += 1;
    const id = el.dataset.stop ?? '';
    const first = !(id in visits);
    if (first) visits = { ...visits, [id]: tabs };

    if (el.dataset.zone === 'menu') {
      if (first) passed += 1;
      outcome = { kind: 'menu', name: nameOf(el), n: Number(el.dataset.n) };
    } else if (id === 'skip') {
      outcome = { kind: 'offer' };
    } else if (nameOf(el) === FIRST_CONTENT) {
      reached = true;
      outcome = { kind: 'reached', tabs, passed };
      announce(`Reached ${FIRST_CONTENT} in ${tabs} Tab ${tabs === 1 ? 'press' : 'presses'}.`);
    }
  }

  function onFocusOut(e: FocusEvent) {
    const to = e.relatedTarget;
    if (to instanceof Node && pageEl?.contains(to)) return;
    where = NOWHERE;
  }

  /** A click or tap focuses what it lands on, which is not a Tab press. */
  function onPointerDown(e: PointerEvent) {
    if (!(e.target instanceof Element) || !e.target.closest('a[href], [tabindex]')) return;
    moveBy = 'pointer';
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (moveBy === 'pointer') moveBy = null;
      }),
    );
  }

  function onLink(e: MouseEvent) {
    e.preventDefault();
    const el = e.currentTarget as HTMLElement;
    el.focus();
    if (counting && !reached && el.dataset.zone === 'menu') outcome = { kind: 'opened', name: nameOf(el) };
  }

  /** The fix: the link moves focus itself to the lesson, so the next Tab starts from there. */
  function onSkip(e: MouseEvent) {
    e.preventDefault();
    if (!targetEl) return;
    playTactile(e.currentTarget as Element, 'drop', 0.4);
    moveBy = 'skip';
    targetEl.focus();
  }

  /** Moves focus to the next stop in the page; past the last one it starts again at the top. */
  function pressTab() {
    const items = stops();
    if (items.length === 0) return;
    const inPage = lastEl && pageEl?.contains(lastEl) ? lastEl : null;
    const after = inPage
      ? items.find((item) => inPage.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING)
      : undefined;
    if (!after) newRun();
    moveBy = 'button';
    (after ?? items[0]).focus();
  }

  function pressEnter() {
    if (!lastEl || !pageEl?.contains(lastEl) || !lastEl.matches('a[href]')) return;
    moveBy = 'enter';
    lastEl.click();
  }
</script>

<div class="sl" class:is-skip={skip}>
  <div class="sl-stage ui-well">
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="sl-page"
      bind:this={pageEl}
      onfocusin={onFocusIn}
      onfocusout={onFocusOut}
      onpointerdown={onPointerDown}
    >
      {#if skip}
        <a class="sl-skip" href={`#${prefix}-main`} data-stop="skip" data-name="Skip to content" onclick={onSkip}>
          Skip to content
          {#if visits.skip}<span class="sl-badge" aria-hidden="true">{visits.skip}</span>{/if}
        </a>
      {/if}

      <div class="sl-head">
        <a class="sl-brand" href={`#${prefix}-home`} data-stop="home" data-name="Learn" data-zone="menu" data-n="1" onclick={onLink}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 6 8 3l6.5 3L8 9ZM4.2 7.3v3.2C5.4 11.6 6.6 12.2 8 12.2s2.6-.6 3.8-1.7V7.3M14.5 6v3.6" /></svg>
          Learn
          {#if visits.home}<span class="sl-badge" aria-hidden="true">{visits.home}</span>{/if}
        </a>
        <ul class="sl-top">
          {#each TOP_LINKS as link, i (link.id)}
            <li>
              <a href={`#${prefix}-${link.id}`} data-stop={link.id} data-name={link.name} data-zone="menu" data-n={i + 2} onclick={onLink}>
                {link.name}
                {#if visits[link.id]}<span class="sl-badge" aria-hidden="true">{visits[link.id]}</span>{/if}
              </a>
            </li>
          {/each}
        </ul>
      </div>

      <div class="sl-body">
        <ul class="sl-side" aria-label="Course">
          {#each SIDE_LINKS as link, i (link.id)}
            <li>
              <a
                href={`#${prefix}-${link.id}`}
                data-stop={link.id}
                data-name={link.name}
                data-zone="menu"
                data-n={i + 2 + TOP_LINKS.length}
                aria-current={link.id === CURRENT ? 'page' : undefined}
                onclick={onLink}
              >
                {link.name}
                {#if visits[link.id]}<span class="sl-badge" aria-hidden="true">{visits[link.id]}</span>{/if}
              </a>
            </li>
          {/each}
        </ul>

        <div class="sl-main">
          <h2 class="sl-title" id={`${prefix}-main`} tabindex="-1" bind:this={targetEl} data-name="Loops heading">Loops</h2>
          <p class="sl-line">Repeat a step for every item in a list.</p>
          <a class="sl-start" href={`#${prefix}-start`} data-stop="start" data-name={FIRST_CONTENT} onclick={onLink}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5v9l7-4.5Z" /></svg>
            {FIRST_CONTENT}
            {#if visits.start}<span class="sl-badge" aria-hidden="true">{visits.start}</span>{/if}
          </a>
          <a class="sl-notes" href={`#${prefix}-notes`} data-stop="notes" data-name="Download notes" onclick={onLink}>Download notes</a>
        </div>
      </div>
    </div>
  </div>

  <div class="sl-row">
    <div class="ui-meter sl-meter">
      <span class="ui-meter-dot" class:is-lit={where !== NOWHERE}></span>
      <span class="ui-meter-label">Focus</span>
      <span class="sl-where">{where}</span>
    </div>
    <div class="sl-keys">
      <button type="button" class="ui-btn ui-btn-sm" aria-label="Press Tab" onclick={pressTab}>
        Tab
      </button>
      <button type="button" class="ui-btn ui-btn-sm" aria-label="Press Enter" onclick={pressEnter}>
        Enter
      </button>
    </div>
  </div>

  <p class="ui-stats">
    <span class="ui-stat">
      Tab presses
      <span class="ui-count" class:is-ok={reached && passed === 0} class:is-error={reached && passed > 0}>{tabs}</span>
    </span>
    <span class="ui-stat">
      Menu links passed
      <span class="ui-count" class:is-ok={reached && passed === 0} class:is-error={passed > 0}>{passed}</span>
    </span>
  </p>

  <p class="ui-hint" class:is-hit={hint?.tone === 'hit'} class:is-miss={hint?.tone === 'miss'}>
    {#if hint}
      <span>
        {#if hint.touchText}
          <span class="ui-hint-pointer">{hint.text}</span>
          <span class="ui-hint-touch">{hint.touchText}</span>
        {:else}
          {hint.text}
        {/if}
        {#if hint.keys}
          <span class="ui-hint-pointer">{hint.keys[0]}</span>
          <span class="ui-hint-touch">{hint.keys[1]}</span>
        {/if}
      </span>
    {:else}
      <span class="ui-hint-pointer">Press Tab until focus reaches {quoted(FIRST_CONTENT)}.</span>
      <span class="ui-hint-touch">Tap Tab under the page until focus reaches {quoted(FIRST_CONTENT)}.</span>
    {/if}
  </p>

  <p class="vh" aria-live="polite">{statusText}</p>
</div>

<style>
  .sl {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .sl-stage {
    position: relative;
    flex: none;
    overflow: hidden;
  }

  /* Inset by the well's 1 px line, so the line still frames the page. */
  .sl-page {
    position: relative;
    margin: 1px;
    overflow: hidden;
    border-radius: calc(var(--r-well) - 1px);
    display: flex;
    flex-direction: column;
    background: var(--ui-surface);
  }

  .sl-page a {
    position: relative;
    color: var(--ui-ink);
    text-decoration: none;
  }

  /* Hidden above the page until it takes focus, then laid over the header. */
  .sl-skip {
    position: absolute !important;
    top: 6px;
    left: 6px;
    z-index: 3;
    display: inline-flex;
    align-items: center;
    min-height: 32px;
    padding: 0 12px;
    border-radius: var(--r-control);
    background: var(--ui-accent);
    color: #fff !important;
    font-size: var(--fs-small);
    font-weight: 600;
    white-space: nowrap;
    transform: translateY(calc(-100% - 24px));
    transition: transform var(--t-quick) ease;
  }

  .sl-skip:focus {
    transform: none;
  }

  .sl-head {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 44px;
    padding: 0 6px 0 8px;
    border-bottom: 1px solid var(--ui-line);
  }

  .sl-brand {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 30px;
    padding: 0 6px;
    border-radius: var(--r-control);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .sl-brand svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .sl-top {
    display: flex;
    gap: 2px;
    margin: 0 0 0 auto;
    padding: 0;
    list-style: none;
  }

  .sl-top a {
    display: inline-flex;
    align-items: center;
    min-height: 30px;
    padding: 0 7px;
    border-radius: var(--r-control);
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-weight: 500;
    white-space: nowrap;
  }

  .sl-body {
    display: flex;
    min-width: 0;
  }

  .sl-side {
    flex: none;
    width: 96px;
    margin: 0;
    padding: 6px 4px 8px;
    border-right: 1px solid var(--ui-line);
    list-style: none;
  }

  .sl-side a {
    display: flex;
    align-items: center;
    min-height: 26px;
    padding: 0 8px;
    border-radius: var(--r-control);
    color: var(--ui-muted);
    font-size: var(--fs-micro);
  }

  .sl-side a[aria-current='page'] {
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
    font-weight: 600;
  }

  .sl-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    min-width: 0;
    padding: 12px 12px 14px;
  }

  .sl-title {
    margin: 0;
    padding: 0 4px;
    border-radius: var(--r-control);
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .sl-line {
    margin: 0;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    line-height: 1.35;
  }

  .sl-start {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    margin-top: 2px;
    padding: 0 12px 0 10px;
    border-radius: var(--r-control);
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink) !important;
    font-size: var(--fs-small);
    font-weight: 600;
  }

  .sl-start svg {
    width: 14px;
    height: 14px;
    fill: currentColor;
  }

  .sl-notes {
    display: inline-flex;
    align-items: center;
    min-height: 28px;
    padding: 0 4px;
    border-radius: var(--r-control);
    color: var(--ui-accent) !important;
    font-size: var(--fs-micro);
    font-weight: 500;
  }

  @media (hover: hover) {
    .sl-page a:not(.sl-skip, .sl-start):hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }

  /* A ring however focus arrived: browsers draw none after a click, and the Tab button focuses from a click. */
  .sl-page :focus {
    outline: 3px solid var(--ui-accent);
    outline-offset: -1px;
  }

  .sl-skip:focus {
    outline-offset: 2px;
  }

  /* The path: the Tab press on which focus first reached each stop. */
  .sl-badge {
    position: absolute;
    top: -5px;
    right: -5px;
    z-index: 2;
    display: grid;
    place-items: center;
    min-width: 17px;
    height: 17px;
    padding: 0 4px;
    border-radius: var(--r-pill);
    background: var(--ui-ink);
    box-shadow: 0 0 0 2px var(--ui-surface);
    color: var(--ui-surface);
    font-size: 10px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    pointer-events: none;
  }

  .sl-side .sl-badge {
    top: 50%;
    right: 4px;
    translate: 0 -50%;
  }

  .is-skip .sl-start .sl-badge,
  .is-skip .sl-skip .sl-badge {
    background: var(--ui-accent);
    color: #fff;
  }

  .is-skip .sl-skip .sl-badge {
    box-shadow: 0 0 0 2px #fff;
  }

  .sl-row {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-width: 0;
  }

  .sl-meter {
    flex: 1;
    min-width: 0;
  }

  .sl-where {
    min-width: 0;
    overflow: hidden;
    color: var(--ui-ink);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .sl-keys {
    flex: none;
    display: flex;
    gap: 8px;
  }

  .sl-keys .ui-btn {
    touch-action: manipulation;
  }

  @media (prefers-reduced-motion: reduce) {
    .sl-skip {
      transition: none;
    }
  }
</style>
