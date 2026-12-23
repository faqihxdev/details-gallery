<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { FLICK_SPEED, SLOP, SPRING_MS, STROKE_MS, speedAt, springAt, stretch, strokeAt, type Sample, type Stroke } from './flick';

  interface Props {
    /** With reads the speed at release as well as the distance, and closes at that speed. */
    readsSpeed: boolean;
    showSpeed?: boolean;
  }

  interface Drag {
    by: 'pointer' | 'finger';
    /** Where the sheet was when it was pressed. */
    from: number;
    /** 0 until the press has moved far enough to be a drag, then which way it set off. */
    way: 0 | 1 | -1;
    /** The sheet was still moving when it was pressed. */
    caught: boolean;
    /** The press began on Close, so unless it becomes a drag it is left to the click. */
    onButton: boolean;
    samples: Sample[];
  }

  const PLACE = 'Juniper Books';
  /** How long the Without sheet takes to open, close or spring back, whatever the finger did. */
  const TWEEN_MS = 300;
  /** The far end of the speed meter, in px/s. */
  const METER_TOP = 1500;
  const LINGER_MS = 1800;
  /** A click this soon after a drag is the end of the drag, not a press on Close. */
  const CLICK_ECHO_MS = 400;

  let { readsSpeed, showSpeed = false }: Props = $props();

  const uid = $props.id();
  const sheetId = `fd-sheet-${uid}`;
  const titleId = `fd-title-${uid}`;

  let stageEl: HTMLDivElement | undefined = $state();
  let rigEl: HTMLDivElement | undefined = $state();
  let sheetEl: HTMLElement | undefined = $state();
  let pinEl: HTMLButtonElement | undefined = $state();

  let open = $state(true);
  /** How far down the sheet is, in px, while it is held or moving. At rest, `open` says where it is. */
  let y = $state(0);
  let held = $state(false);
  let moving = $state(false);
  let speed = $state(0);
  let markShown = $state(false);
  let finger = $state<{ y: number; down: boolean } | null>(null);

  let flicks = $state(0);
  let ignored = $state(0);
  let result = $state<{ text: string; tone?: 'hit' | 'miss' } | null>(null);
  let spoken = $state('');

  let drag: Drag | null = null;
  let press: { id: number; y: number } | null = null;
  let draggedAt = -Infinity;
  let frame = 0;
  let speedFrame = 0;
  let playRun = 0;
  let markTimer = 0;

  const shown = $derived(open || held || moving);
  const place = $derived(held || moving ? `${y}px` : open ? '0px' : '100%');
  const meterValue = $derived(speed === 0 ? '0 px/s' : `${speed > 0 ? '↓' : '↑'} ${Math.abs(speed)} px/s`);

  const height = () => sheetEl?.offsetHeight ?? 0;
  const toTen = (value: number) => Math.round(value / 10) * 10;

  function say(text: string, tone?: 'hit' | 'miss', speak = true) {
    result = { text, tone };
    if (!speak) return;
    spoken = '';
    void tick().then(() => (spoken = text));
  }

  // ---------- Opening and closing ----------

  function stop() {
    cancelAnimationFrame(frame);
    moving = false;
  }

  /** Sends the sheet to one end from wherever it is. Only With sets off at the speed it was let go. */
  function settle(toOpen: boolean, from: number, releaseSpeed = 0) {
    stop();
    held = false;
    open = toOpen;
    y = from;
    if (!toOpen && sheetEl?.contains(document.activeElement)) pinEl?.focus({ preventScroll: true });
    if (prefersReducedMotion.current) return;

    const to = toOpen ? 0 : height();
    const length = readsSpeed ? SPRING_MS : TWEEN_MS;
    const start = performance.now();
    // At its top or above, an upward throw has nowhere to go. From lower down it gives a little there.
    const pace = from <= 0 ? Math.max(0, releaseSpeed) : releaseSpeed;
    const sprung = (seconds: number) => {
      const at = springAt(from, to, pace, seconds);
      return from > 0 && at < 0 ? stretch(at) : at;
    };
    moving = true;
    const run = (now: number) => {
      const ms = Math.max(0, now - start);
      y = readsSpeed ? sprung(ms / 1000) : from + (to - from) * cubicOut(Math.min(1, ms / length));
      if (ms >= length || (!toOpen && y >= to)) moving = false;
      else frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
  }

  const restingAt = () => (moving ? y : open ? 0 : height());

  function close(how: string) {
    if (!open) return;
    stopPlay();
    settle(false, restingAt());
    if (stageEl) playTactile(stageEl, 'panel-close');
    say(`Closed with ${how}.`);
  }

  function onClose(event: MouseEvent) {
    if (event.detail !== 0 && performance.now() - draggedAt < CLICK_ECHO_MS) return;
    close('the Close button');
  }

  function onPin() {
    if (open) {
      close('the pin');
      return;
    }
    stopPlay();
    settle(true, restingAt());
    if (stageEl) playTactile(stageEl, 'panel-open');
    say('Opened from the pin.');
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    event.stopPropagation();
    close('Escape');
  }

  // ---------- The drag, whatever moves it ----------

  function begin(by: Drag['by'], t: number, onButton = false) {
    drag = { by, from: restingAt(), way: 0, caught: moving, onButton, samples: [{ t, y: 0 }] };
    if (!moving) return;
    stop();
    y = drag.from;
    held = true;
  }

  function step(dy: number, t: number) {
    const d = drag;
    if (!d) return;
    d.samples.push({ t, y: dy });
    if (d.way === 0) {
      if (Math.abs(dy) < SLOP) return;
      d.way = dy > 0 ? 1 : -1;
      held = true;
      clearTimeout(markTimer);
      markShown = true;
      if (sheetEl) playTactile(sheetEl, 'lift', 0.6);
    }
    const at = d.from + dy - d.way * SLOP;
    y = at < 0 ? stretch(at) : Math.min(at, height());
    speed = toTen(speedAt(d.samples, t));
  }

  /** Brings the meter back to 0 while a held finger rests, since resting sends no events. */
  function watchSpeed(now: number) {
    if (drag?.by !== 'pointer') return;
    if (drag.way !== 0 || drag.caught) speed = toTen(speedAt(drag.samples, now));
    speedFrame = requestAnimationFrame(watchSpeed);
  }

  function restMark() {
    clearTimeout(markTimer);
    markTimer = window.setTimeout(() => (markShown = false), LINGER_MS);
  }

  /** The drag was taken away and never let go, so the sheet returns to where it was. */
  function abort() {
    if (!drag) return;
    drag = null;
    restMark();
    if (held) settle(open, y);
  }

  function finish(t: number, speak = true) {
    const d = drag;
    if (!d) return;
    drag = null;
    if (d.way === 0 && !d.caught) return;
    restMark();
    if (d.way === 0 && d.onButton) {
      settle(open, y);
      return;
    }
    if (d.by === 'pointer' && d.way !== 0) draggedAt = performance.now();

    const released = d.way === 0 ? 0 : speedAt(d.samples, t);
    speed = toTen(released);
    const short = Math.round(height() / 2 - y);
    const pastHalf = short <= 0;
    const down = released > 0;
    // At the top there is nowhere further up to go, so only a flick down means something there.
    const flicked = Math.abs(speed) >= FLICK_SPEED && (down || y > 0);
    const closes = readsSpeed && flicked ? down : pastHalf;
    const lost = flicked && closes !== down;
    const pulled = Math.max(1, Math.round(y));

    settle(!closes, y, released);
    if (flicked) flicks += 1;
    if (lost) ignored += 1;

    const pace = `${Math.abs(speed)} px/s`;
    if (lost && down) say(`Flicked down at ${pace}, but let go ${short} px short of half way, so it sprang back.`, 'miss', speak);
    else if (lost) say(`Flicked back up at ${pace}, but let go past half way, so it closed.`, 'miss', speak);
    else if (readsSpeed && flicked && down) say(`Flicked down at ${pace}, so it closed after ${pulled} px.`, 'hit', speak);
    else if (readsSpeed && flicked) say(`Flicked back up at ${pace}, so it stayed open.`, 'hit', speak);
    else if (closes) say('Dragged past half way, so it closed.', undefined, speak);
    else if (y <= 0) say('Pulled up, but it was already open.', undefined, speak);
    else say(`Let go ${short} px short of half way, so it went back.`, undefined, speak);

    if (stageEl) playTactile(stageEl, lost ? 'miss' : closes ? 'panel-close' : 'drop');
  }

  // ---------- The visitor's pointer ----------

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    stopPlay();
    press = { id: event.pointerId, y: event.clientY };
    draggedAt = -Infinity;
    begin('pointer', event.timeStamp, !!(event.target as Element).closest('button'));
    speedFrame = requestAnimationFrame(watchSpeed);
  }

  function onPointerMove(event: PointerEvent) {
    if (press?.id !== event.pointerId) return;
    // The button came up where the page did not hear it.
    if (event.buttons === 0) {
      press = null;
      abort();
      return;
    }
    const pressed = drag?.way === 0;
    step(event.clientY - press.y, event.timeStamp);
    if (pressed && drag?.way) sheetEl?.setPointerCapture(event.pointerId);
  }

  function onPointerUp(event: PointerEvent) {
    if (press?.id !== event.pointerId) return;
    press = null;
    finish(event.timeStamp);
  }

  function onPointerCancel(event: PointerEvent) {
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

  /** Opens the sheet for a stroke. Resolves false when the visitor took over. */
  export async function ready(): Promise<boolean> {
    stopPlay();
    result = null;
    if (open && !moving) return true;
    settle(true, restingAt());
    return during(prefersReducedMotion.current ? 0 : 640, playRun);
  }

  /** Plays one stroke through the same code a real drag uses, and gives back the result line. */
  export async function play(stroke: Stroke): Promise<string> {
    if (press) return '';
    stopPlay();
    const run = playRun;
    const still = prefersReducedMotion.current;

    finger = { y: 0, down: false };
    if (!(await during(still ? 0 : 320, run))) return '';
    // The stroke keeps its own clock, so a slow frame does not make a slow flick.
    const start = performance.now();
    const length = STROKE_MS[stroke];
    const tall = height();
    begin('finger', start);
    const follow = (ms: number) => {
      const dy = strokeAt(stroke, ms, tall);
      step(dy, start + ms);
      finger = { y: dy, down: true };
    };
    if (still) {
      for (let ms = 5; ms <= length; ms += 5) follow(ms);
      // Held for a moment, so the place it is let go can be seen.
      if (!(await during(900, run))) return '';
    } else if (!(await during(length, run, follow))) return '';
    finish(start + length, false);
    if (finger) finger = { y: finger.y, down: false };
    const text = result?.text ?? '';
    await during(still ? 0 : 260, run);
    if (run === playRun) finger = null;
    return text;
  }

  onMount(() => {
    const fit = new ResizeObserver(([entry]) => {
      const { width, height: tall } = entry.contentRect;
      rigEl?.style.setProperty('--u', `${Math.min(width / 212, tall / 236)}px`);
    });
    if (stageEl) fit.observe(stageEl);
    return () => {
      fit.disconnect();
      playRun += 1;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(speedFrame);
      clearTimeout(markTimer);
    };
  });
</script>

<!-- On the window, since a pointer can leave the sheet before the sheet holds it. -->
<svelte:window onpointermove={onPointerMove} onpointerup={onPointerUp} onpointercancel={onPointerCancel} />

<div class="fd-stage ui-well" bind:this={stageEl}>
  <div class="fd-rig" bind:this={rigEl}>
    <div class="fd-phone">
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="fd-screen" onkeydown={onKeydown}>
        <svg class="fd-map" viewBox="0 0 176 364" aria-hidden="true">
          <path class="fd-park" d="M0 196h52q6 0 6 6v52q0 6-6 6H0Z M120 286h56v78h-56q-6 0-6-6v-66q0-6 6-6Z" />
          <path class="fd-water" d="M176 118V214Q150 206 140 184T112 150Q96 138 98 100V0H176Z" />
          <path class="fd-road" d="M-6 178H92Q112 178 118 194L130 226Q134 236 146 236H182 M-6 270H182 M64 370V178Q64 140 40 128L-6 106 M104 370V232" />
          <path class="fd-lane" d="M-6 316H104 M26 270V370 M64 226H-6 M146 236V270" />
        </svg>
        <button type="button" class="fd-pin" aria-expanded={open} aria-controls={sheetId} bind:this={pinEl} onclick={onPin}>
          <svg viewBox="0 0 24 30" aria-hidden="true">
            <path d="M12 1.5a10 10 0 0 1 10 10c0 6.4-6.3 11.6-10 17-3.7-5.4-10-10.6-10-17a10 10 0 0 1 10-10Z" />
            <circle cx="12" cy="11.5" r="3.6" />
          </svg>
          <span>{PLACE}</span>
        </button>

        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <section
          class="fd-sheet"
          class:is-away={!shown}
          id={sheetId}
          aria-labelledby={titleId}
          inert={!shown}
          style:translate={`0 ${place}`}
          bind:this={sheetEl}
          onpointerdown={onPointerDown}
        >
          <i class="fd-handle" aria-hidden="true"></i>
          <p class="fd-title" id={titleId}>{PLACE}</p>
          <p class="fd-line">Bookshop, open until 6 pm</p>
          <button type="button" class="fd-close" aria-label="Close" onclick={onClose}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>
          </button>
          <svg class="fd-photo" viewBox="0 0 156 72" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <path class="fd-wall" d="M20 0h116v72H20Z" />
            <path class="fd-glass" d="M32 26h54v32H32Z M98 26h26v46H98Z" />
            <path class="fd-book-a" d="M37 40h6v18h-6Z M58 36h5v22h-5Z M76 42h6v16h-6Z" />
            <path class="fd-book-b" d="M44 37h5v21h-5Z M64 41h6v17h-6Z" />
            <path class="fd-book-c" d="M50 42h7v16h-7Z M71 38h4v20h-4Z" />
            <path class="fd-awning" d="M26 12h104l6 14q0 5-5 5h-9.33q-5 0-5-5q0 5-5 5h-9.33q-5 0-5-5q0 5-5 5h-9.33q-5 0-5-5q0 5-5 5h-9.33q-5 0-5-5q0 5-5 5h-9.33q-5 0-5-5q0 5-5 5h-9.33q-5 0-5-5Z" />
          </svg>
        </section>

        {#if readsSpeed}
          <div class="fd-half" class:is-on={showSpeed && markShown} aria-hidden="true"><span>Half way</span></div>
        {/if}
        {#if finger}
          <i class="fd-finger" class:is-down={finger.down} style:--y={`${finger.y}px`} aria-hidden="true"></i>
        {/if}
        <i class="fd-home" aria-hidden="true"></i>
      </div>
    </div>
  </div>
</div>

{#if readsSpeed}
  <div class="ui-meter" class:is-off={!showSpeed} aria-hidden="true">
    <span class="ui-meter-dot" class:is-lit={Math.abs(speed) >= FLICK_SPEED}></span>
    <span class="ui-meter-label">Speed</span>
    <span class="fd-gauge" style:--mark={FLICK_SPEED / METER_TOP}>
      <span class="ui-meter-track"><span class="ui-meter-fill" style:transform={`scaleX(${Math.min(1, Math.abs(speed) / METER_TOP)})`}></span></span>
    </span>
    <span class="ui-meter-value fd-value">{meterValue}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Flicks <span class="ui-count">{flicks}</span></span>
  <span class="ui-stat">Ignored <span class="ui-count" class:is-error={ignored > 0}>{ignored}</span></span>
</p>

<p class="ui-hint" class:is-hit={result?.tone === 'hit'} class:is-miss={result?.tone === 'miss'}>
  {result?.text ?? 'Flick the sheet down, short and quick. Press the pin to bring it back.'}
</p>
<p class="vh" role="status">{spoken}</p>

<style>
  .fd-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 260px;
    overflow: hidden;
    container-type: size;
  }

  /* The phone stands on the foot of the stage and runs out of its top, so the sheet is large
     enough to flick. Before the script measures the stage, its size alone sets the scale. */
  .fd-rig {
    --u: min(calc(100cqw / 212), calc(100cqh / 236));
    position: absolute;
    inset: auto 0 calc(var(--u) * 8);
    display: grid;
    justify-items: center;
  }

  .fd-phone {
    width: calc(var(--u) * 188);
    height: calc(var(--u) * 376);
    padding: calc(var(--u) * 6);
    border-radius: calc(var(--u) * 26);
    background: #1f2429;
  }

  .fd-screen {
    position: relative;
    height: 100%;
    overflow: hidden;
    border-radius: calc(var(--u) * 20);
    background: #e6eaee;
    color: var(--ui-ink);
    isolation: isolate;
  }

  .fd-map {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
  }

  .fd-park {
    fill: #cbdfc9;
  }

  .fd-water {
    fill: #bcd6e6;
  }

  .fd-road,
  .fd-lane {
    stroke: #ffffff;
    stroke-width: 9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .fd-lane {
    stroke-width: 4.5;
  }

  .fd-pin {
    position: absolute;
    left: 50%;
    bottom: calc(var(--u) * 154);
    display: grid;
    justify-items: center;
    min-width: 44px;
    min-height: 44px;
    padding: 0 calc(var(--u) * 6);
    border: 0;
    background: none;
    color: var(--ui-ink);
    translate: -50% 0;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .fd-pin:focus-visible {
    border-radius: var(--r-control);
  }

  .fd-pin svg {
    width: calc(var(--u) * 26);
    height: calc(var(--u) * 32);
  }

  .fd-pin path {
    fill: var(--ui-accent);
    stroke: #ffffff;
    stroke-width: 1.5;
  }

  .fd-pin circle {
    fill: #ffffff;
  }

  .fd-pin span {
    padding: 0 calc(var(--u) * 5);
    border-radius: 999px;
    background: #ffffff;
    font-size: calc(var(--u) * 10);
    font-weight: 600;
    line-height: calc(var(--u) * 15);
    white-space: nowrap;
  }

  /* A fingertip stands in for the thumb when the visitor points with a mouse. */
  .fd-sheet {
    position: absolute;
    inset: auto 0 0;
    height: calc(var(--u) * 150);
    border-radius: calc(var(--u) * 16) calc(var(--u) * 16) 0 0;
    background: var(--ui-surface);
    box-shadow: 0 calc(var(--u) * -3) calc(var(--u) * 14) rgba(24, 39, 62, 0.16);
    touch-action: pinch-zoom;
    user-select: none;
    -webkit-user-select: none;
    cursor:
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='34' height='34' viewBox='0 0 34 34'%3E%3Ccircle cx='17' cy='17' r='15' fill='%23edcbb3' fill-opacity='.72' stroke='%23a27d68'/%3E%3C/svg%3E")
        17 17,
      grab;
  }

  /* More sheet below its foot, for when it is pulled up past its top. */
  .fd-sheet::after {
    content: '';
    position: absolute;
    inset: 100% 0 auto;
    height: 24px;
    background: inherit;
  }

  .fd-sheet.is-away {
    visibility: hidden;
  }

  .fd-handle {
    position: absolute;
    left: 50%;
    top: calc(var(--u) * 6);
    width: calc(var(--u) * 30);
    height: calc(var(--u) * 4);
    translate: -50% 0;
    border-radius: 999px;
    background: #bcc4cd;
  }

  .fd-title,
  .fd-line {
    position: absolute;
    left: calc(var(--u) * 12);
    margin: 0;
    white-space: nowrap;
  }

  .fd-title {
    top: calc(var(--u) * 17);
    font-size: calc(var(--u) * 14);
    font-weight: 700;
    line-height: calc(var(--u) * 18);
    letter-spacing: -0.014em;
  }

  .fd-line {
    top: calc(var(--u) * 35);
    color: var(--ui-muted);
    font-size: calc(var(--u) * 10.5);
    line-height: calc(var(--u) * 14);
  }

  .fd-close {
    position: absolute;
    right: calc(var(--u) * 10);
    top: calc(var(--u) * 17);
    display: grid;
    place-items: center;
    width: calc(var(--u) * 24);
    height: calc(var(--u) * 24);
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--ui-sunken);
    color: var(--ui-muted);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  /* The button stays 44 px to a finger, however small the drawn phone is. */
  .fd-close::after {
    content: '';
    position: absolute;
    left: 50%;
    top: 50%;
    width: 44px;
    height: 44px;
    translate: -50% -50%;
  }

  .fd-close svg {
    width: calc(var(--u) * 14);
    height: calc(var(--u) * 14);
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
  }

  @media (hover: hover) and (pointer: fine) {
    .fd-close:hover {
      color: var(--ui-ink);
    }
  }

  .fd-photo {
    position: absolute;
    left: calc(var(--u) * 10);
    top: calc(var(--u) * 58);
    width: calc(var(--u) * 156);
    height: calc(var(--u) * 72);
    border-radius: calc(var(--u) * 10);
    background: #dfe9f2;
  }

  .fd-wall {
    fill: #f3e6d3;
  }

  .fd-glass {
    fill: #56718a;
  }

  .fd-awning {
    fill: #2f7d6b;
  }

  .fd-book-a {
    fill: #f2c84b;
  }

  .fd-book-b {
    fill: #ffffff;
  }

  .fd-book-c {
    fill: #e08b74;
  }

  .fd-home {
    position: absolute;
    left: 50%;
    bottom: calc(var(--u) * 6);
    width: calc(var(--u) * 56);
    height: calc(var(--u) * 4);
    translate: -50% 0;
    border-radius: 999px;
    background: #17191c;
    opacity: 0.8;
    pointer-events: none;
  }

  /* ---------- Overlay: where the top of the sheet has to be for distance alone to close it ---------- */
  .fd-half {
    position: absolute;
    left: 0;
    right: 0;
    bottom: calc(var(--u) * 75 - 1px);
    border-top: 2px dashed var(--ui-accent);
    pointer-events: none;
    opacity: 0;
    transition: opacity var(--t-settle) ease;
  }

  .fd-half.is-on {
    opacity: 1;
  }

  .fd-half span {
    position: absolute;
    left: calc(var(--u) * 8);
    top: -1px;
    padding: 0 calc(var(--u) * 6);
    border-radius: 999px;
    background: var(--ui-accent);
    color: #ffffff;
    font-size: max(10px, calc(var(--u) * 9));
    font-weight: 600;
    line-height: 1.6;
    white-space: nowrap;
    translate: 0 -50%;
  }

  /* The flat skin and outline of the hand on Thumb reach. */
  .fd-finger {
    position: absolute;
    left: calc(50% - 17px);
    bottom: calc(var(--u) * 126 - 17px);
    width: 34px;
    height: 34px;
    border: 1px solid #a27d68;
    border-radius: 50%;
    background: rgb(237 203 179 / 72%);
    translate: 0 var(--y);
    transform: scale(1.25);
    opacity: 0.5;
    pointer-events: none;
    transition:
      transform var(--t-quick) var(--ease-press),
      opacity var(--t-quick) ease;
  }

  .fd-finger.is-down {
    transform: none;
    opacity: 1;
  }

  /* The notch in the meter is the speed that counts as a flick. */
  .fd-gauge {
    position: relative;
    flex: 1;
    display: flex;
    min-width: 24px;
  }

  .fd-gauge::after {
    content: '';
    position: absolute;
    left: calc(var(--mark) * 100%);
    top: -4px;
    bottom: -4px;
    width: 2px;
    margin-left: -1px;
    border-radius: 1px;
    background: var(--ui-ink);
  }

  .fd-value {
    min-width: 7.6em;
    text-align: right;
  }

  @media (max-width: 719px) {
    .fd-stage {
      min-height: 330px;
    }
  }
</style>
