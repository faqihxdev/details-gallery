<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { BOOKINGS, DOUBLE_MS, SAMPLE, SLOP_PX, quoted, type Booking } from './bookings';

  /** every: any click on a card opens it. plain: a click that ends a selection does not. `ontake` runs when a visitor acts in this window. */
  let { mode, ontake }: { mode: 'every' | 'plain'; ontake: () => void } = $props();

  const careful = $derived(mode === 'plain');
  const prefix = $derived(`sc-${mode}`);

  let stageEl: HTMLDivElement | undefined = $state();
  let listEl: HTMLUListElement | undefined = $state();
  let backEl: HTMLButtonElement | undefined = $state();

  let opened = $state<Booking | null>(null);
  /** What is selected in this window right now, read from the browser. */
  let picked = $state('');
  let byDrag = $state(0);
  let kept = $state(0);
  let note = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });
  let said = $state('');
  let ghost = $state<{ x: number; y: number; down: boolean } | null>(null);

  /** Where the last press began. */
  let press = { x: 0, y: 0, type: '' };
  let waiting: ReturnType<typeof setTimeout> | undefined;
  /** Each play of the tray's drag has a number, so a newer one or a reset ends it. */
  let plays = 0;
  let playing = false;

  /** Only the part in this window: a selection can run on past it, into the line that shows it. */
  function selectedText(): string {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !stageEl) return '';
    const range = selection.getRangeAt(0).cloneRange();
    if (!range.intersectsNode(stageEl)) return '';
    if (!stageEl.contains(range.startContainer)) range.setStart(stageEl, 0);
    if (!stageEl.contains(range.endContainer)) range.setEnd(stageEl, stageEl.childNodes.length);
    return range.toString().replace(/\s+/g, ' ').trim();
  }

  /** The tray reads both results out itself, so a card it plays stays quiet. */
  async function tell(text: string, tone?: 'hit' | 'miss') {
    note = { text, tone };
    said = '';
    if (playing) return;
    await tick();
    said = text;
  }

  function sound(voice: 'select' | 'miss' | 'panel-open' | 'panel-close') {
    if (stageEl) playTactile(stageEl, voice, 0.5);
  }

  /** Ends the tray's drag where it is. */
  export function stop() {
    plays += 1;
    playing = false;
    ghost = null;
  }

  async function open(booking: Booking, dragged = '') {
    clearTimeout(waiting);
    opened = booking;
    if (dragged) {
      byDrag += 1;
      sound('miss');
      void tell(`${booking.title} opened as the drag ended, and ${quoted(dragged)} is no longer selected.`, 'miss');
    } else {
      sound('panel-open');
      void tell(`Opened ${booking.title}.`);
    }
    const quiet = playing;
    await tick();
    // Taking the list away ends a selection in it without a selectionchange.
    picked = selectedText();
    if (!quiet) backEl?.focus();
  }

  async function back() {
    const from = opened;
    opened = null;
    sound('panel-close');
    void tell('');
    await tick();
    if (from) document.getElementById(`${prefix}-${from.id}`)?.focus();
  }

  function onLinkClick(e: MouseEvent, booking: Booking) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    void open(booking);
  }

  function onPointerDown(e: PointerEvent) {
    press = { x: e.clientX, y: e.clientY, type: e.pointerType };
  }

  function onCardClick(e: MouseEvent, booking: Booking) {
    const target = e.target as Element;
    const link = document.getElementById(`${prefix}-${booking.id}`);
    if (!link || link.contains(target)) return;

    const text = selectedText();
    const mouse = press.type !== 'touch';
    const dragged = mouse && text !== '' && Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLOP_PX;

    if (!careful) {
      void open(booking, dragged ? text : '');
      return;
    }
    if (dragged || (mouse && text !== '' && (e.detail > 1 || e.shiftKey))) {
      kept += 1;
      sound('select');
      void tell(`Stayed on the list, with ${quoted(text)} selected and ready to copy. A click still opens the card.`, 'hit');
      return;
    }
    // The link does the opening, so Ctrl+click on the card means what it means on the link.
    const { ctrlKey, metaKey, shiftKey } = e;
    const follow = () => link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey }));
    const modified = ctrlKey || metaKey || shiftKey;
    if (mouse && !modified && target.closest('code')) waiting = setTimeout(follow, DOUBLE_MS);
    else follow();
  }

  function onCopy() {
    const text = selectedText();
    if (text) void tell(`Copied ${quoted(text)}.`, 'hit');
  }

  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

  /**
   * The tray's drag: a drawn pointer, a real selection, and the events a mouse sends, so the
   * card judges it as it judges a visitor's.
   */
  export async function play(): Promise<string> {
    stop();
    const run = plays;
    clearTimeout(waiting);
    playing = true;
    opened = null;
    void tell('');
    window.getSelection()?.removeAllRanges();
    await tick();

    const code = listEl?.querySelector('code');
    const text = code?.firstChild;
    if (!code || !text || !stageEl) return '';
    const still = prefersReducedMotion.current;
    const length = SAMPLE.code.length;

    /** The pointer at a point along the code: 0 is its start, 1 its end. */
    const at = (along: number, below = 0) => {
      const box = code.getBoundingClientRect();
      return { x: box.left + box.width * along, y: box.top + box.height * 0.6 + below };
    };
    const show = (point: { x: number; y: number }, down: boolean) => {
      const box = stageEl?.getBoundingClientRect();
      if (box) ghost = { x: point.x - box.left, y: point.y - box.top, down };
    };
    const send = (event: MouseEvent) => code.dispatchEvent(event);
    const init = (point: { x: number; y: number }) => ({ bubbles: true, cancelable: true, clientX: point.x, clientY: point.y, detail: 1 });
    const glide = async (ms: number, step: (t: number) => void) => {
      const start = performance.now();
      for (let t = 0; t < 1 && run === plays; ) {
        await new Promise(requestAnimationFrame);
        t = still ? 1 : Math.min(1, (performance.now() - start) / ms);
        if (run === plays) step(t);
      }
    };

    await glide(520, (t) => show(at(-0.9 * (1 - t) ** 3, 44 * (1 - t) ** 3), false));
    if (run !== plays) return '';
    send(new PointerEvent('pointerdown', { ...init(at(0)), pointerType: 'mouse', isPrimary: true }));
    await glide(640, (t) => {
      show(at(t), true);
      window.getSelection()?.setBaseAndExtent(text, 0, text, Math.round(length * t));
    });
    await pause(still ? 0 : 260);
    if (run !== plays) return '';
    show(at(1), false);
    send(new MouseEvent('click', init(at(1))));
    const result = note.text;
    playing = false;
    await pause(420);
    if (run !== plays) return '';
    ghost = null;
    return result;
  }

  onDestroy(() => {
    clearTimeout(waiting);
    plays += 1;
  });
</script>

<svelte:document onselectionchange={() => (picked = selectedText())} onpointerdown={() => clearTimeout(waiting)} />

<div
  class="stage ui-well"
  role="presentation"
  bind:this={stageEl}
  oncopy={onCopy}
  onkeydown={ontake}
  onpointerdowncapture={(e) => e.isTrusted && ontake()}
>
  {#if opened}
    <div class="page">
      <div class="bar">
        <button type="button" class="back" bind:this={backEl} onclick={back}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5" /></svg>
          Bookings
        </button>
      </div>
      <div class="body">
        <h2 class="heading">{opened.title}</h2>
        <p class="when">{opened.when}</p>
        <dl class="facts">
          {#each opened.facts as [name, value] (name)}
            <div>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          {/each}
        </dl>
      </div>
    </div>
  {:else}
    <div class="bar"><h2 class="heading">Bookings</h2></div>
    <ul class="list" bind:this={listEl}>
      {#each BOOKINGS as booking (booking.id)}
        <!-- The link in the title is what the keyboard and screen readers use. The click on the rest is an extra for a pointer. -->
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
        <li class="card" class:is-careful={careful} onpointerdown={onPointerDown} onclick={(e) => onCardClick(e, booking)}>
          <span class="tile" aria-hidden="true"><svg viewBox="0 0 16 16"><path d={booking.icon} /></svg></span>
          <span class="what">
            <a id={`${prefix}-${booking.id}`} class="title" href={`#${prefix}-${booking.id}`} onclick={(e) => onLinkClick(e, booking)}>{booking.title}</a>
            <span class="when">{booking.when}</span>
          </span>
          <span class="ref">
            <span class="ref-name">Booking code</span>
            <code>{booking.code}</code>
          </span>
        </li>
      {/each}
    </ul>
  {/if}

  {#if ghost}
    <svg class="ghost" class:is-down={ghost.down} viewBox="0 0 24 24" aria-hidden="true" style:left={`${ghost.x}px`} style:top={`${ghost.y}px`}>
      <path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z" />
    </svg>
  {/if}
</div>

<p class="ui-stats">
  <span class="ui-stat">
    Opened by a drag
    <span class="ui-count" class:is-error={byDrag > 0} class:is-ok={byDrag === 0 && kept > 0}>{byDrag}</span>
  </span>
  <span class="ui-stat">
    Selected
    <span class="ui-count picked" class:is-ok={kept > 0 && picked !== ''}>{picked || 'none'}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={note.tone === 'hit'} class:is-miss={note.tone === 'miss'} aria-hidden={said ? 'true' : undefined}>
  {#if note.text}
    <span>{note.text}</span>
  {:else}
    <span class="ui-hint-pointer">Drag across a booking code to copy it, then let go.</span>
    <span class="ui-hint-touch">Press Drag across both codes below, or tap a card to open it.</span>
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .stage {
    position: relative;
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 296px;
    overflow: hidden;
  }

  .bar {
    display: flex;
    flex: none;
    align-items: center;
    height: 44px;
    padding: 0 14px;
  }

  .heading {
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .list {
    display: grid;
    flex: 1 1 auto;
    grid-auto-rows: minmax(76px, 86px);
    gap: 8px;
    padding: 0 8px 8px;
  }

  .card {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 0 20px 0 12px;
    border-radius: 9px;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    line-height: 1.3;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: box-shadow var(--t-quick) ease;
  }

  .tile {
    display: grid;
    flex: none;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
  }

  .tile svg,
  .back svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .what,
  .ref {
    display: grid;
    gap: 3px;
  }

  .what {
    flex: 1 1 auto;
    justify-items: start;
    min-width: 0;
  }

  .title {
    border-radius: 4px;
    font-weight: 600;
    letter-spacing: -0.014em;
    text-decoration: none;
  }

  .when,
  .ref-name {
    color: var(--ui-muted);
    font-size: var(--fs-micro);
  }

  .ref {
    flex: none;
    justify-items: end;
  }

  code {
    font-family: var(--font-mono);
    font-size: 1rem;
    font-weight: 500;
    line-height: 1.3;
    letter-spacing: 0.02em;
  }

  .stage ::selection {
    background: color-mix(in srgb, var(--ui-accent-vivid) 52%, var(--ui-surface));
  }

  /* The text cursor says the code can be selected. */
  .is-careful code {
    cursor: text;
  }

  .page {
    animation: sc-open var(--t-settle) var(--ease-settle);
  }

  .page .bar {
    padding: 0 4px;
  }

  .back {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 44px;
    padding: 0 12px 0 6px;
    border: 0;
    border-radius: var(--r-control);
    background: transparent;
    color: var(--ui-accent);
    font-size: var(--fs-small);
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .body {
    margin: 0 8px 8px;
    padding: 16px;
    border-radius: 9px;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  .body .heading {
    font-size: 1.125rem;
  }

  .facts {
    margin-top: 12px;
    font-size: var(--fs-small);
  }

  .facts div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 9px 0;
    border-top: 1px solid var(--ui-line);
  }

  .facts div:last-child {
    padding-bottom: 0;
  }

  .facts dt {
    color: var(--ui-muted);
  }

  .facts dd {
    font-weight: 500;
  }

  .picked {
    min-width: 7em;
    max-width: 14em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ghost {
    position: absolute;
    z-index: 3;
    width: 24px;
    height: 24px;
    margin: -2px 0 0 -4px;
    fill: #111922;
    stroke: #fff;
    stroke-width: 1.8;
    stroke-linejoin: round;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
    pointer-events: none;
    transform-origin: 4px 2px;
    transition: transform var(--t-press) var(--ease-press);
  }

  .ghost.is-down {
    transform: scale(0.86);
  }

  @media (hover: hover) and (pointer: fine) {
    .card:hover {
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 60%, var(--ui-line));
    }

    .card:hover .title {
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    .back:hover {
      background: var(--ui-accent-soft);
    }
  }

  .back:active {
    background: var(--ui-accent-strong);
  }

  .back:focus-visible {
    outline-offset: -2px;
  }

  @keyframes sc-open {
    from {
      opacity: 0;
      transform: translateX(16px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .page {
      animation: none;
    }
  }
</style>
