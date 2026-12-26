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

  const uid = $props.id();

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
    if (passed && !even) return `The ${side}\u00a0px ball fits the side, but the gap is ${atCorner}\u00a0px at the corner, so it comes loose there.`;
    if (passed) return `The ${side}\u00a0px ball fits all the way round, corner included.`;
    if (!even) return `Both corners are ${radius}\u00a0px, so a gap of ${side}\u00a0px is ${atCorner}\u00a0px at the corner.`;
    if (inner === 0) return `${radius} − ${side} leaves a square inner corner, and the gap is still ${side}\u00a0px there.`;
    return `${radius} − ${side} leaves an inner corner of ${inner}\u00a0px, and the gap is ${side}\u00a0px all the way round.`;
  });

  export const reading = (): string => result;

  // ---------- The ball, which is as wide as the gap at the side ----------

  let lensEl: HTMLElement | undefined = $state();
  let ballEl: HTMLElement | undefined = $state();
  /** The enlarged corner's size, in px of the frame it enlarges. */
  let room = $state({ width: 90, height: 44 });
  /** How far the ball has rolled, from 0 at the foot of the side to 1 at the end of the top. */
  let rolled = $state(0);
  let furthest = $state(0);
  let spoken = $state('');
  let held: { id: number; x: number; y: number } | null = null;

  const ball = $derived(gap / 2);
  /** The ball keeps to the frame, so its centre turns round the frame's own centre. */
  const turn = $derived(radius - ball);
  const legs = $derived.by(() => {
    const up = Math.max(0, room.height - ball - 2 - radius);
    const round = (turn * Math.PI) / 2;
    const along = Math.max(0, room.width - ball - 4 - radius);
    return { up, round, along, all: up + round + along };
  });
  const track = $derived(`M${ball} ${radius + legs.up}V${radius}A${turn} ${turn} 0 0 1 ${radius} ${ball}H${radius + legs.along}`);
  const at = $derived.by(() => {
    const gone = rolled * legs.all;
    if (gone < legs.up) return { x: ball, y: radius + legs.up - gone };
    if (gone > legs.up + legs.round) return { x: radius + gone - legs.up - legs.round, y: ball };
    const angle = (gone - legs.up) / turn;
    return { x: radius - turn * Math.cos(angle), y: radius - turn * Math.sin(angle) };
  });
  const passed = $derived(furthest * legs.all > legs.up + legs.round * 0.75);
  /** What is left of the corner between the ball's way and the picture. Nothing, when the two curves share a centre. */
  const loose = $derived.by(() => {
    const far = gap + inner;
    const near = Math.max(0, radius - gap);
    return `M${gap} ${far}V${radius}A${near} ${near} 0 0 1 ${radius} ${gap}H${far}A${inner} ${inner} 0 0 0 ${gap} ${far}Z`;
  });

  $effect(() => {
    if (!lensEl) return;
    const fit = new ResizeObserver(([entry]) => {
      room = { width: entry.contentRect.width / ZOOM, height: entry.contentRect.height / ZOOM };
    });
    fit.observe(lensEl);
    return () => fit.disconnect();
  });

  function roll(to: number) {
    const before = passed;
    rolled = Math.min(1, Math.max(0, to));
    furthest = Math.max(furthest, rolled);
    if (passed && !before) spoken = result;
  }

  /** How far along its way the ball is when it is nearest to a point. */
  function nearest(x: number, y: number): number {
    if (x < radius && y < radius) return (legs.up + turn * Math.atan2(radius - y, radius - x)) / legs.all;
    const onSide = x < radius || (y >= radius && rolled * legs.all < legs.up + legs.round / 2);
    return (onSide ? radius + legs.up - y : legs.up + legs.round + x - radius) / legs.all;
  }

  function point(event: PointerEvent) {
    const box = lensEl!.getBoundingClientRect();
    return { x: (event.clientX - box.left) / ZOOM, y: (event.clientY - box.top) / ZOOM };
  }

  function onDown(event: PointerEvent) {
    if (event.button !== 0 || held) return;
    const from = point(event);
    held = { id: event.pointerId, x: from.x - at.x, y: from.y - at.y };
    ballEl!.setPointerCapture(event.pointerId);
  }

  function onMove(event: PointerEvent) {
    if (held?.id !== event.pointerId) return;
    const to = point(event);
    roll(nearest(to.x - held.x, to.y - held.y));
  }

  function onUp(event: PointerEvent) {
    if (held?.id === event.pointerId) held = null;
  }

  function onKey(event: KeyboardEvent) {
    const step = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05, Home: -1, End: 1 }[event.key];
    if (step === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    roll(rolled + step);
  }

  const place = $derived(at.y === ball ? 'along the top' : at.x === ball ? 'at the side' : 'at the corner');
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

<div class="lens" class:is-same={mode === 'same'}>
  <div class="zoomed" bind:this={lensEl}>
    {@render frame(true)}
    <svg class="marks" aria-hidden="true">
      <g transform={`scale(${ZOOM})`}>
        {#if furthest}<path class="trail" d={`M${ball} ${radius + legs.up}V${room.height}`} stroke-width={gap} />{/if}
        <path class="trail" d={track} pathLength="1" stroke-width={gap} stroke-dasharray={`${furthest} 2`} />
        {#if passed}<path class="loose" d={loose} />{/if}
        {#if showCentre}
          <circle class="round" cx={radius} cy={radius} r={radius} />
          {#if inner}<circle class="round" cx={radius} cy={radius} r={inner} />{/if}
          <circle class="centre" cx={radius} cy={radius} r="1.5" />
        {/if}
      </g>
    </svg>
    <div
      class="ball"
      role="slider"
      tabindex="0"
      aria-label="Ball in the gap"
      aria-describedby={`cc-hint-${uid}`}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={Math.round(rolled * 100)}
      aria-valuetext={place}
      bind:this={ballEl}
      style={`--size:${gap * ZOOM}px;transform:translate(${(at.x - ball) * ZOOM}px, ${(at.y - ball) * ZOOM}px);`}
      onpointerdown={onDown}
      onpointermove={onMove}
      onpointerup={onUp}
      onlostpointercapture={onUp}
      onkeydown={onKey}
    >
      <i style={`rotate:${(rolled * legs.all) / ball}rad;`}></i>
    </div>
  </div>
  <span class="note" aria-hidden="true">{ZOOM}×</span>
</div>

<p class="ui-stats">
  <span class="ui-stat">Side gap <span class="ui-count">{side ?? '–'} px</span></span>
  <span class="ui-stat"
    >Corner gap <span class="ui-count" class:is-ok={drawn && even} class:is-error={drawn && !even}>{atCorner ?? '–'} px</span></span
  >
</p>

<p id={`cc-hint-${uid}`} class={['ui-hint', (moved || passed) && (even ? 'is-hit' : 'is-miss')]}>
  {moved || passed ? result : 'Roll the ball through the gap, round the corner.'}
</p>
<p class="vh" role="status">{spoken}</p>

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
    pointer-events: none;
  }

  /* The top left corner of the frame. */
  .zoomed {
    position: absolute;
    inset: 14px 0 0 14px;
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

  .trail {
    fill: none;
    stroke: color-mix(in srgb, var(--ui-accent-vivid) 38%, var(--ui-surface));
  }

  .loose {
    fill: var(--ui-error);
  }

  .round {
    fill: none;
    stroke: var(--ui-accent-ink);
    vector-effect: non-scaling-stroke;
  }

  .round {
    stroke-width: 1.25;
    stroke-dasharray: 4 4;
  }

  .centre {
    fill: var(--ui-accent-ink);
  }

  .ball {
    position: absolute;
    left: 0;
    top: 0;
    width: var(--size);
    height: var(--size);
    border-radius: 50%;
    background: var(--ui-accent);
    touch-action: none;
    cursor: grab;
  }

  .ball:active {
    cursor: grabbing;
  }

  .ball::after {
    content: '';
    position: absolute;
    inset: min(0px, (var(--size) - 44px) / 2);
    border-radius: 50%;
  }

  /* A spot off its centre, which shows that it rolls. */
  .ball i {
    position: absolute;
    inset: 0;
  }

  .ball i::before {
    content: '';
    position: absolute;
    left: 18%;
    top: 18%;
    width: 24%;
    height: 24%;
    border-radius: 50%;
    background: rgb(255 255 255 / 80%);
  }

  .note {
    position: absolute;
    right: 10px;
    bottom: 10px;
    padding: 1px 6px;
    border-radius: var(--r-chip);
    background: var(--ui-surface);
    color: var(--ui-muted);
    font-size: var(--fs-label);
    line-height: 1.2;
  }

  @media (forced-colors: active) {
    .frame,
    .lens {
      border: 1px solid CanvasText;
    }

    .ball {
      forced-color-adjust: none;
      border: 2px solid CanvasText;
      background: Highlight;
    }
  }
</style>
