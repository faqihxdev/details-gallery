<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { HEAD_START_MS, INSTANT_MS, PACE, PAGES, REST_MS, span, titleOf, type Page } from './pages';

  interface Props {
    /** click: a page is asked for when its link is clicked. intent: when the pointer or focus rests on the link. */
    mode: 'click' | 'intent';
    delay: number;
    saving: boolean;
    showLoads?: boolean;
    /** Runs when a visitor acts in this window while the tray is playing. */
    ontake: () => void;
  }

  interface Load {
    page: Page;
    from: number;
    ms: number;
    ready: boolean;
    timer: number;
    landed: Promise<void>;
  }

  /** One load on the bar: when it began, how long it takes, and how far in the click came. */
  interface Line {
    page: Page;
    from: number;
    ms: number;
    click: number | null;
  }

  let { mode, delay, saving, showLoads = false, ontake }: Props = $props();

  const early = $derived(mode === 'intent');
  const uid = $derived(`poi-${mode}`);

  let stageEl: HTMLDivElement | undefined = $state();

  let open = $state.raw<Page>(PAGES[0]);
  let going = $state.raw<Page | null>(null);
  /** Pages asked for and not shown yet, by id. A page leaves when it opens, so each is used once. */
  let loads = $state.raw<Record<string, Load>>({});
  let over = $state<string | null>(null);
  let resting = $state.raw<Page | null>(null);
  let last = $state.raw<Line | null>(null);
  let waited = $state<number | null>(null);
  let note = $state.raw<{ text: string; tone?: 'hit' | 'miss' } | null>(null);
  let said = $state('');
  let now = $state(0);
  let ghost = $state<{ x: number; y: number } | null>(null);
  let pressing = $state(false);
  let driven = $state(false);

  let timer = 0;
  let frame = 0;
  let trip = 0;
  /** The bar of the page on screen, to go back to when a load is given up. */
  let opened: Line | null = null;
  let plays = 0;

  const unused = $derived(Object.values(loads).filter((load) => load.ready && load.page !== going).length);

  const line = $derived.by((): Line | null => {
    const load = resting && loads[resting.id];
    return load ? { page: load.page, from: load.from, ms: load.ms, click: null } : last;
  });
  const done = $derived(line ? Math.min(Math.max(now - line.from, 0), line.ms) : 0);
  const before = $derived(line ? Math.min(line.click ?? done, done) : 0);

  const hint = $derived.by(() => {
    if (going) return { text: `Loading ${going.name}. The old page stays until the new one is here.` };
    if (resting?.acts) return { text: `${resting.name} never loads early. It waits for the click.` };
    if (resting && loads[resting.id]) {
      return { text: `${resting.name} ${loads[resting.id].ready ? 'has loaded' : 'is loading'} and nobody has clicked yet.` };
    }
    return note;
  });

  function sound(voice: 'select' | 'miss', amount: number) {
    if (stageEl) playTactile(stageEl, voice, amount);
  }

  /** Until what just changed has been painted, which is by the second frame. A hidden tab draws no frames. */
  async function drawn() {
    await tick();
    if (!document.hidden) await new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next)));
  }

  /** Moves the bar until its load is in. Without motion it moves once, when the load is in. */
  function watch() {
    cancelAnimationFrame(frame);
    now = performance.now();
    if (!line || prefersReducedMotion.current || now >= line.from + line.ms) return;
    frame = requestAnimationFrame(watch);
  }

  /** The drawn network. A page already on its way is not asked for twice. */
  function load(page: Page): Load {
    if (loads[page.id]) return loads[page.id];
    let land = () => {};
    const landed = new Promise<void>((resolve) => (land = resolve));
    const started = window.setTimeout(() => {
      loads = { ...loads, [page.id]: { ...loads[page.id], ready: true } };
      watch();
      land();
    }, delay);
    const entry = { page, from: performance.now(), ms: delay, ready: false, timer: started, landed };
    loads = { ...loads, [page.id]: entry };
    return entry;
  }

  function drop(page: Page) {
    clearTimeout(loads[page.id]?.timer);
    const { [page.id]: _, ...rest } = loads;
    loads = rest;
  }

  /** A pointer or focus has come to a link. Only one that stays there starts a load. */
  function consider(page: Page) {
    clearTimeout(timer);
    if (!early || saving || page === open || page === going) return;
    timer = window.setTimeout(() => {
      resting = page;
      if (!page.acts) load(page);
      watch();
    }, REST_MS);
  }

  function leave() {
    clearTimeout(timer);
    resting = null;
    over = null;
    watch();
  }

  /** A press is as good as a click, so there is nothing left to wait for. */
  function press(page: Page) {
    if (early && !saving && !page.acts && page !== open) load(page);
  }

  function resultOf(page: Page, wait: number, head: number, ms: number): typeof note {
    if (head >= ms) return { text: `On screen in ${span(wait)}. It had loaded before the click.`, tone: 'hit' };
    if (head >= HEAD_START_MS) return { text: `Waited ${span(wait)}. The load began ${span(head)} before the click.`, tone: 'hit' };
    if (early && page.acts) return { text: `Waited ${span(wait)}. Signing out must never happen before the click.` };
    const why = early && saving ? 'Save data is on, so nothing loads early.' : 'The load began at the click.';
    return { text: `Waited ${span(wait)}. ${why}`, tone: wait > INSTANT_MS ? 'miss' : undefined };
  }

  async function go(page: Page, quiet = false) {
    clearTimeout(timer);
    resting = null;
    said = '';
    if (page === going) return;
    if (page === open) {
      if (going) {
        note = { text: `Stayed on ${titleOf(page)}. ${going.name} was not opened.` };
        stay();
      }
      note ??= { text: `${page.name} is open already. Pick another page.` };
      return;
    }

    const clicked = performance.now();
    if (going) stay();
    const mine = ++trip;
    going = page;
    const { from, ms, landed } = load(page);
    const head = Math.max(0, clicked - from);
    last = { page, from, ms, click: head };
    watch();
    await landed;
    if (mine !== trip) return;

    drop(page);
    opened = last;
    open = page;
    going = null;
    await drawn();
    const wait = performance.now() - clicked;
    if (mine !== trip) return;
    waited = wait;
    note = resultOf(page, wait, head, ms);
    if (quiet) return;
    sound(note?.tone === 'miss' ? 'miss' : 'select', 0.6);
    said = `${page.title ?? `${page.name} opened`}. ${note?.text}`;
  }

  /** Gives up the page being opened. Its load goes on only if it is one that could have been early. */
  function stay() {
    trip += 1;
    if (going && (!early || saving || going.acts)) drop(going);
    going = null;
    last = opened;
    watch();
  }

  function onClick(e: MouseEvent, page: Page) {
    e.preventDefault();
    void go(page);
  }

  // A held Enter would press the link again for as long as it repeats.
  function blockHeldEnter(e: KeyboardEvent) {
    if (e.repeat && e.key === 'Enter') e.preventDefault();
  }

  const pointed = (e: PointerEvent) => !driven && e.pointerType !== 'touch';

  const pause = (ms: number) => new Promise((next) => setTimeout(next, ms));

  export const shows = (id: string): boolean => open.id === id;

  export function stop() {
    plays += 1;
    ghost = null;
    if (!driven) return;
    driven = false;
    pressing = false;
    stay();
    leave();
  }

  /** The tray's run: a drawn pointer comes down the menu, rests on a link and clicks it. */
  export async function play(id: string): Promise<string> {
    stop();
    const mine = plays;
    const gone = () => mine !== plays;
    const page = PAGES.find((item) => item.id === id);
    const rows = [...(stageEl?.querySelectorAll<HTMLElement>('[data-id]') ?? [])];
    const target = rows.find((row) => row.dataset.id === id);
    if (!page || !target || !stageEl) return '';

    if (going) stay();
    drop(page);
    driven = true;
    said = '';
    const home = stageEl.getBoundingClientRect();
    const spots = rows.map((row) => {
      const box = row.getBoundingClientRect();
      return { id: row.dataset.id, top: box.top - home.top, bottom: box.bottom - home.top, right: box.right - home.left };
    });
    const goal = spots[rows.indexOf(target)];
    const x = goal.right - 26;
    const y = (goal.top + goal.bottom) / 2;
    const way = y - spots[0].top;

    const start = performance.now();
    for (let t = 0; t < 1; ) {
      t = prefersReducedMotion.current ? 1 : Math.min(1, (performance.now() - start) / (way * PACE.perPx));
      const at = y - way * (1 - t) ** 1.3;
      ghost = { x, y: at };
      const under = spots.find((spot) => at >= spot.top && at < spot.bottom)?.id ?? null;
      if (under !== over) {
        leave();
        over = under;
        const passed = PAGES.find((item) => item.id === under);
        if (passed) consider(passed);
      }
      await new Promise(requestAnimationFrame);
      if (gone()) return '';
    }
    await pause(PACE.rest);
    if (gone()) return '';
    pressing = true;
    press(page);
    await pause(PACE.press);
    if (gone()) return '';
    pressing = false;
    await go(page, true);
    if (gone()) return '';
    // The run is over, so a visitor's own pointer counts again while the drawn one lingers.
    driven = false;
    void pause(PACE.leave).then(() => {
      if (gone()) return;
      ghost = null;
      if (over === id) over = null;
    });
    return note?.text ?? '';
  }

  onMount(() => () => {
    plays += 1;
    trip += 1;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    for (const { timer: started } of Object.values(loads)) clearTimeout(started);
  });
</script>

{#snippet mark(page: Page)}
  {#if early && loads[page.id]}
    <i class="early" class:is-ready={loads[page.id].ready} class:is-hidden={!showLoads} style:--ms={`${loads[page.id].ms}ms`} aria-hidden="true"></i>
  {/if}
{/snippet}

<div
  class="stage ui-well"
  role="presentation"
  bind:this={stageEl}
  onpointerdowncapture={(e) => e.isTrusted && driven && ontake()}
  onkeydowncapture={(e) => e.isTrusted && driven && ontake()}
  onfocusincapture={() => driven && ontake()}
>
  <div class="tabs" aria-hidden="true">
    <span class="tab">
      {#if going}
        <span class="spinner"></span>
        <span class="tab-name">Loading</span>
      {:else}
        <svg viewBox="0 0 16 16"><path d="M1.5 9.5h13L12.5 13h-9ZM8 9.5V2.5l4 4.5H8" /></svg>
        <span class="tab-name">{titleOf(open)} · Harbour Rowing</span>
      {/if}
    </span>
  </div>
  <div class="site">
    <nav aria-label="Harbour Rowing">
      <ul>
        {#each PAGES as page (page.id)}
          <li>
            <svelte:element
              this={page.acts ? 'button' : 'a'}
              role={page.acts ? 'button' : 'link'}
              type={page.acts ? 'button' : undefined}
              href={page.acts ? undefined : `#${uid}-${page.id}`}
              class="link"
              class:is-over={over === page.id}
              data-id={page.id}
              aria-current={page === open ? 'page' : undefined}
              onpointerenter={(e: PointerEvent) => {
                if (!pointed(e)) return;
                ghost = null;
                over = page.id;
                consider(page);
              }}
              onpointerleave={(e: PointerEvent) => pointed(e) && leave()}
              onpointerdown={(e: PointerEvent) => e.button === 0 && press(page)}
              onfocus={() => !driven && consider(page)}
              onblur={() => !driven && leave()}
              onkeydown={blockHeldEnter}
              onclick={(e: MouseEvent) => onClick(e, page)}
            >
              {page.name}
              {@render mark(page)}
            </svelte:element>
          </li>
        {/each}
      </ul>
    </nav>
    <article class="page" class:is-old={going !== null} aria-busy={going !== null} aria-labelledby={`${uid}-title`}>
      <h2 class="title" id={`${uid}-title`}>{titleOf(open)}</h2>
      <p class="text">{open.text}</p>
      {#if open.facts.length}
        <dl>
          {#each open.facts as [term, value], i (i)}
            <div>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          {/each}
        </dl>
      {/if}
    </article>
  </div>

  {#if ghost}
    <svg
      class="ghost"
      class:is-pressing={pressing}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style:left={`${ghost.x}px`}
      style:top={`${ghost.y}px`}
    >
      <path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z" />
    </svg>
  {/if}
</div>

<div class="ui-meter">
  <span class="ui-meter-label">{line ? line.page.name : 'No load yet'}</span>
  <span class="line" aria-hidden="true">
    <span class="ui-meter-track">
      {#if line}
        <i class="part is-early" style:width={`${(before / line.ms) * 100}%`}></i>
        <i class="part is-late" style:left={`${(before / line.ms) * 100}%`} style:width={`${((done - before) / line.ms) * 100}%`}></i>
      {/if}
    </span>
    {#if line && line.click !== null}
      <i class="click" style:left={`${Math.min(line.click / line.ms, 1) * 100}%`}></i>
    {/if}
  </span>
  <span class="ui-meter-value">{span(line?.ms ?? delay)}</span>
</div>

<p class="ui-stats">
  <span class="ui-stat">
    Early
    <span class="ui-count" class:is-ok={before >= HEAD_START_MS}>{span(before)}</span>
  </span>
  <span class="ui-stat">
    Waited
    <span
      class="ui-count"
      class:is-ok={waited !== null && waited <= INSTANT_MS}
      class:is-error={note?.tone === 'miss'}
    >
      {span(waited ?? 0)}
    </span>
  </span>
  <span class="ui-stat">Unused <span class="ui-count">{unused}</span></span>
</p>

<p
  class="ui-hint"
  class:is-hit={hint?.tone === 'hit'}
  class:is-miss={hint?.tone === 'miss'}
  aria-hidden={said && hint === note ? 'true' : undefined}
>
  {#if hint}
    <span>{hint.text}</span>
  {:else}
    <span class="ui-hint-pointer">Go to a page in the menu and click it.</span>
    <span class="ui-hint-touch">Tap a page. Then press Play it in both to see a pointer do it.</span>
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .stage {
    position: relative;
    flex: none;
    overflow: hidden;
  }

  .stage::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px var(--ui-line);
    pointer-events: none;
  }

  .tabs {
    height: 38px;
    padding: 6px 8px 0;
  }

  .tab {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    max-width: 100%;
    height: 33px;
    padding: 0 14px 0 10px;
    border-radius: 9px 9px 0 0;
    position: relative;
    z-index: 1;
    border: 1px solid var(--ui-line);
    border-bottom: 0;
    background: var(--ui-surface);
    font-size: var(--fs-label);
    font-weight: 500;
  }

  .tab-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .tab svg {
    flex: none;
    width: 14px;
    height: 14px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .spinner {
    flex: none;
    width: 14px;
    height: 14px;
    border: 2px solid var(--ui-line);
    border-top-color: var(--ui-accent);
    border-radius: 50%;
    animation: poi-spin 760ms linear infinite;
  }

  .site {
    position: relative;
    display: grid;
    grid-template-columns: 112px minmax(0, 1fr);
    background: var(--ui-surface);
    border-top: 1px solid var(--ui-line);
  }

  nav {
    padding: 4px;
    border-right: 1px solid var(--ui-line);
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .link {
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    height: 44px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--r-chip);
    background: transparent;
    color: var(--ui-ink);
    font: inherit;
    font-size: var(--fs-small);
    font-weight: 500;
    text-align: left;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  .link.is-over {
    background: var(--ui-sunken);
  }

  .link[aria-current='page'] {
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
    font-weight: 600;
  }

  .link:focus-visible {
    outline-offset: -2px;
  }

  /* The overlay: a page on its way before anyone has clicked. */
  .early {
    position: absolute;
    right: 10px;
    bottom: 5px;
    left: 10px;
    height: 4px;
    border-radius: var(--r-pill);
    background: var(--ui-line);
    overflow: hidden;
  }

  .early.is-hidden {
    visibility: hidden;
  }

  .early::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--ui-accent-vivid);
    transform-origin: left center;
    animation: poi-fill var(--ms) linear both;
  }

  .page {
    min-width: 0;
    padding: 16px;
  }

  .page.is-old {
    opacity: 0.45;
  }

  .title {
    font-size: 1.125rem;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: var(--tracking-tight);
  }

  .text {
    margin-top: 4px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.45;
  }

  dl {
    margin: 16px 0 0;
    border-top: 1px solid var(--ui-line);
    font-size: var(--fs-small);
  }

  dl div {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 0;
    border-bottom: 1px solid var(--ui-line);
  }

  dt {
    color: var(--ui-muted);
  }

  dd {
    margin: 0;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  .ui-meter-label {
    min-width: 5.4em;
  }

  .ui-meter-value {
    min-width: 6ch;
    text-align: right;
  }

  .line {
    position: relative;
    display: flex;
    flex: 1;
  }

  .ui-meter-track {
    position: relative;
    height: 8px;
  }

  .part {
    position: absolute;
    top: 0;
    bottom: 0;
  }

  .part.is-early {
    left: 0;
    background: var(--ui-accent-vivid);
  }

  .part.is-late {
    background: var(--ui-muted);
  }

  .click {
    position: absolute;
    top: -5px;
    bottom: -5px;
    width: 3px;
    margin-left: -1.5px;
    border-radius: var(--r-pill);
    background: var(--ui-ink);
    box-shadow: 0 0 0 1.5px var(--ui-surface);
  }

  .ui-stats {
    gap: var(--s-2) 14px;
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
    transform-origin: 4px 2px;
    transition: transform var(--t-press) var(--ease-press);
    pointer-events: none;
  }

  .ghost.is-pressing {
    transform: scale(0.84);
  }

  @keyframes poi-fill {
    from {
      transform: scaleX(0);
    }
  }

  @keyframes poi-spin {
    to {
      transform: rotate(1turn);
    }
  }

  /* Without motion the tab's word says a page is loading, and a bar appears once its page is in. */
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      display: none;
    }

    .early:not(.is-ready) {
      visibility: hidden;
    }
  }
</style>
