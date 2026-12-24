<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { cubicInOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { kickFor, outside, pullFor, SLOP, SPRING_MS, speedAt, springAt, stretch, type Sample } from './edges';
  import Photo from './Photo.svelte';
  import { LAST, OPENING, PHOTOS } from './photos';

  interface Props {
    /** With follows a pull past either end and springs back. Without stops there. */
    gives: boolean;
    showLines?: boolean;
  }

  interface Drag {
    by: 'pointer' | 'finger';
    /** Where the strip would be if it had no ends, when it was pressed. */
    from: number;
    /** 0 until the press has moved far enough to be a drag, then which way it set off. */
    way: 0 | 1 | -1;
    /** The strip was still moving when it was pressed. */
    caught: boolean;
    /** The furthest pull past an end so far: negative before the first photo, positive after the last. */
    pull: number;
    /** Where the strip was seen, which sets the speed it springs back at. */
    samples: Sample[];
    /** The same without the stretch, which picks the photo, so both cards pick the same one. */
    inside: Sample[];
  }

  /** A photo's share of the window, the gap between photos, and the room at the window's edges, in px. */
  const SHARE = 0.62;
  const GAP = 10;
  const EDGE = 12;
  /** A pull this short past an end is not worth a word. */
  const LEAST_PULL = 8;
  /** A flick is let go early and lands where it was heading, this many seconds on. */
  const CARRY = 0.12;
  /** How far a press of an arrow nudges the strip past its end, in px. */
  const NUDGE = 24;
  const AGAIN_MS = 1200;
  const LINE_EVERY = 50;

  let { gives, showLines = false }: Props = $props();

  const uid = $props.id();
  const titleId = `se-title-${uid}`;

  let stageEl: HTMLDivElement | undefined = $state();

  let index = $state(OPENING);
  /** How far along the strip is, in px, while it is held or moving. At rest, `index` says where it is. */
  let at = $state(0);
  let held = $state(false);
  let moving = $state(false);
  let size = $state(0);
  let finger = $state<{ x: number; down: boolean } | null>(null);
  /** Which end answered with a bar, for people who asked for less motion. */
  let lit = $state<'start' | 'end' | null>(null);

  let pulled = $state(0);
  let moved = $state(0);
  let result = $state<{ text: string; tone?: 'hit' | 'miss' } | null>(null);
  let spoken = $state('');

  let drag: Drag | null = null;
  let press: { id: number; x: number } | null = null;
  let frame = 0;
  let pace = 0;
  /** A nudge asked for while the strip is still on its way to that end, in px. */
  let owed = 0;
  let playRun = 0;
  let litTimer = 0;
  let nudgedAt = -Infinity;
  let nudgeSize = 1;

  const place = $derived(held || moving ? `${-at}px` : undefined);

  const step = () => size * SHARE + GAP;
  const end = () => step() * LAST + size * SHARE - size;
  const stop = (i: number) => Math.min(i * step(), end());
  const bounded = (value: number) => Math.min(Math.max(value, 0), end());
  /** How far the strip is stretched past an end now, and so how much room there is to draw the lines in. */
  const past = $derived(held || moving ? outside(at, end()) : 0);
  const lines = $derived(past === 0 ? 0 : Math.floor(pullFor(Math.abs(past), size) / LINE_EVERY));
  const px = (value: number) => Math.round(Math.abs(value));

  function say(text: string, tone?: 'hit' | 'miss', speak = true) {
    result = { text, tone };
    if (!speak) return;
    spoken = '';
    void tick().then(() => (spoken = text));
  }

  // ---------- Moving ----------

  function halt() {
    cancelAnimationFrame(frame);
    moving = false;
    owed = 0;
  }

  const restingAt = () => (held || moving ? at : stop(index));

  /** Springs to a photo from wherever the strip is, at the speed it has. */
  function settle(to: number, from = restingAt(), speed = moving ? pace : 0) {
    halt();
    held = false;
    index = to;
    if (prefersReducedMotion.current) return;
    const target = stop(to);
    const start = performance.now();
    at = from;
    moving = true;
    const run = (now: number) => {
      const ms = Math.max(0, now - start);
      const next = springAt(from, target, speed, ms / 1000);
      at = gives ? next.at : bounded(next.at);
      pace = next.speed;
      if (owed !== 0 && Math.abs(target - at) <= NUDGE) kick(owed);
      else if (ms < SPRING_MS) frame = requestAnimationFrame(run);
      else moving = false;
    };
    frame = requestAnimationFrame(run);
  }

  /** Sends the strip `reach` px past the end it is at, whichever side of it the strip is on now. */
  function kick(reach: number) {
    const way = Math.sign(reach);
    settle(index, restingAt(), way * kickFor(Math.abs(reach), way * (restingAt() - stop(index))));
  }

  function nudge(way: 1 | -1) {
    if (prefersReducedMotion.current) {
      clearTimeout(litTimer);
      lit = way > 0 ? 'end' : 'start';
      litTimer = window.setTimeout(() => (lit = null), 900);
      return;
    }
    // Asked again at once, the end answers more quietly each time.
    const now = performance.now();
    nudgeSize = now - nudgedAt < AGAIN_MS ? Math.max(0.35, nudgeSize * 0.7) : 1;
    nudgedAt = now;
    const reach = way * NUDGE * nudgeSize;
    if (Math.abs(restingAt() - stop(index)) > NUDGE) owed = reach;
    else kick(reach);
  }

  function go(way: 1 | -1, repeat = false) {
    if (press) return;
    stopPlay();
    const to = index + way;
    if (to >= 0 && to <= LAST) {
      settle(to);
      if (stageEl) playTactile(stageEl, 'select');
      say(`Photo ${to + 1} of ${PHOTOS.length}: ${PHOTOS[to].name}.`);
      return;
    }
    if (repeat) return;
    const where = way > 0 ? 'the last photo' : 'the first photo';
    if (!gives) {
      say(`Already at ${where}. Nothing moved.`, 'miss');
      return;
    }
    nudge(way);
    say(`Already at ${where}. ${prefersReducedMotion.current ? 'The edge lit up.' : 'It gave a little and came back.'}`, 'hit');
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    go(event.key === 'ArrowRight' ? 1 : -1, event.repeat);
  }

  // ---------- The drag, whatever moves it ----------

  function begin(by: Drag['by'], t: number) {
    const now = restingAt();
    const past = outside(now, end());
    // Caught while it is stretched, it stays under the finger, as far out as that pull would hold it.
    const from = now - past + Math.sign(past) * pullFor(Math.abs(past), size);
    drag = { by, from, way: 0, caught: moving, pull: 0, samples: [{ t, at: now }], inside: [{ t, at: bounded(now) }] };
    if (!moving) return;
    halt();
    at = now;
    held = true;
  }

  function follow(dx: number, t: number) {
    const d = drag;
    if (!d) return;
    if (d.way === 0) {
      if (Math.abs(dx) < SLOP) return;
      d.way = dx > 0 ? 1 : -1;
      held = true;
      pulled = 0;
      moved = 0;
      if (stageEl) playTactile(stageEl, 'lift', 0.6);
    }
    const free = d.from - (dx - d.way * SLOP);
    const past = outside(free, end());
    const give = gives ? Math.sign(past) * stretch(Math.abs(past), size) : 0;
    at = bounded(free) + give;
    d.samples.push({ t, at });
    d.inside.push({ t, at: bounded(free) });
    if (Math.abs(past) > Math.abs(d.pull)) {
      d.pull = past;
      pulled = px(past);
      moved = px(give);
    }
  }

  /** The drag was taken away and never let go, so the strip returns to its photo. */
  function abort() {
    if (!drag) return;
    drag = null;
    if (held) settle(index, at, 0);
  }

  function finish(t: number, speak = true) {
    const d = drag;
    if (!d) return;
    drag = null;
    if (!held) return;
    const speed = d.way === 0 ? 0 : speedAt(d.samples, t);
    const heading = bounded(bounded(at) + (d.way === 0 ? 0 : speedAt(d.inside, t)) * CARRY);
    let to = 0;
    for (let i = 1; i <= LAST; i += 1) {
      if (Math.abs(stop(i) - heading) < Math.abs(stop(to) - heading)) to = i;
    }
    settle(to, at, speed);
    if (d.way === 0) return;
    if (stageEl) playTactile(stageEl, 'drop');

    const where = d.pull > 0 ? 'the last photo' : 'the first photo';
    if (Math.abs(d.pull) < LEAST_PULL) {
      say(`Photo ${to + 1} of ${PHOTOS.length}: ${PHOTOS[to].name}.`, undefined, speak);
    } else if (gives) {
      const back = prefersReducedMotion.current ? 'went back' : 'sprang back';
      say(`Pulled ${pulled} px past ${where}. It gave ${moved} px and ${back}.`, 'hit', speak);
    } else {
      say(`Pulled ${pulled} px past ${where}. Nothing moved.`, 'miss', speak);
    }
  }

  // ---------- The visitor's pointer ----------

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    stopPlay();
    press = { id: event.pointerId, x: event.clientX };
    // The strip keeps the pointer from here on, even once it has left the window.
    stageEl?.setPointerCapture(event.pointerId);
    begin('pointer', event.timeStamp);
  }

  function onPointerMove(event: PointerEvent) {
    if (press?.id === event.pointerId) follow(event.clientX - press.x, event.timeStamp);
  }

  function onPointerUp(event: PointerEvent) {
    if (press?.id !== event.pointerId) return;
    press = null;
    finish(event.timeStamp);
  }

  function onPointerLost(event: PointerEvent) {
    if (press?.id !== event.pointerId) return;
    press = null;
    abort();
  }

  // ---------- The finger that plays by itself ----------

  /** Calls `draw` with the ms gone, up to `time`. Resolves false when something else took over. */
  function during(time: number, run: number, draw?: (ms: number) => void): Promise<boolean> {
    return new Promise((done) => {
      const start = performance.now();
      const next = (now: number) => {
        if (run !== playRun) {
          done(false);
          return;
        }
        const ms = Math.min(time, Math.max(0, now - start));
        draw?.(ms);
        if (ms < time) requestAnimationFrame(next);
        else done(true);
      };
      requestAnimationFrame(next);
    });
  }

  function stopPlay() {
    playRun += 1;
    finger = null;
    if (drag?.by === 'finger') abort();
  }

  export const isHeld = () => press !== null;

  /** Brings the strip to where the drag starts. Resolves false when the visitor took over. */
  export async function ready(): Promise<boolean> {
    stopPlay();
    result = null;
    if (index === OPENING && !moving) return true;
    settle(OPENING);
    return during(prefersReducedMotion.current ? 0 : SPRING_MS + 60, playRun);
  }

  /** Drags the strip past its end through the same code a real drag uses, and gives back the result line. */
  export async function play(): Promise<string> {
    if (press) return '';
    stopPlay();
    const run = playRun;
    const still = prefersReducedMotion.current;
    const from = EDGE + size * 0.88;
    const length = end() - stop(OPENING) + size * 0.42 + SLOP;

    finger = { x: from, down: false };
    if (!(await during(still ? 0 : 320, run))) return '';
    const start = performance.now();
    begin('finger', start);
    const reach = (share: number, ms: number) => {
      follow(-length * share, start + ms);
      finger = { x: from - length * share, down: true };
    };
    if (still) reach(1, 0);
    else if (!(await during(1100, run, (ms) => reach(cubicInOut(ms / 1100), ms)))) return '';
    // Held for a moment, so the end can be seen.
    if (!(await during(still ? 1200 : 450, run))) return '';
    finish(performance.now(), false);
    finger = { x: from - length, down: false };
    const text = result?.text ?? '';
    if (!(await during(still ? 0 : 260, run))) return '';
    finger = null;
    return text;
  }

  onMount(() => {
    const fit = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width - EDGE * 2;
      if (width === size) return;
      // Every place was measured at the old width, so whatever is moving lands on its photo at once.
      stopPlay();
      press = null;
      drag = null;
      held = false;
      halt();
      size = width;
    });
    if (stageEl) fit.observe(stageEl);
    return () => {
      fit.disconnect();
      playRun += 1;
      cancelAnimationFrame(frame);
      clearTimeout(litTimer);
    };
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section class="se-album" aria-labelledby={titleId} onkeydown={onKeydown}>
  <div class="se-head">
    <p class="se-title" id={titleId}>Lisbon</p>
    <p class="se-count">Photo {index + 1} of {PHOTOS.length}</p>
    <div class="se-arrows">
      <button type="button" class="ui-btn se-arrow" aria-label="Previous photo" aria-disabled={index === 0} onclick={() => go(-1)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5" /></svg>
      </button>
      <button type="button" class="ui-btn se-arrow" aria-label="Next photo" aria-disabled={index === LAST} onclick={() => go(1)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
      </button>
    </div>
  </div>

  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div
    class="se-stage ui-well"
    class:is-held={held}
    role="group"
    aria-label="Photo strip"
    tabindex="0"
    style:--share={SHARE}
    style:--gap={`${GAP}px`}
    style:--edge={`${EDGE}px`}
    bind:this={stageEl}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onlostpointercapture={onPointerLost}
  >
    {#if gives && showLines && past !== 0}
      <div class="se-lines" class:is-end={past > 0} style:width={`${EDGE + Math.abs(past)}px`} aria-hidden="true">
        {#each { length: lines }, line (line)}
          <i style:--x={`${EDGE + stretch((line + 1) * LINE_EVERY, size)}px`}></i>
        {/each}
      </div>
    {/if}
    <ul class="se-strip" style:--i={index} style:--last={LAST} style:translate={place}>
      {#each PHOTOS as { name, scene } (scene)}
        <li><Photo {name} {scene} /></li>
      {/each}
    </ul>
    {#if gives}
      <i class="se-lit" class:is-on={lit === 'start'} aria-hidden="true"></i>
      <i class="se-lit is-end" class:is-on={lit === 'end'} aria-hidden="true"></i>
    {/if}
    {#if finger}
      <i class="se-finger" class:is-down={finger.down} style:translate={`${finger.x}px 0`} aria-hidden="true"></i>
    {/if}
  </div>
</section>

{#if gives}
  <p class="ui-meter" class:is-off={!showLines} aria-hidden="true">
    <i class="se-key"></i>
    One line for every {LINE_EVERY} px you pull
  </p>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Past the end <span class="ui-count se-px">{pulled} px</span></span>
  <span class="ui-stat">Gave <span class="ui-count se-px">{moved} px</span></span>
</p>

<p class="ui-hint" class:is-hit={result?.tone === 'hit'} class:is-miss={result?.tone === 'miss'}>
  {result?.text ?? 'Drag the photos left, past the last one. Or press Next until they end.'}
</p>
<p class="vh" role="status">{spoken}</p>

<style>
  .se-album {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;
  }

  .se-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .se-title {
    font-weight: 700;
    letter-spacing: -0.014em;
  }

  .se-count {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-variant-numeric: tabular-nums;
  }

  .se-arrows {
    display: flex;
    gap: var(--s-2);
    margin-left: auto;
  }

  .se-arrow {
    width: 44px;
    padding: 0;
    touch-action: manipulation;
  }

  .se-arrow[aria-disabled='true'] {
    color: color-mix(in srgb, var(--ui-muted) 62%, transparent);
    cursor: default;
  }

  .se-arrow[aria-disabled='true']:active {
    transform: none;
  }

  .se-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 190px;
    overflow: hidden;
    container-type: inline-size;
    /* Sideways is the strip's. Up and down still scrolls the page. */
    touch-action: pan-y pinch-zoom;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    cursor: grab;
  }

  .se-stage.is-held {
    cursor: grabbing;
  }

  /* At rest the place follows from the photo alone, so it is right before the script runs and at any width. */
  .se-strip {
    --view: calc(100cqw - 2 * var(--edge));
    --step: calc(var(--view) * var(--share) + var(--gap));
    position: absolute;
    inset: var(--edge) auto var(--edge) var(--edge);
    display: flex;
    gap: var(--gap);
    translate: calc(-1 * min(var(--i) * var(--step), var(--last) * var(--step) - var(--view) * (1 - var(--share))));
  }

  .se-strip li {
    flex: none;
    width: calc(var(--view) * var(--share));
    overflow: hidden;
    border-radius: var(--r-chip);
  }

  .se-lines {
    position: absolute;
    inset: var(--edge) auto var(--edge) 0;
    overflow: hidden;
  }

  .se-lines.is-end {
    left: auto;
    right: 0;
  }

  .se-lines i {
    position: absolute;
    left: var(--x);
    top: 0;
    bottom: 0;
    width: 2px;
    border-radius: 1px;
    background: var(--ui-accent-vivid);
  }

  .se-lines.is-end i {
    left: auto;
    right: var(--x);
  }

  .se-key {
    flex: none;
    width: 2px;
    height: 16px;
    border-radius: 1px;
    background: var(--ui-accent-vivid);
  }

  .se-lit {
    position: absolute;
    left: 4px;
    top: var(--edge);
    bottom: var(--edge);
    width: 4px;
    border-radius: 2px;
    background: var(--ui-accent);
    opacity: 0;
    pointer-events: none;
  }

  .se-lit.is-end {
    left: auto;
    right: 4px;
  }

  .se-lit.is-on {
    opacity: 1;
  }

  /* The flat skin and outline of the hand on Thumb reach. */
  .se-finger {
    position: absolute;
    left: -17px;
    top: calc(58% - 17px);
    width: 34px;
    height: 34px;
    border: 1px solid #a27d68;
    border-radius: 50%;
    background: rgb(237 203 179 / 72%);
    transform: scale(1.25);
    opacity: 0.5;
    pointer-events: none;
    transition:
      transform var(--t-quick) var(--ease-press),
      opacity var(--t-quick) ease;
  }

  .se-finger.is-down {
    transform: none;
    opacity: 1;
  }

  .se-px {
    min-width: 5em;
  }
</style>
