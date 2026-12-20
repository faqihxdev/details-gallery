<script lang="ts">
  import { onMount } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { Tween } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import {
    PAD,
    PHONE,
    PHONE_LEFT,
    PIVOT,
    REACH,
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

  const thumb = new Tween<ThumbPose>(REST, { easing: cubicOut });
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

  const art = $derived(thumbArt(thumb.current));

  function thumbArt({ angle, out }: ThumbPose) {
    const reach = (angle * Math.PI) / 180;
    const x = PIVOT.x + (PAD + out) * Math.cos(reach);
    const y = PIVOT.y + (PAD + out) * Math.sin(reach);

    // Flex about the pad so the nail can turn without moving the point of contact.
    const extension = out / (REACH.stretch - PAD);
    const turn = angle - 19 + 18 * extension;
    const tilt = (turn * Math.PI) / 180;
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);

    // The thumb is drawn along +x. Hold the wrist still in the stage as the thumb rotates.
    const wrist = (u: number, v: number) => `${(u - x) * c + (v - y) * s} ${(v - y) * c - (u - x) * s}`;
    return {
      transform: `translate(${x} ${y}) rotate(${turn})`,
      outline: `M${wrist(203, 340)}
        C${wrist(220, 301)} -62 -21 -34 -19 C-21 -18 -17 -21 -7 -21
        C10 -22 21 -14 21 -1 C21 12 14 17 4 18
        C-10 19 -19 19 -26 22 Q-32 25 -40 23
        C-52 20 -62 23 -75 28 Q-84 32 -95 29
        C-110 25 ${wrist(298, 259)} ${wrist(298, 282)}
        C${wrist(298, 301)} ${wrist(289, 315)} ${wrist(292, 340)}Z`,
      shade: `M20 -6 C10 -23 -6 -14 -22 -14
        C-71 -13 ${wrist(243, 293)} ${wrist(267, 345)} L${wrist(114, 365)} L26 -145Z`,
    };
  }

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

  function moveThumb(to: ThumbPose, ms: number) {
    return thumb.set(to, { duration: stillMotion() ? 0 : ms });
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
      void thumb.set(REST, { duration: 0 });
      for (const anim of live) anim.cancel();
    };
  });
</script>

<div class="tr-stage" bind:this={stageEl}>
  <div class="tr-rig" bind:this={rigEl}>
    <svg class="tr-art" class:is-left={left} viewBox="0 0 320 320" aria-hidden="true">
      <path class="tr-skin tr-shade" d="M121 268C141 205 184 149 224 171C244 182 251 193 261 212C277 242 293 258 291 333H151C129 324 119 305 121 268Z" />
      <path class="tr-crease" d="M226 196Q248 198 255 217M233 204Q243 206 248 212" />
    </svg>
    <div
      class="tr-phone"
      bind:this={phoneEl}
      style:left="calc(var(--u) * {phoneLeft})"
      style:transform-origin="calc(var(--u) * {origin.x}) calc(var(--u) * {origin.y})"
    >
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
      <svg class="tr-fingers" class:is-left={left} viewBox="-40 0 240 306" aria-hidden="true">
        <g class="tr-skin">
          <path class="tr-shade" d="M0 127Q-33 154 -26 195L-18 230C-18 245 -14 262 0 271Z" />
          <path d="M0 148C-11 148 -22 147 -26 138C-29 131 -28 123 -23 117L-14 106C-6 97 3 99 5 108C8 118 5 128 0 131Z" />
          <path d="M0 189C-18 190 -34 184 -37 172C-39 164 -37 157 -32 152Q-19 140 -7 139C4 138 10 144 10 156C10 165 7 174 0 175Z" />
          <path d="M0 227C-17 226 -27 222 -31 214C-35 206 -34 195 -29 191Q-20 183 -9 182C2 181 7 186 7 198C7 207 4 214 0 215Z" />
          <path d="M0 261C-9 258 -17 252 -20 244C-23 237 -25 226 -17 222C-9 218 1 224 3 230C6 238 4 248 0 251Z" />
        </g>
        <path
          class="tr-shade"
          d="M0 130V139Q-9 137 -20 143Q-25 141 -26 135Q-19 139 -14 136Q-6 135 0 130Z
             M0 174V183Q-11 179 -22 185Q-31 182 -35 175Q-23 181 -18 176Q-9 178 0 174Z
             M0 214V223Q-10 217 -18 221Q-25 220 -29 215Q-22 218 -15 215Q-7 218 0 214Z
             M0 250V260Q-11 255 -16 249Q-9 253 0 250Z"
        />
        <path
          class="tr-crease"
          d="M-20 118Q-15 121 -15 129M-22 122L-20 125
             M-22 152Q-19 158 -20 166M-25 156L-25 161
             M-19 192Q-17 199 -19 206M-22 197L-22 201
             M-13 228Q-12 233 -14 238"
        />
        <path
          class="tr-nail"
          d="M-2 104C2 103 5 113 3 120Q1 124 -6 124C-11 123 -13 117 -12 113Q-10 107 -2 104Z
             M4 146C8 147 9 162 5 165Q0 169 -9 167C-14 165 -15 155 -11 151Q-6 146 4 146Z
             M2 189C6 190 5 204 2 206Q-3 209 -9 206C-14 204 -13 194 -10 191Q-6 188 2 189Z
             M0 229Q4 230 2 242C-1 245 -7 243 -8 239Q-10 228 0 229Z"
        />
        <path class="tr-light" d="M-3 105Q2 112 1 122L3 120Q5 112 0 105ZM2 146Q6 154 3 166L5 165Q9 154 4 146ZM0 189Q3 197 0 207L2 206Q6 197 2 189Z" />
      </svg>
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
      <g class="tr-thumb" transform={art.transform}>
        <defs>
          <clipPath id={palmId}>
            <path d={art.outline} />
          </clipPath>
        </defs>
        <g clip-path="url(#{palmId})">
          <rect x="-320" y="-320" width="640" height="640" fill="var(--skin)" />
          <path class="tr-shade" d={art.shade} />
          <path class="tr-light" d="M-79 21Q-61 15 -45 17Q-38 17 -31 19Q-27 16 -16 15C-32 14 -35 11 -43 13Q-56 13 -79 21" />
          <path class="tr-crease" d="M-31 -4Q-28 4 -32 12M-35 1Q-34 6 -36 9M-62 -8Q-74 -9 -80 -16M-72 -6L-76 -7" />
          <path class="tr-nail" d="M11 -7C5 -10 -8 -11 -14 -7C-19 -3 -18 9 -13 12C-7 15 8 14 13 11C16 8 16 -4 11 -7Z" />
          <path class="tr-light" d="M9 -7Q15 1 10 12L13 11Q17 4 13 -5Z" />
        </g>
        <path class="tr-skin" d={art.outline} fill-opacity="0" />
      </g>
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
    --skin: #efbf9f;
    --skin-line: #935f49;
    --skin-shade: #da9e7e;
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
    stroke-width: 1.25;
    stroke-linejoin: round;
  }

  .tr-shade {
    fill: var(--skin-shade);
  }

  .tr-light {
    fill: #ffdfc5;
  }

  .tr-nail {
    fill: #f9d5c4;
    stroke: #bb8066;
    stroke-width: 1;
  }

  .tr-crease {
    fill: none;
    stroke: #b57b60;
    stroke-width: 1.2;
    stroke-linecap: round;
  }

  /* The hand sits above the phone's floating button, so the thumb lands on it, not under it. */
  .tr-hand {
    z-index: 2;
    filter: drop-shadow(0 3px 3px rgb(43 25 18 / 16%));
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
    pointer-events: none;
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
    .tr-thumb,
    .tr-thumb path {
      transition-property: none;
    }

    .tr-new {
      transition: none;
    }

    .tr-list li.is-fresh {
      animation: none;
      background: var(--ui-accent-soft);
    }
  }
</style>
