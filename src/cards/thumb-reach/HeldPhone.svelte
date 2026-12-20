<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import {
    PHONE,
    PHONE_LEFT,
    PIVOT,
    REST,
    SCREEN_RECT,
    STILL,
    ZONES,
    inReach,
    poseFor,
    shiftFor,
    stretchToward,
    target,
    type Hand,
    type PhonePose,
    type Placement,
    type ThumbPose,
  } from './grip';
  import { NOTES, PACE, type Note } from './notes';

  interface Props {
    placement: Placement;
    hand: Hand;
    showZone?: boolean;
  }

  let { placement, hand, showZone = false }: Props = $props();

  const uid = $props.id();
  const clipId = `tr-clip-${uid}`;
  const palmId = `tr-palm-${uid}`;

  let notes = $state<Note[]>([...NOTES]);
  let busy = $state(false);
  let pressed = $state(false);
  let result = $state<{ text: string; tone: 'hit' | 'miss' } | null>(null);
  let spoken = $state('');

  let stageEl: HTMLDivElement | undefined = $state();
  let rigEl: HTMLDivElement | undefined = $state();
  let phoneEl: HTMLDivElement | undefined = $state();
  let thumbEl: SVGGElement | undefined = $state();

  let thumb: ThumbPose = { ...REST };
  let phone: PhonePose = { ...STILL };
  let run = 0;
  let nextId = 100;
  const live = new Set<Animation>();

  const left = $derived(hand === 'left');
  const phoneLeft = $derived(PHONE_LEFT[hand]);
  const origin = $derived({
    x: (left ? 320 - PIVOT.x : PIVOT.x) - phoneLeft,
    y: PIVOT.y - PHONE.top,
  });

  const thumbCss = (p: ThumbPose) => `translate(${PIVOT.x}px, ${PIVOT.y}px) rotate(${p.angle}deg) translateX(${p.out}px)`;

  function phoneCss(p: PhonePose) {
    const flip = left ? -1 : 1;
    const x = ((p.x * flip) / PHONE.width) * 100;
    const y = (p.y / PHONE.height) * 100;
    return `rotate(${p.turn * flip}deg) translate(${x}%, ${y}%)`;
  }

  const stillMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function animate(el: Element | undefined, from: string, to: string, ms: number, easing: string) {
    if (!el) return Promise.resolve();
    const anim = el.animate([{ transform: from }, { transform: to }], {
      duration: stillMotion() ? 0 : ms,
      easing,
      fill: 'forwards',
    });
    live.add(anim);
    return anim.finished.then(
      () => {
        live.delete(anim);
      },
      () => {
        live.delete(anim);
      },
    );
  }

  function moveThumb(to: ThumbPose, ms: number, easing = 'cubic-bezier(.3,.7,.3,1)') {
    const from = thumbCss(thumb);
    thumb = to;
    return animate(thumbEl, from, thumbCss(to), ms, easing);
  }

  function movePhone(to: PhonePose, ms: number, easing = 'cubic-bezier(.45,0,.25,1)') {
    const from = phoneCss(phone);
    phone = to;
    return animate(phoneEl, from, phoneCss(to), ms, easing);
  }

  const wait = (ms: number) => new Promise((done) => window.setTimeout(done, ms));

  function tap(button: HTMLElement) {
    pressed = true;
    playTactile(button, 'press');
    window.setTimeout(() => (pressed = false), PACE.press);
    notes = [{ id: nextId++, title: 'New note', line: 'Just now', fresh: true }, ...notes.map((n) => ({ ...n, fresh: false }))];
  }

  function report(shifted: boolean) {
    const where =
      placement === 'top'
        ? left
          ? 'New, across the screen in the top corner'
          : 'New in the top corner'
        : left
          ? 'New in the bottom left'
          : 'New in the bottom right';
    result = shifted
      ? { text: `Shifted the grip to reach ${where}.`, tone: 'miss' }
      : { text: `Reached ${where} without moving the grip.`, tone: 'hit' };
    spoken = result.text;
  }

  async function reach(event: MouseEvent) {
    if (busy) return;
    const button = event.currentTarget as HTMLElement;
    busy = true;
    result = null;
    spoken = '';
    const id = ++run;
    const gone = () => id !== run;
    const point = target(placement, hand);

    if (inReach(point)) {
      await moveThumb(poseFor(point), PACE.reach);
      if (gone()) return;
      tap(button);
      report(false);
      await wait(stillMotion() ? PACE.still : PACE.linger);
      if (gone()) return;
      await moveThumb({ ...REST }, PACE.settle);
    } else {
      const shift = shiftFor(point);
      if (!stillMotion()) {
        await moveThumb(stretchToward(point), PACE.stretch);
        if (gone()) return;
        await wait(PACE.hold);
        if (gone()) return;
        playTactile(button, 'lift');
      }
      await movePhone(shift.phone, PACE.shift);
      if (gone()) return;
      await moveThumb(poseFor(shift.lands), PACE.land);
      if (gone()) return;
      tap(button);
      report(true);
      await wait(stillMotion() ? PACE.still : PACE.linger);
      if (gone()) return;
      await Promise.all([movePhone({ ...STILL }, PACE.settle), moveThumb({ ...REST }, PACE.settle)]);
    }
    if (!gone()) busy = false;
  }

  onMount(() => {
    const fit = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      rigEl?.style.setProperty('--u', `${Math.min(width, height) / 320}px`);
    });
    if (stageEl) fit.observe(stageEl);
    return () => {
      fit.disconnect();
      run += 1;
      for (const anim of live) anim.cancel();
    };
  });
</script>

<div class="tr-stage" bind:this={stageEl}>
  <div class="tr-rig" bind:this={rigEl}>
    <div
      class="tr-phone"
      bind:this={phoneEl}
      style:left="calc(var(--u) * {phoneLeft})"
      style:transform-origin="calc(var(--u) * {origin.x}) calc(var(--u) * {origin.y})"
    >
      <svg class="tr-fingers" class:is-left={left} viewBox="-40 0 240 306" aria-hidden="true">
        <path
          class="tr-skin"
          d="M-11 144H40V170H-11A13 13 0 0 1 -11 144ZM-15 176H40V202H-15A13 13 0 0 1 -15 176ZM-13 208H40V234H-13A13 13 0 0 1 -13 208ZM-7 240H40V264H-7A12 12 0 0 1 -7 240Z"
        />
      </svg>
      <div class="tr-body">
      <div class="tr-screen">
        <i class="tr-notch" aria-hidden="true"></i>
        <div class="tr-head">
          <p class="tr-title">Notes</p>
          {#if placement === 'top'}
            <button type="button" class="tr-new tr-new-top" class:is-pressed={pressed} aria-disabled={busy} onclick={reach}>
              New
            </button>
          {/if}
        </div>
        <ul class="tr-list">
          {#each notes as note (note.id)}
            <li class:is-fresh={note.fresh}>
              <span class="tr-note">{note.title}</span>
              <span class="tr-line">{note.line}</span>
            </li>
          {/each}
        </ul>
        {#if placement === 'bottom'}
          <button
            type="button"
            class="tr-new tr-fab"
            class:is-left={left}
            class:is-pressed={pressed}
            aria-disabled={busy}
            onclick={reach}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>
            New
          </button>
        {/if}
      </div>
      </div>
    </div>

    {#if showZone}
      <svg class="tr-art" class:is-left={left} viewBox="0 0 320 320" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <rect
              x={SCREEN_RECT.x}
              y={SCREEN_RECT.y}
              width={SCREEN_RECT.width}
              height={SCREEN_RECT.height}
              rx={SCREEN_RECT.radius}
            />
          </clipPath>
        </defs>
        <g clip-path="url(#{clipId})">
          <path class="tr-zone-shift" d={ZONES.shift} fill-rule="evenodd" />
          <path class="tr-zone-stretch" d={ZONES.stretch} fill-rule="evenodd" />
          <path class="tr-zone-easy" d={ZONES.easy} />
          <path class="tr-edge" d={ZONES.easy} />
          <path class="tr-edge" d={ZONES.stretchEdge} />
        </g>
      </svg>
      <ul class="tr-key" class:is-left={left} aria-hidden="true">
        <li><i class="tr-key-easy"></i>Easy</li>
        <li><i class="tr-key-stretch"></i>Stretch</li>
        <li><i class="tr-key-shift"></i>Shift grip</li>
      </ul>
    {/if}

    <svg class="tr-art tr-hand" class:is-left={left} viewBox="0 0 320 320" aria-hidden="true">
      <defs>
        <clipPath id={palmId}>
          <path d="M-200 -200H298V270C306 282 309 305 307 330V520H-200Z" />
        </clipPath>
      </defs>
      <g clip-path="url(#{palmId})">
        <g class="tr-thumb" bind:this={thumbEl} style:transform={thumbCss(REST)}>
          <path class="tr-skin" d="M-150 -16H102A16 16 0 0 1 102 16H-150Z" />
          <path class="tr-nail" d="M89 -10H98A10 10 0 0 1 98 10H89A10 10 0 0 1 89 -10Z" />
        </g>
      </g>
      <path class="tr-skin" d="M196 330C206 312 220 300 232 290C240 282 244 268 258 262C274 255 290 258 298 270C306 282 309 305 307 330Z" />
    </svg>
  </div>
</div>

<p class="ui-hint" class:is-hit={result?.tone === 'hit'} class:is-miss={result?.tone === 'miss'}>
  {#if result}
    {result.text}
  {:else}
    <span class="ui-hint-pointer">Press New to see how the thumb reaches it.</span>
    <span class="ui-hint-touch">Tap New to see how the thumb reaches it.</span>
  {/if}
</p>
<p class="vh" role="status">{spoken}</p>

<style>
  .tr-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 250px;
    container-type: inline-size;
    overflow: hidden;
  }

  /* Before the script measures the stage, the width alone sets the scale. */
  .tr-rig {
    --u: calc(100cqw / 320 * 0.94);
    --skin: #b9c1ca;
    --skin-line: #8d97a2;
    position: absolute;
    left: 50%;
    bottom: 0;
    width: calc(var(--u) * 320);
    height: calc(var(--u) * 320);
    translate: -50% 0;
  }

  .tr-art {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }

  .tr-art.is-left {
    transform: scaleX(-1);
  }

  .tr-skin {
    fill: var(--skin);
    stroke: var(--skin-line);
    stroke-width: 1.5;
    stroke-linejoin: round;
  }

  .tr-nail {
    fill: #dde2e7;
  }

  .tr-thumb {
    transform-box: view-box;
    transform-origin: 0 0;
  }

  /* The hand sits above the phone's floating button, so the thumb lands on it, not under it. */
  .tr-hand {
    z-index: 2;
  }

  .tr-zone-easy,
  .tr-key-easy {
    fill: color-mix(in srgb, var(--ui-accent-vivid) 30%, transparent);
    background: color-mix(in srgb, var(--ui-accent-vivid) 30%, transparent);
  }

  .tr-zone-stretch,
  .tr-key-stretch {
    fill: color-mix(in srgb, var(--ui-accent-vivid) 11%, transparent);
    background: color-mix(in srgb, var(--ui-accent-vivid) 11%, transparent);
  }

  .tr-zone-shift,
  .tr-key-shift {
    fill: rgba(23, 25, 28, 0.06);
    background: rgba(23, 25, 28, 0.06);
  }

  .tr-edge {
    fill: none;
    stroke: var(--ui-accent);
    stroke-opacity: 0.55;
    stroke-width: 1.5;
    stroke-dasharray: 4 4;
    stroke-linecap: round;
  }

  .tr-key {
    position: absolute;
    top: calc(var(--u) * 14);
    left: calc(var(--u) * 2);
    display: grid;
    gap: calc(var(--u) * 5);
    margin: 0;
    padding: 0;
    list-style: none;
    width: calc(var(--u) * 64);
    font-size: max(11px, calc(var(--u) * 10.5));
    font-weight: 600;
    line-height: 1.15;
    color: var(--ui-muted);
  }

  .tr-key.is-left {
    left: auto;
    right: calc(var(--u) * 2);
  }

  .tr-key li {
    display: flex;
    align-items: flex-start;
    gap: 4px;
  }

  .tr-key i {
    flex: none;
    width: 9px;
    height: 9px;
    margin-top: calc(0.575em - 4.5px);
    border-radius: 999px;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 55%, transparent);
  }

  .tr-key i.tr-key-shift {
    box-shadow: inset 0 0 0 1px rgba(23, 25, 28, 0.3);
  }

  .tr-phone {
    position: absolute;
    top: calc(var(--u) * 6);
    width: calc(var(--u) * 160);
    height: calc(var(--u) * 306);
  }

  .tr-fingers {
    position: absolute;
    left: calc(var(--u) * -40);
    top: 0;
    width: calc(var(--u) * 240);
    height: 100%;
    overflow: visible;
  }

  .tr-fingers.is-left {
    transform: scaleX(-1);
  }

  .tr-body {
    position: relative;
    height: 100%;
    padding: calc(var(--u) * 6);
    border-radius: calc(var(--u) * 23);
    background: #1f2429;
  }

  .tr-screen {
    position: relative;
    height: 100%;
    overflow: hidden;
    border-radius: calc(var(--u) * 17);
    background: var(--ui-surface);
    color: var(--ui-ink);
  }

  .tr-notch {
    position: absolute;
    left: 50%;
    top: calc(var(--u) * 6);
    width: calc(var(--u) * 40);
    height: calc(var(--u) * 8);
    translate: -50% 0;
    border-radius: 999px;
    background: #1f2429;
  }

  .tr-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: calc(var(--u) * 38);
    margin-top: calc(var(--u) * 19);
    padding: 0 calc(var(--u) * 10) 0 calc(var(--u) * 12);
  }

  .tr-title {
    margin: 0;
    font-size: calc(var(--u) * 16);
    font-weight: 700;
    line-height: 1;
    letter-spacing: -0.01em;
  }

  .tr-new {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: calc(var(--u) * 4);
    border: 0;
    border-radius: 999px;
    font-family: inherit;
    font-weight: 600;
    cursor: pointer;
    transition: scale var(--t-press) var(--ease-press);
    -webkit-tap-highlight-color: transparent;
  }

  .tr-new::after {
    content: "";
    position: absolute;
    left: 50%;
    top: 50%;
    width: max(44px, calc(100% + 16px));
    height: max(44px, calc(100% + 16px));
    translate: -50% -50%;
  }

  .tr-new.is-pressed {
    scale: 0.9;
  }

  .tr-new[aria-disabled="true"] {
    cursor: default;
  }

  .tr-new-top {
    width: calc(var(--u) * 46);
    height: calc(var(--u) * 28);
    font-size: calc(var(--u) * 12);
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
  }

  .tr-fab {
    position: absolute;
    right: calc(var(--u) * 10);
    bottom: calc(var(--u) * 12);
    z-index: 1;
    width: calc(var(--u) * 72);
    height: calc(var(--u) * 36);
    font-size: calc(var(--u) * 13);
    background: var(--ui-accent);
    color: #fff;
    box-shadow: var(--ui-float);
  }

  .tr-fab.is-left {
    right: auto;
    left: calc(var(--u) * 10);
  }

  .tr-fab svg {
    width: calc(var(--u) * 13);
    height: calc(var(--u) * 13);
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }

  .tr-list {
    margin: calc(var(--u) * 4) 0 0;
    padding: 0;
    list-style: none;
  }

  .tr-list li {
    display: flex;
    flex-direction: column;
    justify-content: center;
    height: calc(var(--u) * 38);
    padding: 0 calc(var(--u) * 12);
    border-top: 1px solid var(--ui-line);
    line-height: 1.25;
  }

  .tr-list li.is-fresh {
    animation: tr-fresh 1.6s ease-out both;
  }

  .tr-note {
    font-size: calc(var(--u) * 11.5);
    font-weight: 600;
  }

  .tr-line {
    overflow: hidden;
    font-size: calc(var(--u) * 10);
    color: var(--ui-muted);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  @keyframes tr-fresh {
    from {
      background: var(--ui-accent-strong);
    }
    to {
      background: transparent;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tr-new {
      transition: none;
    }

    .tr-list li.is-fresh {
      animation: none;
      background: var(--ui-accent-soft);
    }
  }
</style>
