<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { PACE, SAMPLE, SLOP_PX, matching, type Command } from './commands';

  interface Props {
    /** enters: a row takes the highlight whenever the pointer is on it. moves: only once the pointer has moved. */
    mode: 'enters' | 'moves';
    showRest?: boolean;
    /** Runs when a visitor acts in this window. */
    ontake: () => void;
  }

  interface Point {
    x: number;
    y: number;
  }

  let { mode, showRest = false, ontake }: Props = $props();

  const careful = $derived(mode === 'moves');
  const uid = $derived(`rp-${mode}`);

  let stageEl: HTMLDivElement | undefined = $state();
  let menuEl: HTMLDivElement | undefined = $state();
  let listEl: HTMLDivElement | undefined = $state();
  let inputEl: HTMLInputElement | undefined = $state();
  let openerEl: HTMLButtonElement | undefined = $state();

  let open = $state(false);
  let query = $state('');
  let active = $state(0);
  let above = $state(false);
  let below = $state(false);
  let pressing = $state(false);
  /** The highlight a still pointer took, and the row under a still pointer that was left alone. */
  let taken = $state.raw<{ from: Command; to: Command } | null>(null);
  let passed = $state.raw<Command | null>(null);
  let ring = $state<Point | null>(null);
  let last = $state.raw<Command | null>(null);
  let takes = $state(0);
  let wrong = $state(0);
  let ran = $state(0);
  let note = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });
  let said = $state('');
  let ghost = $state<Point | null>(null);
  let driven = $state(false);

  /** Where the pointer is, and where it lay when the rows last changed: null once it has moved from there. */
  let at: Point | null = null;
  let rest: Point | null = null;
  let how: 'open' | 'type' | 'slide' = 'open';
  /** Each run of the tray has a number, so a newer one or a reset ends it. */
  let plays = 0;

  const results = $derived(matching(query));
  const optionId = (i: number) => `${uid}-opt-${i}`;

  function sound(voice: Parameters<typeof playTactile>[1], amount = 0.5) {
    if (stageEl) playTactile(stageEl, voice, amount);
  }

  /** The rows are about to change, so wherever the pointer lies now is not a choice. */
  function settle(cause: typeof how) {
    how = cause;
    rest = at;
    taken = null;
    passed = null;
    ring = null;
    said = '';
  }

  /** The pointer has left the place it lay in, so what was said about that place is over. */
  function unrest() {
    rest = null;
    if (taken || passed) note = { text: `The pointer moved. ${results[active].name} has the highlight.` };
    taken = null;
    passed = null;
    ring = null;
  }

  function hasMoved(to: Point, entered: boolean): boolean {
    // Before the first move on the page nobody knows where the pointer is, only that it is still.
    if (!at) rest = to;
    // A row that comes to the pointer, as a wheel scrolls the list, enters it where it already was.
    else if (entered && !rest && at.x === to.x && at.y === to.y) {
      rest = to;
      how = 'slide';
    }
    at = to;
    if (rest && Math.hypot(to.x - rest.x, to.y - rest.y) < SLOP_PX) return false;
    unrest();
    return true;
  }

  function rowAt(point: Point): HTMLElement | undefined {
    const box = listEl?.getBoundingClientRect();
    if (!box || point.x < box.left || point.x > box.right || point.y < box.top || point.y > box.bottom) return undefined;
    return [...(listEl?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])].find((row) => {
      const { top, bottom } = row.getBoundingClientRect();
      return point.y >= top && point.y < bottom;
    });
  }

  /** Names the row the still pointer lies on, and marks the place. A browser sends no event when that row stays the same. */
  function showPassed() {
    if (!careful || !rest || !stageEl) return;
    const row = rowAt(rest);
    if (!row || Number(row.dataset.i) === active) {
      if (passed) note = { text: `${results[active].name} has the highlight.` };
      passed = null;
      ring = null;
      return;
    }
    passed = results[Number(row.dataset.i)];
    const box = stageEl.getBoundingClientRect();
    ring = { x: rest.x - box.left, y: rest.y - box.top };
    note = {
      text: `The pointer lies still on ${passed.name}, so ${results[active].name} keeps the highlight. Press Enter.`,
    };
  }

  function onPointer(e: PointerEvent) {
    if (e.pointerType === 'touch' || (driven && e.isTrusted)) return;
    const moved = hasMoved({ x: e.clientX, y: e.clientY }, e.type === 'pointerover');
    const row = (e.target as Element).closest<HTMLElement>('[role="option"]');
    if (!row) return;
    const i = Number(row.dataset.i);
    if (i === active) {
      if (!moved) showPassed();
      return;
    }

    if (moved) {
      active = i;
      note = { text: `The pointer moved, so ${results[i].name} has the highlight.` };
    } else if (careful) {
      showPassed();
    } else {
      const from = results[active];
      active = i;
      taken = { from, to: results[i] };
      takes += 1;
      sound('miss', 0.4);
      note = {
        text:
          how === 'slide'
            ? `${taken.to.name} slid under the still pointer and took the highlight from ${from.name}.`
            : `${taken.to.name} took the highlight from ${from.name}. The pointer has not moved.`,
        tone: 'miss',
      };
    }
  }

  function onDocumentMove(e: PointerEvent) {
    if (driven || e.pointerType === 'touch') return;
    at = { x: e.clientX, y: e.clientY };
    if (rest && Math.hypot(at.x - rest.x, at.y - rest.y) >= SLOP_PX) unrest();
  }

  function readFades() {
    if (!listEl) return;
    above = listEl.scrollTop > 1;
    below = listEl.scrollTop + listEl.clientHeight < listEl.scrollHeight - 1;
  }

  function reveal() {
    const row = listEl?.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!listEl || !row) return;
    const margin = active === 0 || active === results.length - 1 ? 4 : 24;
    const top = row.offsetTop;
    const bottom = top + row.offsetHeight;
    if (top < listEl.scrollTop + margin) listEl.scrollTop = top - margin;
    else if (bottom > listEl.scrollTop + listEl.clientHeight - margin) listEl.scrollTop = bottom - listEl.clientHeight + margin;
    readFades();
  }

  async function openMenu() {
    if (open) return;
    settle('open');
    query = '';
    active = 0;
    note = { text: 'Type to search, or press Enter to run the command that has the highlight.' };
    open = true;
    sound('panel-open');
    await tick();
    readFades();
    if (!driven) inputEl?.focus({ preventScroll: true });
    showPassed();
  }

  async function closeMenu(refocus: boolean) {
    if (!open) return;
    open = false;
    rest = null;
    taken = null;
    passed = null;
    ring = null;
    await tick();
    if (refocus) openerEl?.focus({ preventScroll: true });
  }

  async function search(text: string) {
    settle('type');
    query = text;
    active = 0;
    if (listEl) listEl.scrollTop = 0;
    note = results.length ? { text: `${results[0].name} is the best match for “${text.trim()}”.` } : { text: `No command matches “${text.trim()}”.` };
    if (!text.trim()) note = { text: '' };
    await tick();
    readFades();
    showPassed();
  }

  async function step(by: 1 | -1) {
    if (!results.length) return;
    settle('slide');
    active = (active + by + results.length) % results.length;
    note = { text: `${results[active].name} has the highlight.` };
    sound('detent', 0.35);
    await tick();
    reveal();
    showPassed();
  }

  function run(command: Command | undefined, key: boolean) {
    if (!command) return;
    last = command;
    ran += 1;
    if (key && taken?.to === command) {
      wrong += 1;
      note = {
        text: `Enter ran ${command.name}, not ${taken.from.name}. The pointer never moved.`,
        tone: 'miss',
      };
      sound('miss');
    } else {
      note =
        key && passed && passed !== command
          ? { text: `Enter ran ${command.name}. The pointer lay on ${passed.name} and changed nothing.`, tone: 'hit' }
          : { text: `${key ? 'Enter' : 'The click'} ran ${command.name}.` };
      sound('select');
    }
    // The tray reads both results out itself, so a menu it plays stays quiet.
    said = '';
    if (!driven) void tick().then(() => (said = note.text));
    void closeMenu(!driven);
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') void step(e.key === 'ArrowDown' ? 1 : -1);
    else if (e.key === 'Enter') run(results[active], true);
    else if (e.key === 'Escape') {
      note = { text: '' };
      said = '';
      sound('panel-close');
      void closeMenu(true);
    } else return;
    e.preventDefault();
  }

  function onOpenerKeydown(e: KeyboardEvent) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    void openMenu();
  }

  /** A press on the page puts the keyboard in this window, so / opens the menu. */
  function onPagePress(e: PointerEvent) {
    if (openerEl?.contains(e.target as Node)) return;
    e.preventDefault();
    openerEl?.focus({ preventScroll: true });
  }

  /** A press on a row keeps focus in the field, so the menu is still there when the click lands. */
  function onMenuPress(e: MouseEvent) {
    if (e.target !== inputEl) e.preventDefault();
  }

  /** Ends the tray's run. A visitor who stepped into this window keeps its menu as it is. */
  export function stop(keep = false) {
    plays += 1;
    ghost = null;
    if (!driven) return;
    driven = false;
    pressing = false;
    at = null;
    rest = null;
    passed = null;
    ring = null;
    if (keep && open) {
      taken = null;
      note = { text: results.length ? `${results[active].name} has the highlight.` : '' };
      inputEl?.focus({ preventScroll: true });
    } else void closeMenu(false);
  }

  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

  /** Sends what a browser sends when new rows come up under a pointer that lies still. */
  function pointFromGhost(point: Point, before: Element | null): Element | null {
    const row = rowAt(point);
    if (row && row !== before) {
      row.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, clientX: point.x, clientY: point.y, pointerType: 'mouse' }));
    }
    return row ?? null;
  }

  /** The tray's run: a drawn pointer is left on the button, and the rest is keys. */
  export async function play(): Promise<string> {
    stop();
    const mine = plays;
    const over = () => mine !== plays;
    await closeMenu(false);
    if (!openerEl || !stageEl) return '';
    driven = true;
    note = { text: '' };
    const spot = () => {
      const box = openerEl!.getBoundingClientRect();
      return { x: box.left + box.width * 0.5, y: box.top + box.height * 0.5 };
    };
    const home = stageEl.getBoundingClientRect();
    const place = { x: spot().x - home.left, y: spot().y - home.top };

    const start = performance.now();
    for (let t = 0; t < 1; ) {
      t = prefersReducedMotion.current ? 1 : Math.min(1, (performance.now() - start) / 520);
      const left = (1 - t) ** 3;
      ghost = { x: place.x + 90 * left, y: place.y + 110 * left };
      await new Promise(requestAnimationFrame);
      if (over()) return '';
    }
    await pause(PACE.rest);
    if (over()) return '';

    let under: Element | null = null;
    const change = async (act: () => void | Promise<void>, wait: number) => {
      at = spot();
      await act();
      await tick();
      under = pointFromGhost(at, under);
      await pause(wait);
    };
    await change(openMenu, PACE.read);
    for (let n = 1; n <= SAMPLE.length; n += 1) {
      if (over()) return '';
      await change(() => search(SAMPLE.slice(0, n)), n < SAMPLE.length ? PACE.key : PACE.read);
    }
    if (over()) return '';
    pressing = true;
    await pause(PACE.press);
    if (over()) return '';
    pressing = false;
    run(results[active], true);
    const result = note.text;
    driven = false;
    at = null;
    await pause(PACE.leave);
    if (over()) return '';
    ghost = null;
    return result;
  }

  onDestroy(() => (plays += 1));
</script>

<svelte:document onpointermove={onDocumentMove} />

<div
  class="stage ui-well"
  role="presentation"
  bind:this={stageEl}
  onkeydowncapture={(e) => e.isTrusted && driven && ontake()}
  onpointerdowncapture={(e) => e.isTrusted && ontake()}
>
  <div class="page" role="presentation" inert={open} onpointerdown={onPagePress}>
    <h2 class="heading">Trip to Kyoto</h2>
    <p class="text">Two nights by the station, then a week in the hills.</p>
    <p class="text">Nadia books the train.</p>
    <p class="text">Omar asks about the bikes.</p>
    <button
      type="button"
      class="ui-btn opener"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-keyshortcuts="/"
      bind:this={openerEl}
      onclick={openMenu}
      onkeydown={onOpenerKeydown}
    >
      Commands <kbd aria-hidden="true">/</kbd>
    </button>
    <p class="last">
      <span class="last-name">Last command</span>
      {#if last}
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d={last.icon} /></svg>
        <span class="last-value">{last.name}</span>
      {:else}
        <span>None yet</span>
      {/if}
    </p>
  </div>

  {#if open}
    <div
      class="menu"
      role="dialog"
      tabindex="-1"
      aria-label="Commands"
      bind:this={menuEl}
      onmousedown={onMenuPress}
      onpointerover={onPointer}
      onpointermove={onPointer}
      onfocusout={(e) => {
        if (!driven && !(e.relatedTarget instanceof Node && menuEl?.contains(e.relatedTarget))) void closeMenu(false);
      }}
    >
      <div class="field" class:is-driven={driven}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM10 10l3.3 3.3" /></svg>
        <input
          type="text"
          role="combobox"
          aria-label="Search commands"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls={`${uid}-list`}
          aria-activedescendant={results.length ? optionId(active) : undefined}
          placeholder="Search commands"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          enterkeyhint="go"
          value={query}
          bind:this={inputEl}
          oninput={(e) => void search(e.currentTarget.value)}
          onkeydown={onKeydown}
        />
      </div>
      <div
        class="list"
        class:has-above={above}
        class:has-below={below}
        role="listbox"
        tabindex="-1"
        id={`${uid}-list`}
        aria-label="Commands"
        bind:this={listEl}
        onscroll={readFades}
      >
        {#each results as command, i (command.name)}
          <!-- The field takes the keys. -->
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_interactive_supports_focus -->
          <div
            class="row"
            class:is-active={i === active}
            class:is-pressed={pressing && i === active}
            role="option"
            id={optionId(i)}
            data-i={i}
            aria-selected={i === active}
            onclick={() => run(command, false)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d={command.icon} /></svg>
            <span class="row-name">{command.name}</span>
            {#if i === active}
              <svg class="enter" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 4v4.5H3.5M6.5 5.5l-3 3 3 3" /></svg>
            {/if}
          </div>
        {/each}
        {#if !results.length}<p class="none">No command matches.</p>{/if}
      </div>
    </div>
  {/if}

  {#if ring && showRest}
    <span class="ring" aria-hidden="true" style:left={`${ring.x}px`} style:top={`${ring.y}px`}></span>
  {/if}
  {#if ghost}
    <svg class="ghost" viewBox="0 0 24 24" aria-hidden="true" style:left={`${ghost.x}px`} style:top={`${ghost.y}px`}>
      <path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z" />
    </svg>
  {/if}
</div>

<p class="ui-stats">
  <span class="ui-stat">
    Taken while still
    <span class="ui-count" class:is-error={takes > 0} class:is-ok={careful && ran > 0}>{takes}</span>
  </span>
  <span class="ui-stat">
    Wrong command
    <span class="ui-count" class:is-error={wrong > 0} class:is-ok={careful && ran > 0}>{wrong}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={note.tone === 'hit'} class:is-miss={note.tone === 'miss'} aria-hidden={said !== '' && said === note.text ? 'true' : undefined}>
  {#if note.text}
    <span>{note.text}</span>
  {:else}
    <span class="ui-hint-pointer">Click Commands, leave the pointer where it is, type re and press Enter.</span>
    <span class="ui-hint-touch">Press Play it in both. A finger leaves no pointer behind.</span>
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 300px;
    overflow: hidden;
  }

  .page {
    position: absolute;
    inset: 0;
    padding: 18px 16px;
  }

  .heading {
    font-size: 1.125rem;
    font-weight: 700;
    letter-spacing: var(--tracking-tight);
  }

  .text {
    margin-top: 6px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.45;
  }

  /* Where the third row of the menu comes up, so the pointer that presses it is left on that row. */
  .opener {
    position: absolute;
    top: 149px;
    left: 16px;
  }

  kbd {
    min-width: 22px;
    padding: 1px 6px;
    border-radius: var(--r-chip);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-weight: 500;
    text-align: center;
  }

  .last {
    position: absolute;
    top: 209px;
    left: 16px;
    right: 16px;
    display: flex;
    align-items: center;
    gap: 8px;
    padding-top: 14px;
    border-top: 1px solid var(--ui-line);
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .last-name {
    margin-right: auto;
  }

  .last-value {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .last svg,
  .field svg,
  .row svg {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .menu {
    position: absolute;
    inset: 8px;
    z-index: 1;
    display: flex;
    flex-direction: column;
    border-radius: 9px;
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    overflow: hidden;
  }

  .field {
    display: flex;
    flex: none;
    align-items: center;
    gap: 10px;
    height: 49px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
    color: var(--ui-muted);
  }

  .field:focus-within,
  .field.is-driven {
    border-bottom-color: var(--ui-accent);
    box-shadow: 0 1px 0 var(--ui-accent);
  }

  input {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0;
    border: 0;
    background: none;
    color: var(--ui-ink);
    font-size: 1rem;
    caret-color: var(--ui-accent);
  }

  /* The line under the field shows its focus. */
  .field input:focus-visible {
    outline: none;
  }

  /* Scrolls without a scrollbar, and fades at an edge where there is more. */
  .list {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    padding: 4px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    mask-image: linear-gradient(
      to bottom,
      transparent 0,
      #000 var(--fade-top, 0px),
      #000 calc(100% - var(--fade-bottom, 0px)),
      transparent 100%
    );
  }

  .list::-webkit-scrollbar {
    display: none;
  }

  .list.has-above {
    --fade-top: 22px;
  }

  .list.has-below {
    --fade-bottom: 22px;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 44px;
    padding: 0 10px;
    border-radius: var(--r-chip);
    cursor: pointer;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  .row svg {
    color: var(--ui-muted);
  }

  .row-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .row.is-active {
    background: var(--ui-accent-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 40%, transparent);
    font-weight: 600;
  }

  .row.is-active svg {
    color: var(--ui-accent);
  }

  .row.is-pressed,
  .row:active {
    background: var(--ui-accent-strong);
  }

  .none {
    padding: 12px 10px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .ring {
    position: absolute;
    z-index: 2;
    width: 40px;
    height: 40px;
    margin: -20px 0 0 -20px;
    border: 2px dashed var(--ui-accent);
    border-radius: 50%;
    pointer-events: none;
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
  }
</style>
