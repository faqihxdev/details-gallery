<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { MARK_MS, MESSAGES } from './messages';

  interface Props {
    mode: 'reset' | 'remember';
    showState?: boolean;
  }

  type Outcome = 'kept' | 'lost' | 'same';

  let { mode, showState = false }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let listEl: HTMLUListElement | undefined = $state();
  let backEl: HTMLButtonElement | undefined = $state();

  let openIndex = $state<number | null>(null);
  let tabStop = $state(0);
  let markedIndex = $state<number | null>(null);
  let offset = $state(0);
  let range = $state(0);
  let returns = $state(0);
  let rowsLost = $state(0);
  let outcome = $state<Outcome | null>(null);
  let leftRow = $state(1);
  let leftDepth = $state(0);
  let statusText = $state('');
  let hasMoved = $state(false);

  let rowHeight = 0;
  let markTimer = 0;

  const remembers = $derived(mode === 'remember');
  const opened = $derived(openIndex === null ? null : MESSAGES[openIndex]);
  const fill = $derived(range > 0 ? Math.min(1, offset / range) : 0);
  const memory = $derived(
    openIndex !== null ? 'Saved' : markedIndex !== null ? 'Restored' : 'Scroll',
  );

  const rowEl = (index: number) => listEl?.querySelectorAll<HTMLButtonElement>('.sm-row')[index];
  const rows = (count: number) => (count === 1 ? '1\u00a0row' : `${count}\u00a0rows`);

  $effect(() => {
    const el = listEl;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      range = Math.max(0, el.scrollHeight - el.clientHeight);
    });
    observer.observe(el);
    return () => observer.disconnect();
  });

  function onScroll() {
    if (!listEl) return;
    offset = listEl.scrollTop;
    range = Math.max(0, listEl.scrollHeight - listEl.clientHeight);
  }

  async function open(index: number) {
    if (!listEl || openIndex !== null) return;
    offset = listEl.scrollTop;
    rowHeight = listEl.scrollHeight / MESSAGES.length;

    clearTimeout(markTimer);
    markedIndex = null;
    outcome = null;
    hasMoved = true;
    openIndex = index;
    statusText = `Opened message ${index + 1} of ${MESSAGES.length}: ${MESSAGES[index].subject}.`;

    await tick();
    backEl?.focus();
    if (stageEl) playTactile(stageEl, 'panel-open', 0.45);
  }

  async function back() {
    if (openIndex === null) return;
    const index = openIndex;
    const saved = offset;
    const depth = rowHeight > 0 ? Math.round(saved / rowHeight) : 0;

    leftRow = index + 1;
    leftDepth = depth;
    returns += 1;
    openIndex = null;

    if (remembers) {
      tabStop = index;
      outcome = 'kept';
      statusText = `Back at message ${index + 1} of ${MESSAGES.length}, where you left.`;
    } else {
      tabStop = 0;
      offset = 0;
      rowsLost += depth;
      outcome = depth > 0 ? 'lost' : 'same';
      statusText =
        depth > 0
          ? `Back at the top of the list. Your place was ${rows(depth)} down.`
          : 'Back at the top of the list.';
    }

    await tick();
    if (!listEl) return;

    if (remembers) {
      listEl.scrollTop = saved;
      markedIndex = index;
      markTimer = window.setTimeout(() => (markedIndex = null), MARK_MS);
    }
    rowEl(tabStop)?.focus({ preventScroll: true });

    if (!stageEl) return;
    if (outcome === 'kept') playTactile(stageEl, 'select');
    else if (outcome === 'lost') playTactile(stageEl, 'miss', 0.9);
  }

  function onRowKeydown(e: KeyboardEvent, index: number) {
    const last = MESSAGES.length - 1;
    let next: number;
    if (e.key === 'ArrowDown') next = Math.min(last, index + 1);
    else if (e.key === 'ArrowUp') next = Math.max(0, index - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    else {
      blockHeldEnter(e);
      return;
    }
    e.preventDefault();
    rowEl(next)?.focus();
  }

  // Opening moves focus to Back and going back moves it to a row, so a held Enter
  // would otherwise flip between the two views for as long as it repeats.
  function blockHeldEnter(e: KeyboardEvent) {
    if (e.repeat && e.key === 'Enter') e.preventDefault();
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented || openIndex === null) return;
    if (!stageEl?.contains(document.activeElement)) return;
    e.preventDefault();
    void back();
  }

  onDestroy(() => {
    clearTimeout(markTimer);
  });
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div class="sm-stage ui-well" class:has-moved={hasMoved} bind:this={stageEl}>
  {#if opened}
    <article class="sm-view sm-detail" aria-label={`Message from ${opened.from}`} tabindex="-1">
      <div class="sm-bar sm-bar-detail">
        <button
          type="button"
          class="ui-btn ui-btn-sm sm-back"
          aria-keyshortcuts="Escape"
          bind:this={backEl}
          onkeydown={blockHeldEnter}
          onclick={back}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M9.75 3.5 5.25 8l4.5 4.5" />
          </svg>
          Back
        </button>
        <span class="sm-bar-note">{(openIndex ?? 0) + 1} of {MESSAGES.length}</span>
      </div>
      <div class="sm-detail-body sm-scroll">
        <p class="sm-detail-subject">{opened.subject}</p>
        <p class="sm-detail-from">{opened.from} · {opened.when}</p>
        <p class="sm-detail-text">{opened.body}</p>
      </div>
    </article>
  {:else}
    <div class="sm-view sm-inbox">
      <div class="sm-bar">
        <span class="sm-bar-title">Inbox</span>
        <span class="sm-bar-note">{MESSAGES.length} messages</span>
      </div>
      <ul class="sm-list sm-scroll" aria-label="Inbox" bind:this={listEl} onscroll={onScroll}>
        {#each MESSAGES as message, index (message.id)}
          <li class="sm-item">
            <button
              type="button"
              class="sm-row"
              class:is-marked={markedIndex === index}
              tabindex={tabStop === index ? 0 : -1}
              onfocus={() => (tabStop = index)}
              onkeydown={(e) => onRowKeydown(e, index)}
              onclick={() => open(index)}
            >
              <span class="sm-row-text">
                <span class="sm-row-from">{message.from}</span>
                <span class="sm-row-subject">{message.subject}</span>
              </span>
              <span class="sm-row-when">{message.when}</span>
            </button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  <p class="vh" role="status">{statusText}</p>
</div>

{#if remembers}
  <div class="ui-meter sm-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={memory !== 'Scroll'}></span>
    <span class="ui-meter-label">{memory}</span>
    <span class="ui-meter-track">
      <span class="ui-meter-fill" style:transform={`scaleX(${fill.toFixed(4)})`}></span>
    </span>
    <span class="ui-meter-note">Offset</span>
    <span class="ui-meter-value">{Math.round(offset)} px</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Returns <span class="ui-count">{returns}</span></span>
  <span class="ui-stat">
    Rows lost
    <span class="ui-count" class:is-ok={remembers && returns > 0} class:is-error={rowsLost > 0}>
      {rowsLost}
    </span>
  </span>
</p>

<p
  class="ui-hint"
  class:is-hit={openIndex === null && outcome === 'kept'}
  class:is-miss={openIndex === null && outcome === 'lost'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {#if openIndex !== null}
    <span class="ui-hint-pointer">Press Back or Escape to return to the list.</span>
    <span class="ui-hint-touch">Press Back to return to the list.</span>
  {:else if outcome === 'kept'}
    Came back to row {leftRow}, exactly where you left.
  {:else if outcome === 'lost'}
    Came back at the top. Your place was {rows(leftDepth)} down.
  {:else if outcome === 'same'}
    Came back at the top, where you already were. Scroll down first.
  {:else}
    Scroll down, open a row, then go back.
  {/if}
</p>

<style>
  .sm-stage {
    position: relative;
    flex: 1 1 var(--sm-min);
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: var(--sm-min);
    padding: 1px;
    overflow: hidden;
    --sm-min: 262px;
  }

  /* On a framed mat the stage takes the height the card has left, so it can start lower. */
  @media (min-width: 720px) and (min-height: 600px) {
    .sm-stage {
      --sm-min: 236px;
    }
  }

  .sm-view {
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .has-moved .sm-view {
    animation: sm-enter var(--t-settle) var(--ease-settle) both;
  }

  .has-moved .sm-detail {
    --sm-from: 10px;
  }

  .sm-bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 48px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .sm-bar-detail {
    padding-left: var(--s-1);
  }

  .sm-bar-title {
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .sm-bar-note {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
  }

  .sm-back {
    padding: 0 var(--s-3) 0 var(--s-2);
  }

  .sm-list {
    flex: 1 1 0;
    min-height: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .sm-scroll {
    --sm-thumb: color-mix(in srgb, var(--ui-ink) 28%, transparent);
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  @supports not selector(::-webkit-scrollbar) {
    .sm-scroll {
      scrollbar-width: thin;
      scrollbar-color: var(--sm-thumb) transparent;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .sm-scroll::-webkit-scrollbar {
      width: 10px;
    }

    .sm-scroll::-webkit-scrollbar-thumb {
      border: 3px solid transparent;
      border-radius: var(--r-pill);
      background: var(--sm-thumb) padding-box;
    }

    .sm-scroll::-webkit-scrollbar-thumb:hover {
      background: color-mix(in srgb, var(--ui-ink) 46%, transparent) padding-box;
    }
  }

  .sm-item + .sm-item {
    border-top: 1px solid var(--ui-line);
  }

  .sm-row {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    width: 100%;
    height: 50px;
    padding: 0 var(--s-3) 0 14px;
    border: 0;
    background: transparent;
    color: var(--ui-ink);
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color 600ms ease,
      box-shadow 600ms ease;
  }

  .sm-row:focus-visible {
    outline-offset: -2px;
    border-radius: 0;
  }

  .sm-item:last-child .sm-row:focus-visible {
    border-bottom-left-radius: calc(var(--r-well) - 1px);
    border-bottom-right-radius: calc(var(--r-well) - 1px);
  }

  @media (hover: hover) and (pointer: fine) {
    .sm-row:hover {
      background: var(--ui-surface);
      transition-duration: var(--t-quick);
    }
  }

  .sm-row:active {
    background: var(--ui-surface);
    transition-duration: var(--t-press);
  }

  .sm-row.is-marked {
    background: var(--ui-accent-soft);
    box-shadow: inset 3px 0 0 var(--ui-accent-vivid);
    transition-duration: 0s;
  }

  .sm-row-text {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 0;
  }

  .sm-row-from,
  .sm-row-subject {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .sm-row-from {
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .sm-row-subject {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    line-height: 1.2;
  }

  .sm-row-when {
    flex: none;
    align-self: flex-start;
    margin-top: 9px;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
  }

  .sm-detail-body {
    flex: 1 1 0;
    display: grid;
    align-content: start;
    gap: var(--s-1);
    min-height: 0;
    padding: 14px;
  }

  .sm-detail-subject {
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.014em;
  }

  .sm-detail-from {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    line-height: 1.3;
  }

  .sm-detail-text {
    margin-top: var(--s-2);
    font-size: var(--fs-small);
    line-height: 1.5;
    text-wrap: pretty;
  }

  .sm-meter .ui-meter-label {
    min-width: 4.4em;
  }

  .sm-meter .ui-meter-value {
    min-width: 7ch;
    text-align: right;
  }

  @keyframes sm-enter {
    from {
      opacity: 0;
      transform: translateX(var(--sm-from, -10px));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .has-moved .sm-view {
      animation: none;
    }

    .sm-row {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .sm-row.is-marked {
      border-left: 3px solid Highlight;
    }
  }
</style>
