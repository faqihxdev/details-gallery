<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { findStandIn, linesOf, loadWebFont, stackOf, type Kind, type Mode } from './fonts';

  interface Props {
    mode: Mode;
    kind: Kind;
    /** How long the web font takes to arrive, in milliseconds. */
    delay: number;
  }

  interface Outcome {
    text: string;
    tone?: 'hit' | 'miss';
  }

  interface Point {
    x: number;
    y: number;
  }

  let { mode, kind, delay }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let pageEl: HTMLDivElement | undefined = $state();
  let buttonEl: HTMLButtonElement | undefined = $state();
  let oldEl: HTMLSpanElement | undefined = $state();

  let run = $state(0);
  let arrived = $state(false);
  let failed = $state(false);
  /** The delay this run started with, as the slider may move while it plays. */
  let arrival = $state(0);
  let saved = $state(false);
  /** The local font in use, such as “Times at 112.7%”. Null when the device has none of them. */
  let standIn = $state<string | null | undefined>();
  let outcome = $state<Outcome | null>(null);
  /** Where the button was while the stand-in showed. */
  let old = $state<{ top: number; left: number; width: number; height: number } | null>(null);
  let said = $state('');
  let moved = 0;
  let pointer: Point | null = null;
  let sayTimer = 0;

  const label = $derived(standIn === undefined ? 'Stand-in' : (standIn ?? 'Unsized font'));

  function covers(el: Element | undefined, point: Point | null) {
    if (!el || !point) return false;
    const box = el.getBoundingClientRect();
    return point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
  }

  function read() {
    const blocks = pageEl ? [...pageEl.querySelectorAll<HTMLElement>('.mf-text')] : [];
    const { offsetTop = 0, offsetLeft = 0, offsetWidth = 0, offsetHeight = 0 } = buttonEl ?? {};
    return {
      lines: blocks.map(linesOf),
      button: { top: offsetTop, left: offsetLeft, width: offsetWidth, height: offsetHeight },
      pointed: covers(buttonEl, pointer),
    };
  }

  function describe(changed: number, total: number, lost: boolean): Outcome {
    if (moved) {
      const way = `${Math.abs(moved)} px ${moved > 0 ? 'down' : 'up'}`;
      return {
        text: `The button moved ${way}${lost ? ', away from the pointer' : ''}. ${changed} of ${total} lines broke in a new place.`,
        tone: 'miss',
      };
    }
    if (changed) return { text: `The button stayed put, but ${changed} of ${total} lines broke in a new place.` };
    return { text: `The button stayed put, and all ${total} lines broke where they did before.`, tone: 'hit' };
  }

  /** Opens the page again: the stand-in first, then the web font. Gives back what moved. */
  export async function open(quiet = false): Promise<string> {
    const id = (run += 1);
    arrived = false;
    failed = false;
    arrival = delay;
    saved = false;
    outcome = null;
    old = null;
    said = '';
    const [web, found] = await Promise.all([
      loadWebFont(),
      findStandIn(mode, kind).then((font) => {
        if (id === run) standIn = font;
        return font;
      }),
      new Promise((done) => setTimeout(done, arrival)),
    ]);
    if (id !== run) return '';
    if (!web) {
      failed = true;
      outcome = { text: 'The web font did not load, so the stand-in stays.' };
      return outcome.text;
    }

    const before = read();
    arrived = true;
    await tick();
    if (id !== run) return '';
    const after = read();

    old = before.button;
    moved = after.button.top - before.button.top;
    const changed = after.lines.flatMap((block, i) => block.filter((line, j) => line !== before.lines[i][j])).length;
    const next = describe(changed, after.lines.flat().length, before.pointed && !after.pointed);
    if (mode === 'sized' && !found) next.text = `This device has none of the fonts sized here. ${next.text}`;
    // The first run plays by itself, so the hint still says what to try.
    if (quiet) return next.text;
    outcome = next;
    if (stageEl && next.tone) playTactile(stageEl, next.tone === 'miss' ? 'miss' : 'select', 0.6);
    return next.text;
  }

  function say(text: string) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  async function reload() {
    const text = await open();
    if (text) say(text);
  }

  onMount(() => {
    void open(true);
    const page = pageEl;
    if (!page) return;
    const track = (e: PointerEvent) => (pointer = { x: e.clientX, y: e.clientY });
    const leave = () => (pointer = null);
    // A press aimed at the button where it used to be.
    const press = (e: PointerEvent) => {
      if (!moved || buttonEl?.contains(e.target as Node) || !covers(oldEl, { x: e.clientX, y: e.clientY })) return;
      outcome = { text: `That press missed. The button had moved ${Math.abs(moved)} px.`, tone: 'miss' };
      say(outcome.text);
      playTactile(page, 'miss', 0.6);
    };
    page.addEventListener('pointermove', track);
    page.addEventListener('pointerleave', leave);
    page.addEventListener('pointerdown', press);
    return () => {
      page.removeEventListener('pointermove', track);
      page.removeEventListener('pointerleave', leave);
      page.removeEventListener('pointerdown', press);
    };
  });

  onDestroy(() => {
    run += 1;
    clearTimeout(sayTimer);
  });
</script>

{#snippet words()}
  <h2 class="mf-text mf-title">Moonlight kayak tour</h2>
  <p class="mf-text">
    Leave the harbour at dusk, round the lighthouse and paddle home by moonlight. No experience needed: we bring the
    boats, the lamps and a flask of hot tea.
  </p>
  <p class="mf-text">We meet at the red boathouse, ten minutes before sunset. Bring warm socks and a change of clothes.</p>
{/snippet}

{#snippet ribbon()}
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.75h7v10.5L8 10.6l-3.5 2.65Z" /></svg>
{/snippet}

<div class="mf-stage ui-well" bind:this={stageEl}>
  <div class="mf-bar">
    <button type="button" class="ui-btn ui-btn-icon" aria-label="Reload" onclick={reload}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" /></svg>
    </button>
    <div class="ui-meter mf-meter">
      <span class="ui-meter-label"><span class="vh">Stand-in: </span>{label}</span>
      <span class="ui-meter-track" aria-hidden="true">
        {#key run}
          <span class="ui-meter-fill mf-fill" class:is-full={arrived} class:is-empty={failed} style:--arrival={`${arrival}ms`}></span>
        {/key}
      </span>
      <span class="ui-meter-note mf-web" class:is-here={arrived}>Web font</span>
    </div>
  </div>

  <div class="mf-room">
    <!-- Unseen copies in both fonts keep room for the longer one, so the jump stays inside the card. -->
    {#each [false, true] as inWebFont (inWebFont)}
      <div class="mf-page mf-reserve" style:font-family={stackOf(mode, kind, inWebFont)} aria-hidden="true">
        {@render words()}
        <span class="ui-btn mf-save">{@render ribbon()}Save my place</span>
      </div>
    {/each}
    <div class="mf-page" style:font-family={stackOf(mode, kind, arrived)} bind:this={pageEl}>
      {@render words()}
      <button
        type="button"
        class="ui-btn ui-btn-primary mf-save"
        aria-pressed={saved}
        bind:this={buttonEl}
        onclick={() => (saved = !saved)}
      >
        {@render ribbon()}
        Save my place
      </button>
      {#if old}
        <span
          class="mf-old"
          style:top={`${old.top}px`}
          style:left={`${old.left}px`}
          style:width={`${old.width}px`}
          style:height={`${old.height}px`}
          aria-hidden="true"
          bind:this={oldEl}
        ></span>
      {/if}
    </div>
  </div>
</div>

<p class="ui-hint mf-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    <span>{outcome.text}</span>
  {:else if arrived}
    <span class="ui-hint-pointer">Press Reload, then rest the pointer on Save my place.</span>
    <span class="ui-hint-touch">Press Reload and watch Save my place.</span>
  {:else}
    The text shows in the stand-in. The web font is on its way.
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .mf-stage {
    flex: none;
    min-width: 0;
    overflow: hidden;
    background: var(--ui-surface);
  }

  .mf-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 44px;
    padding: 0 14px 0 6px;
    border-bottom: 1px solid var(--ui-line);
    background: var(--ui-sunken);
  }

  .mf-meter {
    flex: 1;
    gap: 8px;
    min-width: 0;
  }

  .mf-web {
    transition: color var(--t-quick) ease;
  }

  .mf-web.is-here {
    color: var(--ui-ink);
  }

  .mf-fill {
    animation: mf-arrive var(--arrival) linear both;
  }

  .mf-fill.is-full,
  .mf-fill.is-empty {
    animation: none;
  }

  .mf-fill.is-full {
    transform: none;
  }

  .mf-room {
    display: grid;
  }

  .mf-page {
    position: relative;
    grid-area: 1 / 1;
    align-self: start;
    min-width: 0;
    padding: 14px 14px 18px;
  }

  .mf-reserve {
    visibility: hidden;
    pointer-events: none;
  }

  .mf-text {
    margin: 0 0 8px;
  }

  .mf-title {
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.02em;
  }

  .mf-save {
    margin-top: 6px;
    font-family: inherit;
  }

  .mf-save[aria-pressed='true'] svg {
    fill: currentColor;
  }

  .mf-old {
    position: absolute;
    outline: 1.5px dashed var(--ui-muted);
    outline-offset: 3px;
    border-radius: var(--r-control);
    pointer-events: none;
  }

  /* Room for the longest result, so the hint never changes the card’s height. */
  .mf-hint {
    min-height: calc(4.2em + 11px);
  }

  @media (max-width: 359px) {
    .mf-web {
      display: none;
    }

    .mf-hint {
      min-height: calc(5.6em + 11px);
    }
  }

  @keyframes mf-arrive {
    from {
      transform: scaleX(0);
    }
    to {
      transform: none;
    }
  }

  /* A bar that is full at once would say the font has come. */
  @media (prefers-reduced-motion: reduce) {
    .mf-fill:not(.is-full) {
      animation: none;
    }
  }
</style>
