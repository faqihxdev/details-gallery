<script lang="ts">
  import { onDestroy } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { ASKED, FACTS, PAGE, QUESTIONS } from './questions';

  interface Props {
    /** native: the browser's own exclusive details. steady: the page scrolls with the header just pressed. */
    mode: 'native' | 'steady';
    showHold?: boolean;
    /** Someone has pressed, scrolled or tabbed into the page. */
    onuse?: () => void;
  }

  let { mode, showHold = true, onuse }: Props = $props();

  const steady = $derived(mode === 'steady');
  const name = $props.id();

  /** How much of the first answer shows above the second question at the start. */
  const TAIL = 64;
  const SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'];

  let pageEl: HTMLDivElement | undefined = $state();
  let listEl: HTMLDivElement | undefined = $state();

  /** The sections are opening and closing. */
  let moving = $state(false);
  let moved = $state(0);
  let closed = $state(0);
  let scrolled = $state(0);
  let spot = $state<{ top: number; height: number }>();
  let result = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });

  let touched = false;
  let frame = 0;
  /** Where the page came to rest after the last press. */
  let rest = 0;

  const topOf = (el: Element) => el.getBoundingClientRect().top - (pageEl?.getBoundingClientRect().top ?? 0);

  /** Opens as if the first answer has just been read, until someone uses the page. */
  function start() {
    const second = listEl?.children[1] as HTMLElement | undefined;
    if (touched || !pageEl || !second) return;
    // offsetTop, because the card is still turned and scaled while it is dealt.
    pageEl.scrollTo({ top: second.offsetTop - TAIL, behavior: 'instant' });
  }

  $effect(() => {
    if (!pageEl || !listEl) return;
    const observer = new ResizeObserver(start);
    observer.observe(pageEl);
    observer.observe(listEl);
    return () => observer.disconnect();
  });

  function onPress(header: HTMLElement, index: number) {
    const page = pageEl;
    const list = listEl;
    const section = header.parentElement as HTMLDetailsElement;
    if (!page || !list) return;
    cancelAnimationFrame(frame);
    touched = true;

    const before = topOf(header);
    const from = page.scrollTop;
    const opening = !section.open;
    /** Everything in the list above the header, sections still on the move included. */
    const above = () => topOf(header) - topOf(list);
    const aboveBefore = above();

    spot = { top: before, height: header.offsetHeight };
    moving = true;
    result = { text: '' };
    playTactile(header, 'select', 0.7);

    // The section toggles after this handler. The first frame runs once it has, before anything is drawn.
    const settle = () => {
      if (steady) page.scrollTo({ top: page.scrollTop + topOf(header) - before, behavior: 'instant' });
      if (list.getAnimations({ subtree: true }).some((animation) => animation.playState === 'running')) {
        frame = requestAnimationFrame(settle);
        return;
      }
      moving = false;
      rest = page.scrollTop;
      moved = Math.round(Math.abs(topOf(header) - before));
      closed = Math.max(0, Math.round(aboveBefore - above()));
      scrolled = Math.round(Math.abs(from - page.scrollTop));
      tell(QUESTIONS[index].title, opening, page.scrollTop <= 0, topOf(header) + header.offsetHeight <= 0);
      if (moved && !steady) playTactile(header, 'miss', 0.7);
    };
    frame = requestAnimationFrame(settle);
  }

  function tell(title: string, opening: boolean, atTop: boolean, gone: boolean) {
    const by = moved;
    if (!opening) result = { text: `Closed “${title}”` };
    else if (!closed) result = { text: `Opened “${title}” Nothing above it closed, so nothing moved.` };
    else if (!by) result = { text: `“${title}” stayed where you pressed it.`, tone: 'hit' };
    else if (steady && atTop) result = { text: `“${title}” moved ${by} px, because the page reached its top.` };
    else result = { text: `“${title}” moved ${by} px up${gone ? ', out of view' : ''}.`, tone: 'miss' };
  }

  function use() {
    touched = true;
    onuse?.();
  }

  /** The page is the reader's to scroll. Their own scroll is not the accordion's doing, so nothing is measured. */
  function onReader() {
    use();
    spot = undefined;
    if (!moving) return;
    cancelAnimationFrame(frame);
    moving = false;
    moved = closed = scrolled = 0;
    result = { text: steady ? 'You scrolled, so the page stopped following the question.' : 'You scrolled while the sections moved, so this press was not measured.' };
  }

  /** Any scroll after the page has come to rest leaves the box marking the wrong place. */
  function onScroll() {
    if (!moving && pageEl && Math.abs(pageEl.scrollTop - rest) > 1) spot = undefined;
  }

  export function press(index: number) {
    listEl?.children[index].querySelector('summary')?.click();
  }

  onDestroy(() => {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
  });
</script>

<div class="frame ui-well">
  <p class="bar">{PAGE}</p>
  <div class="view">
    <div
      class="page"
      role="region"
      aria-label={PAGE}
      bind:this={pageEl}
      onwheel={onReader}
      ontouchmove={onReader}
      onscroll={onScroll}
      onkeydown={(e) => SCROLL_KEYS.includes(e.key) && onReader()}
      onpointerdown={(e) => (e.target === pageEl ? onReader() : use())}
      onfocusin={use}
    >
      <dl class="facts">
        {#each FACTS as [term, fact] (term)}
          <div><dt>{term}</dt><dd>{fact}</dd></div>
        {/each}
      </dl>
      <div class="list" bind:this={listEl}>
        {#each QUESTIONS as { title, answer }, index (title)}
          <details {name} open={index === 0}>
            <summary onclick={(e) => onPress(e.currentTarget, index)}>
              {title}
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6.25 8 10.25l4-4" /></svg>
            </summary>
            <div class="answer">
              {#if 'groups' in answer}
                <p>{answer.intro}</p>
                {#each answer.groups as group (group.name)}
                  <p class="group">{group.name}</p>
                  <ul>
                    {#each group.items as item (item)}<li>{item}</li>{/each}
                  </ul>
                {/each}
              {:else}
                {#each answer as line (line)}<p>{line}</p>{/each}
              {/if}
            </div>
          </details>
        {/each}
      </div>
      <div class="foot">
        <p><b>Still not sure?</b></p>
        <p>Ask at the hut, or leave a note in the box by its door.</p>
      </div>
    </div>
    {#if spot && (!steady || showHold)}
      <i class="spot" aria-hidden="true" style:top={`${spot.top}px`} style:height={`${spot.height}px`}></i>
    {/if}
  </div>
</div>

{#if steady}
  <div class="ui-meter" class:is-off={!showHold}>
    <span class="ui-meter-dot" class:is-lit={moving || (closed > 0 && moved === 0)}></span>
    <span class="ui-meter-label">Page scrolled with it</span>
    <span class="ui-meter-value scrolled">{scrolled} px</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Closed above <span class="ui-count">{closed} px</span></span>
  <span class="ui-stat">
    Header moved
    <span class="ui-count" class:is-error={moved > 0 && !steady} class:is-ok={closed > 0 && moved === 0}>
      {moved} px
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={result.tone === 'hit'} class:is-miss={result.tone === 'miss'}>
  {result.text || `Open “${QUESTIONS[ASKED].title}” now that you have read the first answer.`}
</p>
<p class="vh" role="status">{result.text}</p>

<style>
  .frame {
    --sa-min: 262px;
    display: flex;
    flex: 1 1 var(--sa-min);
    flex-direction: column;
    min-width: 0;
    min-height: var(--sa-min);
    padding: 1px;
    overflow: hidden;
  }

  @media (min-width: 720px) and (min-height: 600px) {
    .frame {
      --sa-min: 236px;
    }
  }

  .bar {
    flex: none;
    padding: 9px 14px;
    border-bottom: 1px solid var(--ui-line);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .view {
    position: relative;
    flex: 1 1 0;
    min-height: 0;
    overflow: hidden;
  }

  .page {
    --sa-thumb: color-mix(in srgb, var(--ui-ink) 28%, transparent);
    position: absolute;
    inset: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    border-radius: 0 0 11px 11px;
    background: var(--ui-surface);
    font-size: var(--fs-small);
  }

  @supports not selector(::-webkit-scrollbar) {
    .page {
      scrollbar-width: thin;
      scrollbar-color: var(--sa-thumb) transparent;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .page::-webkit-scrollbar {
      width: 10px;
    }

    .page::-webkit-scrollbar-thumb {
      border: 3px solid transparent;
      border-radius: var(--r-pill);
      background: var(--sa-thumb) padding-box;
    }

    .page::-webkit-scrollbar-thumb:hover {
      background: color-mix(in srgb, var(--ui-ink) 46%, transparent) padding-box;
    }
  }

  .facts {
    display: grid;
    gap: 10px;
    padding: 14px 14px 20px;
  }

  .facts dt {
    color: var(--ui-muted);
    font-size: var(--fs-label);
  }

  .list {
    border-top: 1px solid var(--ui-line);
    interpolate-size: allow-keywords;
  }

  details {
    border-bottom: 1px solid var(--ui-line);
  }

  details::details-content {
    height: 0;
    overflow: clip;
    transition:
      height var(--t-settle) var(--ease-settle),
      content-visibility var(--t-settle) allow-discrete;
  }

  details[open]::details-content {
    height: auto;
  }

  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 44px;
    padding: 0 14px;
    font-weight: 600;
    letter-spacing: -0.012em;
    list-style: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary:focus-visible {
    outline-offset: -2px;
    border-radius: var(--r-chip);
  }

  @media (hover: hover) and (pointer: fine) {
    summary:hover {
      background: var(--ui-sunken);
    }
  }

  summary svg {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: var(--ui-muted);
    stroke-width: 1.65;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: transform var(--t-settle) var(--ease-settle);
  }

  details[open] summary {
    color: var(--ui-accent);
  }

  details[open] summary svg {
    stroke: currentColor;
    transform: rotate(180deg);
  }

  .answer {
    padding: 0 14px 14px;
    text-wrap: pretty;
  }

  .group {
    margin-top: 12px;
    font-weight: 600;
  }

  .answer ul {
    display: grid;
    gap: 4px;
    margin: 6px 0 0;
    padding-left: 18px;
    list-style: disc;
  }

  .answer li::marker {
    color: var(--ui-muted);
  }

  .foot {
    display: grid;
    gap: 6px;
    padding: 18px 14px 22px;
    color: var(--ui-muted);
  }

  .foot b {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .spot {
    position: absolute;
    inset-inline: 4px 12px;
    border: 1.5px dashed var(--ui-accent);
    border-radius: var(--r-chip);
    pointer-events: none;
  }

  .scrolled {
    margin-left: auto;
  }

  @media (prefers-reduced-motion: reduce) {
    details::details-content,
    summary svg {
      transition: none;
    }
  }
</style>
