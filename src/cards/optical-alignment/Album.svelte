<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { endSpaces, offCentre } from './ink';

  interface Props {
    /** box: each part is placed by the box around it. eye: each is moved to where it looks right. */
    mode: 'box' | 'eye';
    /** How wide the round button is, in px. */
    size: number;
    showMeasures: boolean;
  }

  let { mode, size, showMeasures }: Props = $props();

  /** A triangle nearer the middle than this, or two ends nearer in size than twice this, pass as even. */
  const NEAR = 0.5;

  const TRIANGLE = 'M5 5.07A1 1 0 0 1 6.5 4.2L18.5 11.13A1 1 0 0 1 18.5 12.87L6.5 19.8A1 1 0 0 1 5 18.93Z';
  const BARS =
    'M7 5h2.5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm7.5 0H17a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2.5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z';
  /** The triangle runs from 5 to 19, so its box is centred on 12. Its weight is centred on 10. */
  const VIEW = { box: '0 0 24 24', eye: '-2 0 24 24' };

  const PLUS = 'M8 3.25v9.5M3.25 8h9.5';
  const TICK = 'M3.5 8.5 6.5 11.5 12.5 5';

  let playEl: HTMLButtonElement | undefined = $state();
  let addEl: HTMLButtonElement | undefined = $state();
  let playing = $state(false);
  let added = $state(false);
  let ready = $state(false);
  let off = $state(0);
  let ends = $state.raw<[start: number, end: number]>([0, 0]);
  let result = $state<{ text: string; tone?: 'hit' | 'miss' }>();
  let said = $state('');

  const centred = $derived(Math.abs(off) < NEAR);
  const even = $derived(Math.abs(ends[0] - ends[1]) < NEAR * 2);

  const px = (value: number) => `${Math.abs(value).toFixed(1)}\u00a0px`;
  const side = $derived(off < 0 ? 'left' : 'right');
  const place = $derived(centred ? 'in the middle' : `${px(off)} ${side} of the middle`);

  // Before the card has landed it is tilted, and before the font has arrived the label is another width.
  onMount(() => {
    const landing = playEl?.closest('.pm-pair-card')?.getAnimations() ?? [];
    void Promise.allSettled([document.fonts.ready, ...landing.map((animation) => animation.finished)]).then(() => (ready = true));
  });

  const measurePlay = () => {
    if (ready && playEl) off = offCentre(playEl);
  };
  const measureAdd = () => {
    if (ready && addEl) ends = endSpaces(addEl);
  };

  $effect(() => {
    void [playing, size];
    measurePlay();
  });

  $effect(() => {
    void added;
    measureAdd();
  });

  // Larger text makes the button larger too.
  $effect(() => {
    if (!addEl) return;
    const observer = new ResizeObserver(measureAdd);
    observer.observe(addEl);
    return () => observer.disconnect();
  });

  /** Says what a press did, and what the button measured before it, once there is a measurement. */
  async function report(done: string, measured: string, good: boolean) {
    result = ready ? { text: `${done}. ${measured}`, tone: good ? 'hit' : 'miss' } : { text: `${done}.` };
    said = '';
    await tick();
    said = result?.text ?? '';
  }

  function onPlay() {
    const [was, good] = [place, centred];
    playing = !playing;
    if (playing) void report('Playing', `The triangle was ${was}.`, good);
    else void report('Paused', `The two bars were ${was}, as even shapes are.`, good);
  }

  function onAdd() {
    const [[start, end], good] = [ends, even];
    added = !added;
    void report(added ? 'Added' : 'Removed', `The space before the icon was ${px(start)}, and after the label ${px(end)}.`, good);
  }

  /** Drops the last result, which was about another size. */
  export function forget() {
    result = undefined;
    said = '';
  }

  /** Where the round button's shape sits now, for the tray. */
  export function atSize(): string {
    return `${playing ? 'The two bars are' : 'The triangle is'} ${place}.`;
  }
</script>

<div class="head">
  <svg class="cover" viewBox="0 0 56 56" aria-hidden="true">
    <rect class="sky" width="56" height="56" />
    <circle class="moon" cx="36" cy="20" r="8" />
    <path class="far" d="M0 35q7-5 14 0t14 0 14 0 14 0v21H0Z" />
    <path class="near" d="M0 44q7-5 14 0t14 0 14 0 14 0v12H0Z" />
  </svg>
  <div>
    <p class="name">Low Tide</p>
    <p class="by">Marble Coast · 9 songs</p>
  </div>
</div>

<div class="ui-well stage" class:is-shown={showMeasures && ready}>
  <div class="room">
    <div class="spot centre">
      <button
        type="button"
        class="ui-btn ui-btn-primary play"
        style:--size={`${size}px`}
        aria-label={playing ? 'Pause' : 'Play'}
        bind:this={playEl}
        onclick={onPlay}
      >
        <svg viewBox={playing ? VIEW.box : VIEW[mode]} aria-hidden="true">
          <path d={playing ? BARS : TRIANGLE} />
        </svg>
      </button>
      <i class="mark dot" style:--off={`${off}px`} aria-hidden="true"></i>
    </div>
  </div>

  <div class="spot">
    <button type="button" class="ui-btn add" class:is-eye={mode === 'eye'} bind:this={addEl} onclick={onAdd}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={added ? TICK : PLUS} />
      </svg>
      <span>{added ? 'In library' : 'Add to library'}</span>
    </button>
    <i class="mark bar" style:width={`${ends[0]}px`} style:left="0" aria-hidden="true"></i>
    <i class="mark bar" style:width={`${ends[1]}px`} style:right="0" aria-hidden="true"></i>
  </div>

  <p class="mark key" aria-hidden="true">
    <span><i class="line"></i>Button’s middle</span>
    <span><i class="blob"></i>Shape’s middle</span>
    <span><i class="rule"></i>Space at ends</span>
  </p>
</div>

<p class="ui-stats">
  <span class="ui-stat"
    >Icon
    <span class="ui-count off" class:is-ok={ready && centred} class:is-error={!centred}
      >{!ready ? '–' : Math.abs(off) < 0.05 ? '0.0\u00a0px' : `${px(off)} ${side}`}</span
    ></span
  >
  <span class="ui-stat"
    >Ends
    <span class="ui-count ends" class:is-ok={ready && even} class:is-error={!even}
      >{ready ? `${ends[0].toFixed(1)} · ${px(ends[1])}` : '–'}</span
    ></span
  >
</p>

<p class={['ui-hint', result?.tone && `is-${result.tone}`]}>
  {result?.text ?? 'Press Play, then Add to library, and compare where each icon sits.'}
</p>
<p class="vh" role="status">{said}</p>

<style>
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

  .stage {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-evenly;
    gap: var(--s-5);
    padding: var(--s-5) var(--s-3) var(--s-3);
  }

  /* Room for the largest button, so a new size moves nothing else. */
  .room {
    display: grid;
    place-items: center;
    min-height: 112px;
  }

  .spot {
    position: relative;
    display: flex;
  }

  .play {
    width: var(--size);
    height: var(--size);
    padding: 0;
    border-radius: 50%;
  }

  .play svg {
    width: 62.5%;
    height: 62.5%;
    fill: currentColor;
    stroke: none;
  }

  .add {
    padding-inline: 20px;
  }

  .add.is-eye {
    padding-inline-start: 16px;
  }

  .stage:not(.is-shown) .mark,
  .stage:not(.is-shown) .centre::before,
  .stage:not(.is-shown) .play::after {
    visibility: hidden;
  }

  /* The button's middle: a dashed line past both its edges, and a lighter one that shows on the button and on its icon. */
  .centre::before,
  .play::after {
    content: "";
    position: absolute;
    inset-block: -14px;
    left: calc(50% - 0.5px);
    border-left: 1px dashed var(--ui-accent-ink);
    pointer-events: none;
  }

  .play::after {
    inset-block: 0;
    border-color: color-mix(in srgb, var(--ui-accent) 55%, #ffffff);
  }

  .dot,
  .blob {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--ui-accent-vivid);
  }

  .dot {
    position: absolute;
    left: calc(50% - 4px + var(--off));
    bottom: -14px;
  }

  .bar {
    position: absolute;
    bottom: -9px;
    height: 4px;
    border-radius: var(--r-pill);
    background: var(--ui-accent-vivid);
  }

  .key {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0 10px;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
  }

  .key span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .line {
    height: 14px;
    border-left: 1px dashed var(--ui-accent-ink);
  }

  .rule {
    width: 14px;
    height: 4px;
    border-radius: var(--r-pill);
    background: var(--ui-accent-vivid);
  }

  .off {
    min-width: 7.9em;
  }

  .ends {
    min-width: 9.6em;
  }
</style>
