<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import Picture from './Picture.svelte';
  import { PHOTOS, WANTED, between, nameOf, type Photo } from './photos';

  interface Props {
    /** single: a Shift-click is a click. range: it takes every photo since the last plain click. */
    mode: 'single' | 'range';
    /** Marks the photo a range would start from. */
    showStart?: boolean;
    /** Runs when a visitor acts in this window. */
    ontake: () => void;
  }

  let { mode, showStart = false, ontake }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let ticked = $state<string[]>([]);
  /** The last photo clicked without Shift, what that click did, and what was ticked after it. */
  let start = $state<{ photo: Photo; on: boolean; ticked: string[] } | null>(null);
  let clicks = $state(0);
  let note = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });
  let said = $state('');
  let ghost = $state<{ x: number; y: number; down: boolean; shift: boolean } | null>(null);

  let shiftSpace = false;
  /** Each play of the tray's clicks has a number, so a newer one or a reset ends it. */
  let plays = 0;
  let playing = false;

  const found = $derived(WANTED.filter((id) => ticked.includes(id)).length);
  const done = $derived(found === WANTED.length && ticked.length === found);

  /** The tray reads both results out itself, so a window it plays stays quiet. */
  async function announce(text: string) {
    said = '';
    if (playing) return;
    await tick();
    said = text;
  }

  function onKeyDown(e: KeyboardEvent) {
    // Firefox leaves Shift off the click that Space makes, so it is read from the key.
    if (e.key === ' ') shiftSpace = e.shiftKey;
  }

  function onClick(e: MouseEvent & { currentTarget: HTMLInputElement }, photo: Photo) {
    const box = e.currentTarget;
    const shift = e.shiftKey || (e.detail === 0 && shiftSpace);
    shiftSpace = false;
    clicks += 1;

    let text: string;
    let tone: 'hit' | 'miss' | undefined;
    let ranged = false;

    if (mode === 'range' && shift && start) {
      const { on } = start;
      const range = between(start.photo.id, photo.id);
      const ids = range.map((item) => item.id);
      const rest = start.ticked.filter((id) => !ids.includes(id));
      ticked = on ? [...rest, ...ids] : rest;
      ranged = true;
      tone = 'hit';
      const verb = on ? 'Ticked' : 'Cleared';
      text =
        range.length === 1
          ? `${verb} the photo from ${photo.time}.`
          : `${verb} ${range.length} photos, from ${range[0].time} to ${range[range.length - 1].time}.`;
    } else {
      const on = !ticked.includes(photo.id);
      ticked = on ? [...ticked, photo.id] : ticked.filter((id) => id !== photo.id);
      start = { photo, on, ticked };
      text = `${on ? 'Ticked' : 'Cleared'} the photo from ${photo.time}.`;
      if (shift && mode === 'single') {
        tone = 'miss';
        text += ' Shift made no difference.';
      }
    }

    // The browser has already flipped this box. In a range it may have to stay as it was, and
    // Svelte writes nothing for a value that did not change.
    box.checked = ticked.includes(photo.id);
    playTactile(box, box.checked ? 'check-on' : 'check-off', 0.6);

    if (done) {
      text = `Ticked all ${WANTED.length} screenshots in ${clicks} clicks.`;
      tone = mode === 'range' ? 'hit' : undefined;
    }
    note = { text, tone };
    // A screen reader reads the box itself, so a plain click adds only the count.
    void announce(`${ranged || tone || done ? `${text} ` : ''}${ticked.length} selected.`);
  }

  /** Ends the tray's clicks where they are. */
  export function stop() {
    plays += 1;
    playing = false;
    ghost = null;
  }

  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  /** Selects the screenshots with a drawn pointer and the clicks a mouse sends. */
  export async function play(): Promise<string> {
    stop();
    const run = plays;
    playing = true;
    ticked = [];
    start = null;
    clicks = 0;
    note = { text: '' };
    said = '';
    await tick();

    const stage = stageEl;
    if (!stage) return '';
    const targets = mode === 'range' ? [WANTED[0], WANTED[WANTED.length - 1]] : WANTED;
    const boxes = targets.map((id) => stage.querySelector<HTMLInputElement>(`input[value="${id}"]`));
    let from: { x: number; y: number } | undefined;

    for (const [i, box] of boxes.entries()) {
      if (!box) return '';
      const shift = mode === 'range' && i > 0;
      const frame = stage.getBoundingClientRect();
      const tile = box.getBoundingClientRect();
      const to = { x: tile.left - frame.left + tile.width * 0.55, y: tile.top - frame.top + tile.height * 0.5 };
      const begin = from ?? { x: to.x - 40, y: to.y + 90 };
      const still = prefersReducedMotion.current;
      const ms = 150 + Math.hypot(to.x - begin.x, to.y - begin.y) * 1.4;
      const began = performance.now();
      for (let t = 0; t < 1; ) {
        await new Promise(requestAnimationFrame);
        if (run !== plays) return '';
        t = Math.min(1, (performance.now() - began) / ms);
        const along = still ? 1 : 1 - (1 - t) ** 3;
        ghost = { x: begin.x + (to.x - begin.x) * along, y: begin.y + (to.y - begin.y) * along, down: false, shift };
      }
      ghost = { ...to, down: true, shift };
      box.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, shiftKey: shift }));
      await pause(90);
      if (run !== plays) return '';
      ghost = { ...to, down: false, shift };
      from = to;
    }

    const result = note.text;
    playing = false;
    await pause(500);
    if (run !== plays) return '';
    ghost = null;
    return result;
  }

  onDestroy(() => {
    plays += 1;
  });
</script>

<div
  class="stage ui-well"
  role="presentation"
  bind:this={stageEl}
  onkeydowncapture={ontake}
  onpointerdowncapture={ontake}
>
  <div class="bar">
    <h2 class="heading" id={`scr-${mode}`}>Recents</h2>
    <span class="selected">{ticked.length} selected</span>
  </div>
  <ul class="grid" aria-labelledby={`scr-${mode}`}>
    {#each PHOTOS as photo (photo.id)}
      <li class="tile" class:is-start={showStart && start?.photo.id === photo.id}>
        <input
          type="checkbox"
          value={photo.id}
          aria-label={nameOf(photo)}
          checked={ticked.includes(photo.id)}
          onkeydown={onKeyDown}
          onclick={(e) => onClick(e, photo)}
        />
        <span class="picture"><Picture drawing={photo.drawing} /></span>
        <span class="tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4 8.4 6.8 11.2 12 5.4" /></svg></span>
      </li>
    {/each}
  </ul>

  {#if ghost}
    <span class="ghost" class:is-down={ghost.down} aria-hidden="true" style:left={`${ghost.x}px`} style:top={`${ghost.y}px`}>
      <svg viewBox="0 0 24 24"><path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z" /></svg>
      {#if ghost.shift}<kbd class:is-left={ghost.x > (stageEl?.clientWidth ?? 0) - 72}>Shift</kbd>{/if}
    </span>
  {/if}
</div>

<p class="ui-stats">
  <span class="ui-stat">Clicks <span class="ui-count">{clicks}</span></span>
  <span class="ui-stat">
    Screenshots ticked
    <span class="ui-count found" class:is-ok={done}>{found} of {WANTED.length}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={note.tone === 'hit'} class:is-miss={note.tone === 'miss'} aria-hidden={said ? 'true' : undefined}>
  {#if note.text}
    <span>{note.text}</span>
  {:else}
    <span class="ui-hint-pointer">Click the first screenshot, then hold Shift and click the last.</span>
    <span class="ui-hint-touch">Press Tick the screenshots in both, below. A touch screen has no Shift key.</span>
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .stage {
    position: relative;
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 40px;
    padding: 0 12px;
  }

  .heading {
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .selected {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 6px;
    padding: 0 8px 8px;
  }

  .tile {
    position: relative;
    aspect-ratio: 1;
    border-radius: 8px;
  }

  /* The checkbox itself covers the tile: Firefox ignores a Shift-click on a label. */
  input {
    -webkit-appearance: none;
    appearance: none;
    position: absolute;
    inset: 0;
    z-index: 1;
    width: 100%;
    height: 100%;
    margin: 0;
    border-radius: inherit;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .picture {
    position: absolute;
    inset: 0;
    overflow: hidden;
    border-radius: inherit;
    box-shadow: 0 0 0 1px var(--ui-line);
    transition: transform var(--t-settle) var(--ease-settle);
  }

  .tick {
    position: absolute;
    top: 4px;
    left: 4px;
    display: grid;
    place-items: center;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #fff;
    box-shadow: inset 0 0 0 1.5px var(--ui-muted);
    color: #fff;
  }

  .tick svg {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  input:checked ~ .picture {
    box-shadow: 0 0 0 2.5px var(--ui-accent);
    transform: scale(0.84);
  }

  .tile:has(input:checked) {
    background: var(--ui-accent-strong);
  }

  input:checked ~ .tick {
    background: var(--ui-accent);
    box-shadow: 0 0 0 1.5px #fff;
  }

  .is-start::after {
    content: '';
    position: absolute;
    inset: -3px;
    z-index: 2;
    border: 1.5px dashed var(--ui-accent);
    border-radius: 11px;
    pointer-events: none;
  }

  .found {
    min-width: 5.6em;
  }

  .ghost {
    position: absolute;
    z-index: 3;
    margin: -2px 0 0 -4px;
    pointer-events: none;
  }

  .ghost svg {
    display: block;
    width: 24px;
    height: 24px;
    fill: #111922;
    stroke: #fff;
    stroke-width: 1.8;
    stroke-linejoin: round;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
    transform-origin: 4px 2px;
    transition: transform var(--t-press) var(--ease-press);
  }

  .ghost.is-down svg {
    transform: scale(0.86);
  }

  .ghost kbd {
    position: absolute;
    top: 20px;
    left: 18px;
    padding: 2px 7px;
    border-radius: var(--r-chip);
    background: #111922;
    box-shadow: 0 0 0 1.5px #fff;
    color: #fff;
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    font-weight: 500;
    line-height: 1.4;
  }

  .ghost kbd.is-left {
    right: 22px;
    left: auto;
  }

  /* Five in a row would be under 44 px each. */
  @media (max-width: 350px) {
    .grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  @media (hover: hover) and (pointer: fine) {
    input:not(:checked):hover ~ .picture {
      box-shadow: 0 0 0 1.5px var(--ui-accent);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .picture,
    .ghost svg {
      transition: none;
    }
  }
</style>
