<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import { offBaseline, offCentre, offLine } from './ink';

  interface Props {
    /** box: each part is placed by the box around it. eye: each lines up with the letters, and the triangle by its weight. */
    mode: 'box' | 'eye';
    showLines: boolean;
  }

  let { mode, showLines }: Props = $props();

  /** An icon, a price or a triangle nearer its line than this passes as on it, in px. */
  const NEAR = 1.5;

  const TRIANGLE = 'M5 5.07A1 1 0 0 1 6.5 4.2L18.5 11.13A1 1 0 0 1 18.5 12.87L6.5 19.8A1 1 0 0 1 5 18.93Z';
  const BARS =
    'M7 5h2.5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm7.5 0H17a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2.5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z';
  /** The triangle runs from 5 to 19, so its box is centred on 12. Its weight is centred on 10. */
  const VIEW = { box: '0 0 24 24', eye: '-2 0 24 24' };

  const CLOCK = 'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2ZM8 5v3.2l2 1.3';
  const ROWS = [
    {
      title: 'Download',
      more: 'As FLAC, WAV or MP3, on any device and as often as you like.',
      icon: 'M12 3.5v11M7.5 10.5 12 15l4.5-4.5M4.5 20h15',
    },
    {
      title: 'Vinyl',
      more: 'One black record in a printed sleeve, sent to your door in March.',
      icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
    },
  ];

  let el: HTMLDivElement | undefined = $state();
  let playEl: HTMLButtonElement | undefined = $state();
  let ready = $state(false);
  let playing = $state(false);
  let open = new SvelteSet<string>();
  let off = $state({ icons: 0, price: 0, play: 0 });
  let result = $state<{ text: string; tone?: 'hit' | 'miss' }>();
  let said = $state('');
  /** The last row pressed, so that an earlier one still opening does not answer after it. */
  let latest = 0;

  const px = (value: number) => `${Math.abs(value).toFixed(1)}\u00a0px`;
  const near = (value: number) => Math.abs(value) < NEAR;

  function measure() {
    if (!ready || !el || !playEl) return;
    const all = [...el.querySelectorAll<HTMLElement>('[data-line]')].map(lineOff);
    const [sum, unit] = el.querySelectorAll<HTMLElement>('.price span');
    off = {
      icons: Math.max(...all.map(Math.abs)),
      price: offBaseline(sum, unit),
      play: offCentre(playEl),
    };
  }

  /** How far a line's icon is from its text. */
  function lineOff(line: HTMLElement): number {
    const icon = line.querySelector('svg');
    const text = line.querySelector<HTMLElement>('[data-text]');
    return icon && text ? offLine(icon, text) : 0;
  }

  // Before the card has landed it is tilted, and before the font has arrived the letters are another size.
  onMount(() => {
    const landing = el?.closest('.pm-pair-card')?.getAnimations() ?? [];
    void Promise.allSettled([document.fonts.ready, ...landing.map((animation) => animation.finished)]).then(() => {
      ready = true;
      measure();
    });
  });

  // A row that opens takes its icon along frame by frame, and larger text moves everything.
  $effect(() => {
    if (!el) return;
    const observer = new ResizeObserver(measure);
    for (const part of el.querySelectorAll('[data-line], .price')) observer.observe(part);
    return () => observer.disconnect();
  });

  async function say(text: string, good?: boolean) {
    result = { text, tone: good === undefined ? undefined : good ? 'hit' : 'miss' };
    said = '';
    await tick();
    said = text;
  }

  async function onRow(title: string, line: HTMLElement | null) {
    const mine = ++latest;
    const opening = !open.has(title);
    if (opening) open.add(title);
    else open.delete(title);
    await tick();
    if (!line) return;
    await Promise.allSettled(line.getAnimations({ subtree: true }).map((animation) => animation.finished));
    if (mine !== latest) return;
    if (!opening) return say(`Closed ${title}.`);
    const by = lineOff(line);
    void say(near(by) ? `${title} opened, and its icon stayed beside its title.` : `${title} opened, and its icon slid ${px(by)} below its title.`, near(by));
  }

  function onPlay() {
    latest++;
    const was = playEl ? offCentre(playEl) : 0;
    playing = !playing;
    if (!playing) void say('Paused.');
    else void say(near(was) ? 'Playing. The triangle was in the middle of its button.' : `Playing. The triangle was ${px(was)} left of the middle.`, near(was));
    void tick().then(measure);
  }
</script>

<div class={['album', `is-${mode}`]} class:is-shown={showLines && ready} bind:this={el}>
  <div class="head">
    <svg class="cover" viewBox="0 0 56 56" aria-hidden="true">
      <rect class="sky" width="56" height="56" />
      <circle class="moon" cx="36" cy="20" r="8" />
      <path class="far" d="M0 35q7-5 14 0t14 0 14 0 14 0v21H0Z" />
      <path class="near" d="M0 44q7-5 14 0t14 0 14 0 14 0v12H0Z" />
    </svg>
    <div class="names">
      <p class="name">Low Tide</p>
      <p class="by" data-line>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d={CLOCK} /></svg>
        <span data-text>38 min, 9 songs</span>
      </p>
    </div>
    <div class="spot">
      <button type="button" class="ui-btn ui-btn-primary play" aria-label={playing ? 'Pause' : 'Play'} bind:this={playEl} onclick={onPlay}>
        <svg viewBox={playing ? VIEW.box : VIEW[mode]} aria-hidden="true">
          <path d={playing ? BARS : TRIANGLE} />
        </svg>
      </button>
      <i class="mark dot" style:--off={`${off.play}px`} aria-hidden="true"></i>
    </div>
  </div>

  <div class="ui-well stage">
    <p class="price">
      <span class="sum">$12<i class="mark base" aria-hidden="true"></i></span>
      <span class="unit">for the album</span>
    </p>
    <ul class="rows">
      {#each ROWS as { title, more, icon } (title)}
        {@const isOpen = open.has(title)}
        <li class="row" class:is-open={isOpen} data-line>
          <i class="mark line" aria-hidden="true"></i>
          <i class="mark drift" aria-hidden="true"></i>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
          <div class="text">
            <button type="button" aria-expanded={isOpen} onclick={(event) => onRow(title, event.currentTarget.closest('li'))}>
              <span data-text>{title}</span>
            </button>
            <div class="more" inert={!isOpen}><p>{more}</p></div>
          </div>
          <svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
        </li>
      {/each}
    </ul>
  </div>
</div>

<p class="ui-stats">
  {#each [['Icons', off.icons], ['Price', off.price]] as const as [name, value] (name)}
    <span class="ui-stat"
      >{name}
      <span class="ui-count" class:is-ok={ready && near(value)} class:is-error={ready && !near(value)}>{ready ? px(value) : '–'}</span></span
    >
  {/each}
</p>

<p class={['ui-hint', result?.tone && `is-${result.tone}`]}>
  {result?.text ?? 'Open both rows and watch their icons. The numbers are how far a part is off its line.'}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .album {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: var(--s-3);
  }

  .head {
    display: flex;
    align-items: center;
    gap: var(--s-3);
  }

  .names {
    flex: 1;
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

  .by svg,
  .row svg {
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .by svg {
    flex: none;
    width: 16px;
    height: 16px;
    stroke-width: 1.65;
  }

  /* An icon left in the text stands on the baseline, like a letter. */
  .is-box .by svg {
    display: inline;
    vertical-align: baseline;
  }

  .is-eye .by {
    display: flex;
    align-items: flex-start;
    gap: 5px;
  }

  .is-eye .by svg {
    height: 1lh;
  }

  .stage {
    flex: 1 1 auto;
    padding: var(--s-3) 14px 4px;
  }

  .price {
    display: flex;
    gap: var(--s-2);
  }

  .is-box .price {
    align-items: center;
  }

  .is-eye .price {
    align-items: baseline;
  }

  .sum {
    font-size: 1.875rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.2;
  }

  .unit {
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  /* Room for both open, so that opening one moves nothing outside the well. */
  .rows {
    min-height: 10.65rem;
    margin-top: var(--s-2);
  }

  .row {
    --pad: 10px;
    position: relative;
    display: flex;
    gap: var(--s-3);
    padding-block: var(--pad);
    border-top: 1px solid var(--ui-line);
    font-size: var(--fs-body);
    line-height: 1.6;
  }

  .is-box .row {
    align-items: center;
  }

  .is-eye .row {
    align-items: flex-start;
  }

  .row svg {
    position: relative;
    flex: none;
    width: 20px;
    height: 20px;
    stroke-width: 2;
    pointer-events: none;
  }

  .row .chevron {
    width: 16px;
    height: 16px;
    color: var(--ui-muted);
    stroke-width: 1.65;
  }

  /* As tall as one line of the text, so the icon is centred on the first line at any text size. */
  .is-eye .row svg {
    height: 1lh;
  }

  .chevron :global(path) {
    transform-origin: 8px 8px;
    transition: transform var(--t-settle) var(--ease-settle);
  }

  .is-open .chevron :global(path) {
    transform: rotate(180deg);
  }

  .text {
    flex: 1;
    min-width: 0;
  }

  .row button {
    display: block;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: 600;
    letter-spacing: -0.012em;
    text-align: start;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  /* The whole row presses its title. */
  .row button::after {
    content: "";
    position: absolute;
    inset: 0 -8px;
    border-radius: var(--r-chip);
  }

  .row button:focus-visible {
    outline: none;
  }

  .row button:focus-visible::after {
    outline: 2px solid var(--ui-accent);
    outline-offset: -2px;
  }

  @media (hover: hover) and (pointer: fine) {
    .row:hover button {
      color: var(--ui-accent);
    }
  }

  .more {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows var(--t-settle) var(--ease-settle);
  }

  .is-open .more {
    grid-template-rows: 1fr;
  }

  .more p {
    overflow: hidden;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.43;
    text-wrap: pretty;
  }

  .spot {
    position: relative;
    display: flex;
  }

  .play {
    width: 56px;
    height: 56px;
    padding: 0;
    border-radius: 50%;
  }

  .play svg {
    width: 62.5%;
    height: 62.5%;
    fill: currentColor;
    stroke: none;
  }

  .mark {
    pointer-events: none;
  }

  .album:not(.is-shown) .mark,
  .album:not(.is-shown) .play::after {
    visibility: hidden;
  }

  /* The middle of the title's line, running out to where the icon belongs. */
  .line {
    position: absolute;
    top: calc(var(--pad) + 0.5lh);
    inset-inline-start: -8px;
    width: 36px;
    border-top: 1px dashed var(--ui-accent-ink);
  }

  /* From the title's line to where a centred icon has gone. */
  .drift {
    position: absolute;
    top: calc(var(--pad) + 0.5lh);
    bottom: 50%;
    inset-inline-start: -5px;
    width: 4px;
    border-radius: var(--r-pill);
    background: var(--ui-error);
  }

  .is-eye .drift {
    display: none;
  }

  .base {
    position: relative;
    display: inline-block;
  }

  .base::after {
    content: "";
    position: absolute;
    top: 1px;
    inset-inline-start: -60px;
    width: 170px;
    border-top: 1px dashed var(--ui-accent-ink);
  }

  /* The button's middle. */
  .play::after {
    content: "";
    position: absolute;
    inset-block: 0;
    left: calc(50% - 0.5px);
    border-left: 1px dashed color-mix(in srgb, var(--ui-accent) 55%, #ffffff);
    pointer-events: none;
  }

  .dot {
    position: absolute;
    bottom: 5px;
    left: calc(50% - 3px + var(--off));
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #ffffff;
  }

  .ui-count {
    min-width: 4.8em;
  }

  @media (prefers-reduced-motion: reduce) {
    .more,
    .chevron :global(path) {
      transition: none;
    }
  }
</style>
