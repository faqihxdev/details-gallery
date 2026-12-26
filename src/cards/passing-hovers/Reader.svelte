<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { GAP_PX, GRACE_MS, LINES, PAGES, REST_MS, REST_PX, TITLE, type PageId } from './article';

  interface Props {
    mode: 'enter' | 'rest';
    showPath?: boolean;
  }

  interface Point {
    x: number;
    y: number;
  }

  type Tone = 'hit' | 'miss' | null;
  /** What opened a preview. A pointer that only entered its link has not yet asked for it. */
  type Cause = 'entered' | 'rested' | 'focused' | 'tapped';

  /** How far apart in time the dots of the pointer's path are, so that their spacing shows its speed. */
  const DOT_MS = 40;
  /** About the last second of movement. A stop starts the path afresh. */
  const DOTS = 28;

  let { mode, showPath = false }: Props = $props();

  let readerEl: HTMLDivElement | undefined = $state();
  let saveEl: HTMLButtonElement | undefined = $state();
  let backEl: HTMLButtonElement | undefined = $state();
  let linkEls: Partial<Record<PageId, HTMLAnchorElement>> = $state({});

  let open = $state<PageId | null>(null);
  let place = $state<Point>({ x: 0, y: 0 });
  let page = $state<PageId | null>(null);
  let saved = $state(false);
  let previews = $state(0);
  let unasked = $state(0);
  let passes = $state(0);
  let hint = $state('');
  let tone = $state<Tone>(null);
  let said = $state('');
  let dots = $state.raw<Point[]>([]);
  let stop = $state.raw<Point | null>(null);
  let passed = $state.raw<PageId[]>([]);

  /** The link under the pointer, and whether the pointer has stopped on it. */
  let over: PageId | null = null;
  let rested = false;
  let anchor: Point | null = null;
  /** The link or preview the pointer is in. */
  let inside: PageId | null = null;
  /** Whether the open preview came from a pointer entering its link that has not stopped there yet. */
  let unproven = false;
  /** Whether the open preview came up for a pointer that crossed its link and went on. */
  let stray = false;
  /** Closed with Escape under the pointer, and kept closed until the pointer leaves its link. */
  let dismissed: PageId | null = null;
  /** Focus is going back to a link from its page, which is not a request for its preview. */
  let returning = false;
  let passedLast: PageId | null = null;
  let lastPointer = 'mouse';
  let lastDot = 0;
  let restTimer = 0;
  let closeTimer = 0;

  const waits = $derived(mode === 'rest');
  const uid = $derived(`ph-${mode}`);

  function report(text: string, next: Tone = null) {
    hint = text;
    tone = next;
  }

  function local({ x, y }: Point): Point {
    const box = readerEl!.getBoundingClientRect();
    return { x: x - box.left, y: y - box.top };
  }

  function show(id: PageId, cause: Cause) {
    clearTimeout(closeTimer);
    const link = linkEls[id]?.getBoundingClientRect();
    if (open === id || !link) return;
    place = local({ x: link.left, y: link.bottom + GAP_PX });
    open = id;
    previews += 1;
    unproven = cause === 'entered';
    stray = false;
    passedLast = null;
    if (readerEl) playTactile(readerEl, 'tip');
    if (cause === 'rested') report(`Opened ${PAGES[id].title} when the pointer stopped on it.`);
    else if (cause === 'focused') report(`Opened ${PAGES[id].title} on focus.`);
    else if (cause === 'tapped') report(`Opened ${PAGES[id].title} on a tap. Tap it again to go there.`);
  }

  function hide() {
    clearTimeout(closeTimer);
    open = null;
  }

  // ---------- Whether the pointer has stopped ----------

  function watch(id: PageId, at: Point) {
    anchor = at;
    clearTimeout(restTimer);
    restTimer = window.setTimeout(() => onRest(id, at), REST_MS);
  }

  function onRest(id: PageId, at: Point) {
    if (over !== id) return;
    rested = true;
    stop = local(at);
    dots = [];
    if (open === id) {
      if (unproven) report(`Opened ${PAGES[id].title} the moment the pointer reached it.`);
      unproven = false;
    } else if (waits && dismissed !== id) show(id, 'rested');
  }

  function onLinkEnter(e: PointerEvent, id: PageId) {
    if (e.pointerType === 'touch') return;
    over = id;
    rested = false;
    if (!waits) show(id, 'entered');
    watch(id, { x: e.clientX, y: e.clientY });
  }

  function onLinkMove(e: PointerEvent, id: PageId) {
    if (e.pointerType === 'touch' || over !== id || rested) return;
    if (anchor && Math.hypot(e.clientX - anchor.x, e.clientY - anchor.y) < REST_PX) return;
    watch(id, { x: e.clientX, y: e.clientY });
  }

  function onLinkLeave(e: PointerEvent, id: PageId) {
    if (e.pointerType === 'touch' || over !== id) return;
    clearTimeout(restTimer);
    over = null;
    anchor = null;
    if (dismissed === id) dismissed = null;
    if (rested) return;
    const { title } = PAGES[id];
    if (waits && open !== id) {
      passes += 1;
      passedLast = id;
      if (!passed.includes(id)) passed = [...passed, id];
      report(`Passed over ${title}, and nothing opened.`, 'hit');
    } else if (!waits && open === id && unproven) {
      unproven = false;
      stray = true;
      unasked += 1;
      report(`Opened ${title} for a pointer that was only passing.`, 'miss');
    }
  }

  // ---------- The link and its preview are one area, as in Hoverable popovers ----------

  function onAnchorEnter(e: PointerEvent, id: PageId) {
    if (e.pointerType === 'touch') return;
    inside = id;
    if (open === id) clearTimeout(closeTimer);
  }

  function onAnchorLeave(e: PointerEvent, id: PageId) {
    if (e.pointerType === 'touch') return;
    inside = null;
    if (open !== id || linkEls[id]?.matches(':focus-visible')) return;
    clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => open === id && hide(), GRACE_MS);
  }

  // Moving focus is deliberate, so a keyboard opens the preview at once.
  function onLinkFocus(id: PageId) {
    if (returning || !linkEls[id]?.matches(':focus-visible')) return;
    show(id, 'focused');
  }

  function onLinkBlur(id: PageId) {
    if (open === id && inside !== id) hide();
  }

  // A press on the preview leaves focus on its link, so the preview is still there for the click.
  function onReaderMouseDown(e: MouseEvent) {
    if (e.target instanceof Element && e.target.closest('.preview')) e.preventDefault();
  }

  function onLinkDown(e: PointerEvent) {
    lastPointer = e.pointerType;
  }

  // A finger never hovers, so its first tap on a link opens the preview and its second goes there.
  function onLinkClick(e: MouseEvent, id: PageId) {
    e.preventDefault();
    const tapped = lastPointer === 'touch' && e.detail !== 0;
    lastPointer = 'mouse';
    if (tapped && open !== id) show(id, 'tapped');
    else void go(id, e, false);
  }

  function onReaderClick(e: MouseEvent) {
    if (open && e.target instanceof Element && e.target.closest('.preview')) void go(open, e, true);
  }

  async function go(id: PageId, e: MouseEvent, byPreview: boolean) {
    const { title } = PAGES[id];
    const box = saveEl?.getBoundingClientRect();
    const onSave =
      byPreview &&
      stray &&
      box &&
      e.clientX >= box.left &&
      e.clientX <= box.right &&
      e.clientY >= box.top &&
      e.clientY <= box.bottom;
    hide();
    // The article leaves the page without a pointerleave or a blur, so what they would have cleared is cleared here.
    clearTimeout(restTimer);
    over = null;
    inside = null;
    anchor = null;
    rested = false;
    unproven = false;
    stray = false;
    dismissed = null;
    passedLast = null;
    page = id;
    said = `Opened the ${title} page.`;
    if (onSave) {
      report(`Opened ${title}. Its preview covered Save and took the press.`, 'miss');
      if (readerEl) playTactile(readerEl, 'miss');
    } else {
      report(`Opened the ${title} page.`);
      if (readerEl) playTactile(readerEl, 'select');
    }
    await tick();
    backEl?.focus({ preventScroll: true });
  }

  async function back() {
    const id = page;
    if (!id) return;
    page = null;
    said = 'Back in the article.';
    report('Went back to the article.');
    await tick();
    returning = true;
    linkEls[id]?.focus({ preventScroll: true });
    returning = false;
  }

  function onSave(e: MouseEvent) {
    saved = !saved;
    playTactile(e.currentTarget as Element, saved ? 'check-on' : 'check-off');
    said = saved ? 'Saved for later.' : 'Removed from saved.';
    if (!saved) report('Removed from saved.');
    else if (passedLast) report(`Saved. Passed over ${PAGES[passedLast].title} on the way, and nothing opened.`, 'hit');
    else report('Saved for later.', 'hit');
    passedLast = null;
  }

  // ---------- The pointer's path, which the With card can draw ----------

  function onReaderEnter(e: PointerEvent) {
    if (e.pointerType === 'touch') return;
    dots = [];
    stop = null;
    passed = [];
    passedLast = null;
  }

  function onReaderMove(e: PointerEvent) {
    if (!waits || e.pointerType === 'touch' || e.timeStamp - lastDot < DOT_MS) return;
    lastDot = e.timeStamp;
    dots = [...dots.slice(1 - DOTS), local({ x: e.clientX, y: e.clientY })];
  }

  function onWindowPointerDown(e: PointerEvent) {
    if (!open || !(e.target instanceof Node)) return;
    if (!linkEls[open]?.parentElement?.contains(e.target)) hide();
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !open) return;
    const id = open;
    const focused = document.activeElement === linkEls[id];
    hide();
    if (over === id) dismissed = id;
    if (readerEl) playTactile(readerEl, 'panel-close', 0.45);
    said = `Closed the ${PAGES[id].title} preview.`;
    report(focused ? 'Closed with Escape. Focus stayed on the link.' : 'Closed with Escape.', 'hit');
  }

  onDestroy(() => {
    clearTimeout(restTimer);
    clearTimeout(closeTimer);
  });
</script>

<svelte:window onkeydown={onWindowKeydown} onpointerdowncapture={onWindowPointerDown} />

<div
  class="reader"
  role="presentation"
  style:--gap={`${GAP_PX}px`}
  bind:this={readerEl}
  onpointerenter={onReaderEnter}
  onpointermove={onReaderMove}
  onmousedown={onReaderMouseDown}
  onclick={onReaderClick}
>
  {#if page}
    <div class="page">
      <button type="button" class="ui-btn ui-btn-sm back" bind:this={backEl} onclick={back}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 3.5 5 8l4.5 4.5" /></svg>
        Back
      </button>
      <h2 class="title">{PAGES[page].title}</h2>
      <p class="text">{PAGES[page].extract} {PAGES[page].more}</p>
    </div>
  {:else}
    <article class="article">
      <p class="by">Field notes · 3 min read</p>
      <h2 class="title">{TITLE}</h2>
      <p class="text lines">
        {#each LINES as line}
          <span class="line">
            {#each line as part}{#if typeof part === 'string'}{part}{:else}<span
                  class="anchor"
                  role="presentation"
                  onpointerenter={(e) => onAnchorEnter(e, part.to)}
                  onpointerleave={(e) => onAnchorLeave(e, part.to)}
                  ><a
                    class="link"
                    class:is-passed={showPath && passed.includes(part.to)}
                    href={`#${part.to}`}
                    aria-describedby={open === part.to ? `${uid}-${part.to}` : undefined}
                    bind:this={linkEls[part.to]}
                    onpointerenter={(e) => onLinkEnter(e, part.to)}
                    onpointermove={(e) => onLinkMove(e, part.to)}
                    onpointerleave={(e) => onLinkLeave(e, part.to)}
                    onpointerdown={onLinkDown}
                    onfocus={() => onLinkFocus(part.to)}
                    onblur={() => onLinkBlur(part.to)}
                    onclick={(e) => onLinkClick(e, part.to)}>{part.text}</a
                  >{#if open === part.to}<span
                      class="preview"
                      role="tooltip"
                      id={`${uid}-${part.to}`}
                      style:--x={`${place.x}px`}
                      style:top={`${place.y}px`}
                      ><span class="preview-title"
                        ><svg viewBox="0 0 16 16" aria-hidden="true"><path d={PAGES[part.to].icon} /></svg
                        >{PAGES[part.to].title}</span
                      ><span class="preview-text">{PAGES[part.to].extract}</span></span
                    >{/if}</span
                >{/if}{/each}
          </span>
        {/each}
      </p>
      <button type="button" class="ui-btn ui-btn-primary save" aria-pressed={saved} bind:this={saveEl} onclick={onSave}>
        {#if saved}
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4 6.4 11.2 12.5 5" /></svg>
          Saved
        {:else}
          Save for later
        {/if}
      </button>
    </article>
  {/if}

  {#if waits && !page}
    <svg class="path" class:is-off={!showPath} aria-hidden="true">
      <polyline class="trace" points={dots.map((dot) => `${dot.x},${dot.y}`).join(' ')} />
      {#each dots as dot}
        <circle class="dot" cx={dot.x} cy={dot.y} r="2.75" />
      {/each}
      {#if stop}
        <circle class="stop" cx={stop.x} cy={stop.y} r="11" />
      {/if}
    </svg>
  {/if}

  <p class="vh" role="status">{said}</p>
</div>

<p class="ui-stats">
  <span class="ui-stat">Previews <span class="ui-count">{previews}</span></span>
  <span class="ui-stat">
    Unasked
    <span class="ui-count" class:is-ok={waits && passes > 0} class:is-error={unasked > 0}>{unasked}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={tone === 'hit'} class:is-miss={tone === 'miss'}>
  {#if hint}
    {hint}
  {:else}
    <span class="ui-hint-pointer">Rest on tide pools, then go straight down to Save for later.</span>
    <span class="ui-hint-touch">Tap a link for its preview, or play the demo to see a mouse cross the text.</span>
  {/if}
</p>

<style>
  .reader {
    position: relative;
    flex: 1 1 auto;
    container-type: inline-size;
    isolation: isolate;
  }

  /* Above the pointer's path, which shows through between the words and not over them. */
  .article {
    position: relative;
    z-index: 1;
  }

  .by {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-weight: 500;
  }

  .title {
    margin-top: 2px;
    font-size: 1.1875rem;
    font-weight: 700;
    letter-spacing: var(--tracking-tight);
    line-height: 1.3;
  }

  /* Sized by the window's width, so the lines fit it on a phone and a desktop alike. */
  .text {
    margin-top: var(--s-2);
    font-size: clamp(0.6875rem, 4.7cqw, 1rem);
    line-height: 1.6;
  }

  .line {
    display: block;
    white-space: nowrap;
  }

  /* Its padding fills the line, so there is no strip between two lines where the pointer is on neither. */
  .link {
    padding-block: 0.22em;
    border-radius: 3px;
    color: var(--ui-accent);
    font-weight: 500;
    text-decoration: underline;
    text-decoration-color: color-mix(in srgb, var(--ui-accent) 40%, transparent);
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
    -webkit-tap-highlight-color: transparent;
    transition: text-decoration-color var(--t-quick) ease;
  }

  .link[aria-describedby] {
    text-decoration-color: currentColor;
  }

  @media (hover: hover) {
    .link:hover {
      text-decoration-color: currentColor;
    }
  }

  .link.is-passed:not(:focus-visible) {
    outline: 1.5px dashed var(--ui-accent);
    outline-offset: 1px;
  }

  /* Sized with the text, and set a little to the left of its link, as far as the window has room. */
  .preview {
    --w: min(17.5em, 100cqw);
    position: absolute;
    left: clamp(0px, var(--x) - 12px, 100cqw - var(--w));
    z-index: 4;
    display: block;
    width: var(--w);
    padding: 10px var(--s-3) var(--s-3);
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    color: var(--ui-ink);
    font-size: 0.875em;
    font-weight: 400;
    line-height: 1.4;
    white-space: normal;
    cursor: pointer;
    animation: preview-in var(--t-quick) var(--ease-settle) both;
  }

  /* An invisible strip over the gap, so the pointer is never outside on its way from the link. */
  .preview::before {
    content: '';
    position: absolute;
    right: 0;
    bottom: 100%;
    left: 0;
    height: calc(var(--gap) + 1px);
  }

  .preview-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 700;
    letter-spacing: -0.012em;
  }

  .preview-title svg {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .preview-text {
    display: block;
    margin-top: 2px;
    color: var(--ui-muted);
  }

  .save {
    width: 100%;
    margin-top: 14px;
  }

  .back {
    margin-left: 0;
    padding-left: 10px;
  }

  .page .title {
    margin-top: var(--s-3);
  }

  .page .text {
    color: var(--ui-muted);
  }

  .path {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    transition: opacity var(--t-quick) ease;
  }

  .path.is-off {
    opacity: 0;
  }

  .trace {
    fill: none;
    stroke: var(--ui-accent-vivid);
    stroke-width: 1.25;
    stroke-linejoin: round;
    opacity: 0.4;
  }

  .dot {
    fill: var(--ui-accent-vivid);
  }

  .stop {
    fill: color-mix(in srgb, var(--ui-accent) 10%, transparent);
    stroke: var(--ui-accent);
    stroke-width: 1.5;
    stroke-dasharray: 3.5 3;
  }

  @keyframes preview-in {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .preview {
      animation: none;
    }
  }

  @media (forced-colors: active) {
    .preview {
      border: 1px solid CanvasText;
    }
  }
</style>
