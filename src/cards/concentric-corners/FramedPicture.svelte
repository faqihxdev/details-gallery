<script lang="ts">
  interface Props {
    /** same: the picture has the frame's radius. nested: it has the frame's radius less the gap. */
    mode: 'same' | 'nested';
    radius: number;
    gap: number;
    /** Whether the gap has been changed yet, and so whether there is a result to give. */
    moved: boolean;
    showCentre?: boolean;
  }

  let { mode, radius, gap, moved, showCentre = false }: Props = $props();

  const ZOOM = 3;
  /** Along the diagonal, how far a curve of radius 1 stays from the point of its corner. */
  const CUT = Math.SQRT2 - 1;

  let pictureEl: HTMLElement | undefined = $state();
  /** Read from the drawn frame and picture: the gap at the side and the picture's radius. */
  let drawn = $state.raw<{ side: number; inner: number }>();

  $effect(() => {
    if (!pictureEl || !gap) return;
    drawn = { side: pictureEl.offsetLeft, inner: parseFloat(getComputedStyle(pictureEl).borderTopLeftRadius) };
  });

  const corner = $derived(drawn && drawn.side * Math.SQRT2 + (drawn.inner - radius) * CUT);
  const side = $derived(drawn && Math.round(drawn.side));
  const atCorner = $derived(corner === undefined ? undefined : Math.round(corner));
  const even = $derived(side === atCorner);
  const inner = $derived(drawn?.inner ?? 0);

  const result = $derived.by(() => {
    if (!even) return `Both corners are ${radius} px, so a gap of ${side} px is ${atCorner} px at the corner.`;
    if (inner === 0) return `${radius} − ${side} leaves a square inner corner, and the gap is still ${side} px there.`;
    return `${radius} − ${side} leaves an inner corner of ${inner} px, and the gap is ${side} px all the way round.`;
  });

  export const reading = (): string => result;

  /** Where the measuring line across the corner starts and ends, along both axes. */
  const from = $derived((radius * CUT) / Math.SQRT2);
  const to = $derived(from + (corner ?? 0) / Math.SQRT2);
</script>

{#snippet frame(zoomed: boolean)}
  <div class="frame" class:is-nested={mode === 'nested'} style={`--radius:${radius * (zoomed ? ZOOM : 1)}px;--gap:${gap * (zoomed ? ZOOM : 1)}px;`}>
    {#if zoomed}
      <div class="picture"></div>
    {:else}
      <div class="picture" bind:this={pictureEl}>
        <svg class="view" viewBox="0 0 320 110" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <circle class="sun" cx="236" cy="46" r="15" />
          <path class="far" d="M0 82 58 46l40 26 50-44 62 50 42-24 68 40v36H0Z" />
          <path class="near" d="M0 96c50-22 96-20 150-6s112 12 170-8v30H0Z" />
        </svg>
        <p class="caption"><span class="place">Alder Lake</span> <span>3 nights, $420</span></p>
      </div>
    {/if}
  </div>
{/snippet}

<div class="scene" class:is-same={mode === 'same'}>
  {@render frame(false)}
</div>

<div class="lens" class:is-same={mode === 'same'} aria-hidden="true">
  <div class="zoomed">
    {@render frame(true)}
    <svg class="marks">
      <g transform={`scale(${ZOOM})`}>
        {#if showCentre}
          <circle class="round" cx={radius} cy={radius} r={radius} />
          {#if inner}<circle class="round" cx={radius} cy={radius} r={inner} />{/if}
          <circle class="centre" cx={radius} cy={radius} r="1.5" />
        {/if}
        {#if corner}<path class="line" d={`M${from} ${from}L${to} ${to}`} />{/if}
      </g>
    </svg>
    <span class="value at-corner">{atCorner ?? '–'} px</span>
    <i class="side-line" style={`height:${gap * ZOOM}px;`}></i>
    <span class="value at-side" style={`top:${gap * ZOOM + 6}px;`}>{side ?? '–'} px</span>
  </div>
  <span class="note">{ZOOM}×</span>
</div>

<p class="ui-stats">
  <span class="ui-stat">Side gap <span class="ui-count">{side ?? '–'} px</span></span>
  <span class="ui-stat"
    >Corner gap <span class="ui-count" class:is-ok={drawn && even} class:is-error={drawn && !even}>{atCorner ?? '–'} px</span></span
  >
</p>

<p class={['ui-hint', moved && (even ? 'is-hit' : 'is-miss')]}>
  {moved ? result : 'Move the Gap slider and compare the gap at the corner with the side.'}
</p>

<style>
  .scene,
  .lens {
    --sky: var(--ui-accent-vivid);
  }

  .is-same {
    --sky: color-mix(in srgb, var(--ui-accent-vivid) 62%, var(--ui-surface));
  }

  .scene {
    flex: 1 1 156px;
    display: flex;
    min-height: 156px;
  }

  .frame {
    position: relative;
    flex: 1;
    display: flex;
    min-width: 0;
    padding: var(--gap);
    border-radius: var(--radius);
    background: var(--ui-sunken);
    box-shadow: 0 0 0 1px var(--ui-line);
  }

  .picture {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    border-radius: var(--radius);
    background: var(--sky);
  }

  /* With reduced motion the base stylesheet gives everything a 0.01ms transition, and the gap would be read before it ran. */
  .frame,
  .picture {
    transition-property: none;
  }

  .is-nested .picture {
    border-radius: calc(var(--radius) - var(--gap));
  }

  .view {
    flex: 1 1 0;
    display: block;
    width: 100%;
    min-height: 0;
  }

  .sun {
    fill: var(--ui-surface);
  }

  .far {
    fill: color-mix(in srgb, var(--ui-accent) 55%, var(--sky));
  }

  .near {
    fill: var(--ui-accent);
  }

  .caption {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 var(--s-3);
    margin-top: -1px;
    padding: 2px 18px 12px;
    background: var(--ui-accent);
    color: #ffffff;
    font-size: var(--fs-small);
    line-height: 1.4;
  }

  .place {
    font-weight: 700;
    letter-spacing: -0.014em;
  }

  .lens {
    position: relative;
    flex: none;
    height: 148px;
    overflow: hidden;
    border-radius: var(--r-well);
    background: var(--ui-surface);
  }

  .lens::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  /* The top left corner of the frame, with room beside it for the number. */
  .zoomed {
    position: absolute;
    inset: 14px 0 0 46px;
    /* From the right, but always past the widest corner, which ends 168px in. */
    --measure: min(50px, 100% - 170px);
  }

  .zoomed .frame {
    position: absolute;
    inset: 0 auto auto 0;
    width: 200%;
    height: 400px;
  }

  .marks {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .round,
  .line {
    fill: none;
    stroke: var(--ui-accent-ink);
    vector-effect: non-scaling-stroke;
  }

  .round {
    stroke-width: 1.25;
    stroke-dasharray: 4 4;
  }

  .line {
    stroke-width: 2.5;
  }

  .centre {
    fill: var(--ui-accent-ink);
  }

  .value,
  .note {
    position: absolute;
    font-size: var(--fs-label);
    line-height: 1.2;
    white-space: nowrap;
  }

  .value {
    color: var(--ui-ink);
    font-family: var(--font-mono);
    font-weight: 500;
  }

  .at-corner {
    right: calc(100% - 18px);
    top: 0;
  }

  .side-line {
    position: absolute;
    right: var(--measure);
    top: 0;
    width: 2.5px;
    background: var(--ui-accent-ink);
  }

  .at-side {
    right: calc(var(--measure) + 1px);
    padding: 0 2px;
    background: var(--sky);
    transform: translateX(50%);
  }

  .note {
    left: 10px;
    bottom: 10px;
    color: var(--ui-muted);
  }
</style>
