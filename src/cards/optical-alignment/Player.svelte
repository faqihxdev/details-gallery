<script lang="ts">
  import '@fontsource/league-spartan/latin-700.css';
  import { onMount, tick } from 'svelte';
  import { offCentre, textIn, type Fit } from './ink';

  interface Props {
    /** box: CSS centres each part's box. eye: the same, with each box cut to what is drawn in it. */
    mode: 'box' | 'eye';
    showLines: boolean;
  }

  let { mode, showLines }: Props = $props();

  type Part = 'play' | 'save' | 'count';

  /** What is nearer the middle than this passes as in it, in px. */
  const NEAR = 1;

  const TRIANGLE = 'M5 5.07A1 1 0 0 1 6.5 4.2L18.5 11.13A1 1 0 0 1 18.5 12.87L6.5 19.8A1 1 0 0 1 5 18.93Z';
  /** The triangle runs from 5 to 19, so its box is centred on 12. Its weight is centred on 10. */
  const VIEW = { box: '0 0 24 24', eye: '-2 0 24 24' };
  const BOOKMARK = 'M7 4h10a1 1 0 0 1 1 1v15l-6-4.5L6 20V5a1 1 0 0 1 1-1Z';
  const BAG = 'M5 8h14l1 12H4ZM8.5 8V7a3.5 3.5 0 0 1 7 0v1';

  /** How many times larger the glass shows each part. */
  const ZOOM: Record<Part, number> = { play: 2.5, save: 2.25, count: 5 };

  const NOTHING: Fit = { off: 0, above: 0, below: 0, across: 0, height: 0 };

  let el: HTMLDivElement | undefined = $state();
  let ready = $state(false);
  let part = $state<Part>('play');
  let pressed = $state(false);
  let glassWidth = $state(0);
  let seenWidth = $state(0);
  let triangleOff = $state(0);
  let save = $state<Fit>(NOTHING);
  let count = $state<Fit>(NOTHING);
  let said = $state('');

  const fit = $derived(part === 'save' ? save : count);
  const off = $derived<Record<Part, number>>({ play: triangleOff, save: save.off, count: count.off });

  const round = (value: number) => Math.abs(value).toFixed(1);
  const px = (value: number) => `${round(value)}\u00a0px`;
  const near = (value: number) => Math.abs(value) < NEAR;

  /** Less on a narrow card, or with larger text, so that the ends of a button stay in view. */
  const zoom = $derived(seenWidth ? Math.min(ZOOM[part], Math.floor(((glassWidth - 16) / seenWidth) * 20) / 20) : ZOOM[part]);
  const good = $derived(near(off[part]));
  const told = $derived.by(() => {
    if (part === 'play') {
      return good ? 'The triangle’s weight is in the middle.' : `The triangle’s box is centred, and its weight is ${px(off.play)} to the left.`;
    }
    const what = part === 'save' ? 'word' : 'number';
    return good ? `The ${what} is in the middle.` : `The ${what}’s box is centred, and the ${what} is ${px(off[part])} too ${off[part] < 0 ? 'high' : 'low'}.`;
  });

  function measure() {
    if (!ready || !el) return;
    const [play, label, digit] = ['.play', '.label', '.digit'].map((name) => el?.querySelector<HTMLElement>(`.bar ${name}`));
    if (!play || !label?.parentElement || !digit?.parentElement) return;
    triangleOff = offCentre(play);
    save = textIn(label.parentElement, label);
    count = textIn(digit.parentElement, digit);
  }

  // Before the card has landed it is tilted, and before the font has arrived the letters are another size.
  onMount(() => {
    let gone = false;
    const landing = el?.closest('.pm-pair-card')?.getAnimations() ?? [];
    void Promise.allSettled([document.fonts.ready, ...landing.map((animation) => animation.finished)]).then(async () => {
      if (gone) return;
      ready = true;
      measure();
      await tick();
      if (pressed) said = told;
    });
    return () => (gone = true);
  });

  $effect(() => {
    if (!el) return;
    const observer = new ResizeObserver(measure);
    for (const button of el.querySelectorAll('.bar button')) observer.observe(button);
    return () => observer.disconnect();
  });

  async function look(at: Part) {
    part = at;
    pressed = true;
    said = '';
    await tick();
    if (ready) said = told;
  }
</script>

{#snippet triangle()}
  <svg viewBox={VIEW[mode]} aria-hidden="true"><path d={TRIANGLE} /></svg>
{/snippet}

{#snippet saving()}
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={BOOKMARK} /></svg>
  <span class="label">Save</span>
{/snippet}

{#snippet badge()}
  <span class="badge"><span class="digit">3</span></span>
{/snippet}

<div class={['player', `is-${mode}`]} bind:this={el}>
  <div class="head">
    <svg class="cover" viewBox="0 0 56 56" aria-hidden="true">
      <rect class="sky" width="56" height="56" />
      <circle class="moon" cx="36" cy="20" r="8" />
      <path class="far" d="M0 35q7-5 14 0t14 0 14 0 14 0v21H0Z" />
      <path class="near" d="M0 44q7-5 14 0t14 0 14 0 14 0v12H0Z" />
    </svg>
    <div>
      <p class="name">Low Tide</p>
      <p class="by">38 min, 9 songs</p>
    </div>
  </div>

  <div class="bar">
    <button type="button" class="ui-btn ui-btn-primary play" aria-label="Play, look closer" aria-pressed={part === 'play'} onclick={() => look('play')}>
      {@render triangle()}
    </button>
    <button type="button" class="ui-btn ui-btn-primary save" aria-label="Save, look closer" aria-pressed={part === 'save'} onclick={() => look('save')}>
      {@render saving()}
    </button>
    <button type="button" class="ui-btn bag" aria-label="Bag, 3 items, look closer" aria-pressed={part === 'count'} onclick={() => look('count')}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={BAG} /></svg>
      {@render badge()}
    </button>
  </div>

  <div class="ui-well glass" style:--z={zoom} aria-hidden="true" bind:clientWidth={glassWidth}>
    {#key part}
      <div class="seen" bind:offsetWidth={seenWidth}>
        {#if part === 'play'}
          <span class="ui-btn ui-btn-primary play">{@render triangle()}</span>
        {:else if part === 'save'}
          <span class="ui-btn ui-btn-primary save">{@render saving()}</span>
        {:else}
          {@render badge()}
        {/if}
      </div>
    {/key}
    {#if showLines && ready}
      <div class={['marks', good ? 'is-good' : 'is-off']}>
        {#if part === 'play'}
          <i class="axis"></i>
          <i class="dot" style:--x={triangleOff}></i>
        {:else}
          {#each [['above', fit.above, -1], ['below', fit.below, 1]] as const as [place, gap, way] (place)}
            <span class="gap" style:--x={fit.across} style:--gap={gap} style:--y={(way * (fit.height - gap)) / 2}><b>{round(gap)}</b></span>
          {/each}
        {/if}
      </div>
    {/if}
    <span class="zoom">{zoom}×</span>
  </div>
</div>

<p class="ui-stats">
  {#each [['play', 'Play'], ['save', 'Save'], ['count', 'Bag']] as const as [key, name] (key)}
    <span class="ui-stat"
      >{name}
      <span class="ui-count" class:is-ok={ready && near(off[key])} class:is-error={ready && !near(off[key])}>{ready ? round(off[key]) : '–'}</span></span
    >
  {/each}
</p>

<p class={['ui-hint', pressed && ready && (good ? 'is-hit' : 'is-miss')]}>
  {pressed && ready ? told : 'Press a button to see it closer. The numbers are how far each is off centre.'}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .player {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: var(--s-4);
  }

  .head {
    display: flex;
    align-items: center;
    gap: var(--s-3);
  }

  .cover {
    flex: none;
    width: 48px;
    height: 48px;
    border-radius: 8px;
  }

  .sky {
    fill: var(--ui-accent-strong);
  }

  .moon {
    fill: var(--ui-surface);
  }

  .far {
    fill: color-mix(in srgb, var(--ui-accent-vivid) 60%, var(--ui-surface));
  }

  .near {
    fill: var(--ui-accent);
  }

  .name {
    font-weight: 700;
    letter-spacing: -0.014em;
    line-height: 1.35;
  }

  .by {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.35;
  }

  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem min(var(--s-3), 2.5vw);
  }

  .play,
  .bag {
    flex: none;
    width: 3.5rem;
    height: 3.5rem;
    padding: 0;
    border-radius: 50%;
  }

  .play svg {
    width: 62.5%;
    height: 62.5%;
    fill: currentColor;
    stroke: none;
  }

  /* Capitals are 0.66em tall in this font, so here they are 20 px and in the badge 14 px. An even number leaves
     whole pixels above and below them, which is where a browser puts letters. */
  .save {
    flex: 1;
    gap: 0.5rem;
    height: 3.5rem;
    padding: 0 0.25rem;
    border-radius: 1.75rem;
    font-family: 'League Spartan', var(--font-sans);
    font-size: 1.894rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 2rem;
  }

  .save svg {
    width: 1.5rem;
    height: 1.5rem;
    stroke-width: 2.5;
  }

  .bag svg {
    width: 1.75rem;
    height: 1.75rem;
  }

  .bar .bag {
    background: var(--ui-surface);
    color: var(--ui-ink);
  }

  /* The one under the glass. */
  .bar [aria-pressed='true']::before {
    content: '';
    position: absolute;
    left: 50%;
    bottom: -10px;
    width: 20px;
    height: 3px;
    border-radius: var(--r-pill);
    background: var(--ui-accent);
    translate: -50% 0;
    pointer-events: none;
  }

  .badge {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 50%;
    background: var(--ui-accent);
    color: #ffffff;
    font-family: 'League Spartan', var(--font-sans);
    font-size: 1.326rem;
    font-weight: 700;
    line-height: 1.375rem;
  }

  .bag .badge {
    position: absolute;
    top: -0.375rem;
    inset-inline-end: -0.375rem;
    box-shadow: 0 0 0 2px var(--ui-surface);
  }

  .label,
  .digit {
    display: block;
  }

  /* The box ends at the top of the capitals and at the baseline, so centring it centres the letters. */
  .is-eye .label,
  .is-eye .digit {
    text-box: trim-both cap alphabetic;
  }

  .glass {
    position: relative;
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
    min-height: 10.5rem;
    overflow: hidden;
  }

  /* The same part at the same size, enlarged, so its error grows with it. */
  .seen {
    flex: none;
    scale: var(--z);
    animation: closer var(--t-settle) var(--ease-settle);
  }

  .seen .save {
    width: max-content;
    padding: 0 1.25rem;
  }

  /* Places are in the part's own px from its middle, times the glass. */
  .marks {
    position: absolute;
    top: 50%;
    left: 50%;
  }

  .axis {
    position: absolute;
    top: -5rem;
    left: -1px;
    width: 2px;
    height: 10rem;
    background: repeating-linear-gradient(var(--ui-ink) 0 5px, #ffffff 5px 10px);
  }

  .dot {
    position: absolute;
    top: -7px;
    left: calc(var(--x) * var(--z) * 1px - 7px);
    width: 14px;
    height: 14px;
    border-radius: 50%;
  }

  .gap {
    position: absolute;
    top: calc((var(--y) - var(--gap) / 2) * var(--z) * 1px);
    left: calc(var(--x) * var(--z) * 1px - 1px);
    height: calc(var(--gap) * var(--z) * 1px);
    border-left: 2px solid #ffffff;
  }

  .gap b {
    position: absolute;
    top: 50%;
    left: 0;
    padding: 1px 7px;
    border-radius: var(--r-pill);
    background: var(--ui-surface);
    font-size: var(--fs-small);
    font-variant-numeric: tabular-nums;
    line-height: 1.3;
    translate: calc(-50% - 1px) -50%;
  }

  .is-good .dot {
    background: var(--ui-ok);
  }

  .is-off .dot {
    background: var(--ui-error);
  }

  .is-good .gap b {
    color: var(--ui-ok);
  }

  .is-off .gap b {
    color: var(--ui-error);
  }

  .zoom {
    position: absolute;
    inset-inline-end: 10px;
    bottom: 5px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  @keyframes closer {
    from {
      opacity: 0;
      scale: calc(var(--z) * 0.7);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .seen {
      animation: none;
    }
  }

  @media (forced-colors: active) {
    .bar [aria-pressed='true']::before {
      forced-color-adjust: none;
      background: Highlight;
    }

    .bar .bag[aria-pressed='true'] {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
    }

    .badge {
      forced-color-adjust: none;
      border: 1px solid CanvasText;
      background: Canvas;
      color: CanvasText;
    }
  }
</style>
