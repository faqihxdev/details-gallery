<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { coverScale, distance, isSettled, place, pullFor, stepSpring, type Body, type Rect } from './flight';
  import Picture from '../../components/Picture.svelte';
  import { ART, PICTURES } from '../../components/pictures';

  interface Props {
    mode: 'cut' | 'grow';
    /** Playback rate: 1 is real time, 0.25 is quarter speed. */
    speed: number;
  }

  /** A picture out of its tile. A still one fades in where it ends up, for people who asked for less motion. */
  interface Flight {
    index: number;
    still: boolean;
  }

  const COLUMNS = 3;
  const CORNER = 8;
  const MARK_MS = 1400;

  let { mode, speed }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let viewEl: HTMLDivElement | undefined = $state();
  let gridEl: HTMLUListElement | undefined = $state();
  let pageEl: HTMLElement | undefined = $state();
  let heroEl: HTMLDivElement | undefined = $state();
  let wordsEl: HTMLDivElement | undefined = $state();
  let backEl: HTMLButtonElement | undefined = $state();

  /** The picture people asked for, and the one whose page is drawn, which stays until it has faded. */
  let openIndex = $state<number | null>(null);
  let pageIndex = $state<number | null>(null);
  let flights = $state<Flight[]>([]);
  let tabStop = $state(0);
  let marked = $state<number | null>(null);
  let opened = $state(0);
  let jumps = $state(0);
  let result = $state('');
  let tone = $state<'hit' | 'miss' | null>(null);

  const bodies = new Map<number, Body>();
  const homes = new Map<number, Rect>();
  const flyers: (HTMLButtonElement | undefined)[] = $state([]);
  const veil: Body = { x: 0, v: 0 };
  let hero: Rect = { x: 0, y: 0, width: 1, height: 1 };
  let pull = pullFor(1);
  let frame = 0;
  let lastFrameAt = 0;
  let markTimer = 0;

  const grows = $derived(mode === 'grow');
  const page = $derived(pageIndex === null ? null : PICTURES[pageIndex]);

  const tileEl = (index: number) => gridEl?.querySelectorAll<HTMLButtonElement>('.tile')[index];
  const aimOf = (index: number) => (openIndex === index ? 1 : 0);
  const isAway = (index: number) => flights.some((flight) => flight.index === index && !flight.still);

  $effect(() => {
    const el = viewEl;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      measure();
      render();
    });
    observer.observe(el);
    return () => observer.disconnect();
  });

  /** Both ends of every trip. A tile's place is kept as it is in the list, so scrolling needs no new measure. */
  function measure() {
    if (heroEl) hero = { x: heroEl.offsetLeft, y: heroEl.offsetTop, width: heroEl.offsetWidth, height: heroEl.offsetHeight };
    for (const { index } of flights) {
      const tile = tileEl(index);
      if (tile) homes.set(index, { x: tile.offsetLeft, y: tile.offsetTop, width: tile.offsetWidth, height: tile.offsetHeight });
    }
  }

  function homeOf(index: number): Rect {
    const home = homes.get(index) ?? hero;
    return { ...home, y: home.y - (gridEl?.scrollTop ?? 0) };
  }

  function isOutOfSight(index: number): boolean {
    const { y, height } = homeOf(index);
    return y + height <= 0 || y >= (gridEl?.clientHeight ?? 0);
  }

  /** Brings a tile into the album's view, so a picture never goes home to somewhere out of sight. */
  function reveal(index: number) {
    const home = homes.get(index);
    if (!gridEl || !home) return;
    const top = home.y - CORNER;
    const foot = home.y + home.height + CORNER - gridEl.clientHeight;
    gridEl.scrollTop = Math.max(foot, Math.min(top, gridEl.scrollTop));
  }

  function render() {
    if (pageEl) pageEl.style.opacity = veil.x.toFixed(3);
    if (wordsEl) wordsEl.style.opacity = Math.max(0, (veil.x - 0.7) / 0.3).toFixed(3);
    const full = coverScale(hero);
    for (const { index, still } of flights) {
      const el = flyers[index];
      const body = bodies.get(index);
      if (!el || !body) continue;
      const { transform, clip } = place(homeOf(index), hero, still ? 1 : body.x, CORNER);
      el.style.width = `${ART.width * full}px`;
      el.style.height = `${ART.height * full}px`;
      el.style.transform = transform;
      el.style.clipPath = clip;
      el.style.opacity = still ? body.x.toFixed(3) : '1';
    }
  }

  function step(now: number) {
    // The cap makes a slow frame, or a background tab, hold the picture back instead of making it jump.
    const seconds = (Math.min(now - lastFrameAt, 32) / 1000) * speed;
    lastFrameAt = now;

    let moving = false;
    const move = (body: Body, target: number) => {
      stepSpring(body, target, pull, seconds);
      if (!isSettled(body, target)) {
        moving = true;
        return;
      }
      body.x = target;
      body.v = 0;
    };

    move(veil, openIndex === null ? 0 : 1);
    for (const { index } of flights) {
      const body = bodies.get(index);
      if (body) move(body, aimOf(index));
    }
    render();
    land();
    frame = moving ? requestAnimationFrame(step) : 0;
  }

  /** Hands each picture that is home back to its tile, and takes the page away once it has faded. */
  function land() {
    const out = flights.filter(({ index }) => aimOf(index) === 1 || (bodies.get(index)?.x ?? 0) > 0);
    if (out.length !== flights.length) flights = out;
    if (openIndex === null && veil.x === 0) pageIndex = null;
  }

  function start() {
    if (frame) return;
    lastFrameAt = performance.now();
    frame = requestAnimationFrame(step);
  }

  /** Without: everything is where it ends up in the next frame. */
  function cut() {
    veil.x = openIndex === null ? 0 : 1;
    for (const { index } of flights) bodies.set(index, { x: aimOf(index), v: 0 });
    render();
    land();
  }

  function send(index: number, from: Body) {
    flights = [...flights.filter((flight) => flight.index !== index), { index, still: prefersReducedMotion.current }];
    bodies.set(index, from);
  }

  /** Readies a picture that is out of its tile to turn round, wherever it has got to. False when it is at home. */
  function turn(index: number): boolean {
    const flight = flights.find((item) => item.index === index);
    if (flight) flight.still = prefersReducedMotion.current;
    return flight !== undefined;
  }

  const midway = (index: number): number | null => {
    const x = bodies.get(index)?.x ?? 0;
    return flights.some((flight) => flight.index === index) && x > 0.01 && x < 0.99 ? Math.round(x * 100) : null;
  };

  async function open(index: number) {
    if (openIndex !== null) return;
    const { name } = PICTURES[index];
    const at = midway(index);

    clearTimeout(markTimer);
    marked = null;
    opened += 1;
    pull = pullFor(opened);
    if (!turn(index)) send(index, { x: 0, v: 0 });
    openIndex = index;
    pageIndex = index;
    tabStop = index;

    await tick();
    measure();
    if (grows) {
      render();
      start();
      tone = 'hit';
      if (prefersReducedMotion.current) result = `The page faded in, and ${name} did not travel.`;
      else if (at !== null) result = `${name} turned round at ${at}% and grew back into the page.`;
      else result = `${name} grew from its place into the page.`;
    } else {
      jumps += 1;
      tone = 'miss';
      result = `${name} jumped ${Math.round(distance(homeOf(index), hero))} px to the page in one frame.`;
      cut();
    }
    backEl?.focus({ preventScroll: true });
    if (stageEl) playTactile(stageEl, 'panel-open', 0.45);
  }

  async function back() {
    if (openIndex === null) return;
    const index = openIndex;
    const { name } = PICTURES[index];
    const at = midway(index);
    if (isOutOfSight(index)) reveal(index);
    const jump = Math.round(distance(homeOf(index), hero));

    turn(index);
    openIndex = null;
    if (grows) {
      start();
      tone = 'hit';
      if (prefersReducedMotion.current) {
        result = `The page faded out, and the ring marks ${name}.`;
        marked = index;
        markTimer = window.setTimeout(() => (marked = null), MARK_MS);
      } else if (at !== null) result = `${name} turned round at ${at}% and went back to its place.`;
      else result = `${name} shrank back into its place.`;
    } else {
      jumps += 1;
      tone = 'miss';
      result = `${name} jumped ${jump} px back to its place in one frame.`;
      cut();
    }

    await tick();
    tileEl(index)?.focus({ preventScroll: true });
    if (stageEl) playTactile(stageEl, 'panel-close', 0.45);
  }

  /** A different picture is different content, so on both sides it simply takes the last one's place. */
  async function next() {
    if (openIndex === null) return;
    const last = openIndex;
    const index = (last + 1) % PICTURES.length;

    flights = flights.filter((flight) => flight.index !== last);
    send(index, { x: 1, v: 0 });
    openIndex = index;
    pageIndex = index;
    tabStop = index;
    tone = null;
    result = `${PICTURES[index].name} is a different picture, so it cut in. Go back from it.`;

    await tick();
    measure();
    reveal(index);
    render();
    if (stageEl) playTactile(stageEl, 'select', 0.6);
  }

  function onTileKeydown(e: KeyboardEvent, index: number) {
    const last = PICTURES.length - 1;
    const steps: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      ArrowDown: index + COLUMNS,
      ArrowUp: index - COLUMNS,
      Home: 0,
      End: last,
    };
    const to = steps[e.key];
    if (to === undefined) {
      blockHeldEnter(e);
      return;
    }
    e.preventDefault();
    if (to >= 0 && to <= last) tileEl(to)?.focus();
  }

  // Opening moves focus to Back and going back moves it to a tile, so a held Enter would
  // otherwise turn the picture round for as long as it repeats.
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
    if (frame) cancelAnimationFrame(frame);
    clearTimeout(markTimer);
  });
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div class="stage ui-well" bind:this={stageEl}>
  <div class="bar" class:is-page={openIndex !== null}>
    {#if openIndex === null}
      <span class="bar-title">Our trip</span>
      <span class="bar-note">{PICTURES.length} pictures</span>
    {:else}
      <button
        type="button"
        class="ui-btn ui-btn-sm bar-back"
        aria-keyshortcuts="Escape"
        bind:this={backEl}
        onkeydown={blockHeldEnter}
        onclick={back}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.75 3.5 5.25 8l4.500 4.500" /></svg>
        Back
      </button>
      <span class="bar-note">{openIndex + 1} of {PICTURES.length}</span>
      <button type="button" class="ui-btn ui-btn-sm bar-next" aria-label="Next picture" onclick={next}>
        Next
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.25 3.5 10.75 8l-4.500 4.500" /></svg>
      </button>
    {/if}
  </div>

  <div class="view" bind:this={viewEl}>
    <ul class="grid" aria-label="Our trip" inert={openIndex !== null} bind:this={gridEl}>
      {#each PICTURES as picture, index (picture.name)}
        <li>
          <button
            type="button"
            class="tile"
            class:is-away={isAway(index)}
            class:is-marked={marked === index}
            tabindex={tabStop === index ? 0 : -1}
            aria-label={picture.name}
            onfocus={() => (tabStop = index)}
            onkeydown={(e) => onTileKeydown(e, index)}
            onclick={() => open(index)}
          >
            <span class="tile-art"><Picture {picture} /></span>
          </button>
        </li>
      {/each}
    </ul>

    {#if page}
      <article class="page" aria-label={page.name} inert={openIndex === null} bind:this={pageEl}>
        <div class="hero" role="img" aria-label={`Drawing: ${page.name}`} bind:this={heroEl}></div>
        <div class="words" bind:this={wordsEl}>
          <p class="words-name">{page.name}</p>
          <p class="words-when">{page.when}</p>
          <p class="words-note">{page.note}</p>
        </div>
      </article>
    {/if}

    <!-- A press on a picture going home lands on what is seen, not on the tile it is passing over. -->
    {#each flights as { index, still } (index)}
      <button
        type="button"
        class="flyer"
        class:is-under={openIndex !== null && openIndex !== index}
        class:is-homing={openIndex === null && !still}
        tabindex="-1"
        aria-hidden="true"
        bind:this={flyers[index]}
        onmousedown={(e) => e.preventDefault()}
        onclick={() => open(index)}
      >
        <Picture picture={PICTURES[index]} />
      </button>
    {/each}
  </div>

  <p class="vh" role="status">{result}</p>
</div>

<p class="ui-stats">
  <span class="ui-stat">Opened <span class="ui-count">{opened}</span></span>
  <span class="ui-stat">
    Jumps
    <span class="ui-count" class:is-ok={grows && opened > 0} class:is-error={jumps > 0}>{jumps}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={tone === 'hit'} class:is-miss={tone === 'miss'} aria-hidden={result ? 'true' : undefined}>
  {result || 'Press a picture, then go back. Keep your eye on it.'}
</p>

<style>
  .stage {
    position: relative;
    flex: 1 1 var(--stage-min);
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: var(--stage-min);
    padding: 1px;
    overflow: hidden;
    --stage-min: 304px;
  }

  /* On a framed mat the stage takes the height the card has left, so it can start lower. */
  @media (min-width: 720px) and (min-height: 600px) {
    .stage {
      --stage-min: 264px;
    }
  }

  .bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    height: 48px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .bar.is-page {
    padding: 0 var(--s-1);
  }

  .bar-title {
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .bar-note {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
  }

  .bar-back {
    padding: 0 var(--s-3) 0 var(--s-2);
  }

  .bar-next {
    padding: 0 var(--s-2) 0 var(--s-3);
  }

  .view {
    position: relative;
    flex: 1 1 0;
    min-height: 0;
    overflow: hidden;
    border-radius: 0 0 calc(var(--r-well) - 1px) calc(var(--r-well) - 1px);
  }

  .grid {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-content: start;
    gap: 6px;
    margin: 0;
    padding: 10px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    list-style: none;
  }

  .grid::-webkit-scrollbar {
    display: none;
  }

  .tile {
    display: block;
    position: relative;
    width: 100%;
    aspect-ratio: 1;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  /* The tile's place in the list is measured from the list. */
  .grid li {
    position: static;
    min-width: 0;
  }

  .tile-art {
    display: block;
    height: 100%;
    overflow: hidden;
    border-radius: inherit;
  }

  .tile.is-away .tile-art {
    visibility: hidden;
  }

  .tile::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 3px var(--ui-ink);
    opacity: 0;
    transition: opacity var(--t-quick) ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .tile:hover::after {
      opacity: 0.45;
    }
  }

  .tile:active::after {
    opacity: 0.8;
    transition-duration: var(--t-press);
  }

  .tile.is-away::after {
    opacity: 0;
    transition: none;
  }

  .tile.is-marked {
    box-shadow:
      0 0 0 2px var(--ui-sunken),
      0 0 0 5px var(--ui-accent-vivid);
  }

  .page {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    background: var(--ui-surface);
  }

  /* The words take the height they need, and the picture has the rest. */
  .hero {
    flex: 1 1 0;
    min-height: 0;
  }

  .words {
    flex: none;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: baseline;
    gap: var(--s-1) var(--s-3);
    padding: 10px 14px 14px;
  }

  .words-name {
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.014em;
  }

  .words-when {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    line-height: 1.3;
  }

  .words-note {
    grid-column: 1 / -1;
    font-size: var(--fs-small);
    line-height: 1.4;
    text-wrap: pretty;
  }

  .flyer {
    position: absolute;
    left: 0;
    top: 0;
    z-index: 3;
    padding: 0;
    border: 0;
    background: none;
    pointer-events: none;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    will-change: transform, clip-path;
  }

  .flyer.is-homing {
    pointer-events: auto;
  }

  /* A picture on its way home passes under one that has just been opened. */
  .flyer.is-under {
    z-index: 1;
  }
</style>
