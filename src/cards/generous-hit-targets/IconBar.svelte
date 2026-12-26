<script lang="ts">
  import Picture from '../../components/Picture.svelte';
  import { PICTURES } from '../../components/pictures';
  import { playTactile } from '../../lib/tactile-audio';
  import { PAD_REACH, BAR_ICONS, STAR } from './icons';

  interface Props {
    mode: 'tight' | 'padded';
    showPads?: boolean;
  }

  /** Where a press landed. */
  interface Mark {
    id: number;
    x: number;
    y: number;
    hit: boolean;
    /** On the icon itself, which a dot would hide. */
    direct: boolean;
  }

  /** How many presses stay marked. */
  const MARKS = 3;
  const [picture] = PICTURES;

  let { mode, showPads = false }: Props = $props();

  let pressed = $state<Record<string, boolean>>({});
  let hits = $state(0);
  let misses = $state(0);
  let marks = $state<Mark[]>([]);
  let statusText = $state('');
  let statusState = $state<'hit' | 'miss' | null>(null);
  let nextMarkId = 0;

  const isPadded = $derived(mode === 'padded');

  function distanceTo(rect: DOMRect, x: number, y: number): number {
    const dx = Math.max(rect.left - x, 0, x - rect.right);
    const dy = Math.max(rect.top - y, 0, y - rect.bottom);
    return Math.hypot(dx, dy);
  }

  function addMark(bar: HTMLElement, x: number, y: number, hit: boolean, direct: boolean) {
    const origin = bar.getBoundingClientRect();
    marks = [...marks.slice(1 - MARKS), { id: nextMarkId++, x: x - origin.left, y: y - origin.top, hit, direct }];
  }

  function inReach(rect: DOMRect, x: number, y: number, reach: number): boolean {
    return (
      x >= rect.left - reach &&
      x <= rect.right + reach &&
      y >= rect.top - reach &&
      y <= rect.bottom + reach
    );
  }

  // Every click on the bar is scored here, so a tap that lands beside a button
  // counts as a miss without the bar itself becoming a control.
  function scoreClicks(bar: HTMLElement) {
    let touch: { x: number; y: number; at: number } | null = null;

    const onPointerDown = (e: PointerEvent) => {
      touch = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY, at: e.timeStamp } : null;
    };

    const onClick = (e: MouseEvent) => {
      const buttons = [...bar.querySelectorAll<HTMLButtonElement>('.icon-btn')];
      const glyphs = buttons.map((button) => button.getBoundingClientRect());
      const fromKeyboard = e.detail === 0;
      const target =
        e.target instanceof Element ? e.target.closest<HTMLButtonElement>('.icon-btn') : null;
      let hit = target ? buttons.indexOf(target) : -1;
      let x = e.clientX;
      let y = e.clientY;

      if (fromKeyboard && hit >= 0) {
        x = glyphs[hit].left + glyphs[hit].width / 2;
        y = glyphs[hit].top + glyphs[hit].height / 2;
      } else if (touch && e.timeStamp - touch.at < 1000) {
        // Mobile browsers move a near-miss tap onto the closest control before
        // the click fires. Scoring the finger's own position keeps both bars
        // true to their geometry on every device.
        x = touch.x;
        y = touch.y;
        const reach = isPadded ? PAD_REACH : 0;
        hit = glyphs.findIndex((glyph) => inReach(glyph, x, y, reach));
      }

      if (hit >= 0) {
        const icon = BAR_ICONS[hit];
        const off = Math.round(distanceTo(glyphs[hit], x, y));
        const on = !pressed[icon.id];

        pressed[icon.id] = on;
        hits += 1;
        statusState = 'hit';
        statusText = `${icon.label} ${on ? 'on' : 'off'}${off > 0 ? `, ${off} px off the icon` : ''}.`;
        playTactile(buttons[hit], 'notch', { size: 0.8, level: 2 });
        addMark(bar, x, y, true, off === 0);
        return;
      }

      let nearest = 0;
      let gap = Infinity;
      glyphs.forEach((glyph, index) => {
        const d = distanceTo(glyph, x, y);
        if (d < gap) {
          gap = d;
          nearest = index;
        }
      });

      misses += 1;
      statusState = 'miss';
      statusText = `Missed ${BAR_ICONS[nearest].label} by ${Math.max(1, Math.round(gap))} px.`;
      playTactile(bar, 'dud');
      addMark(bar, x, y, false, false);
    };

    document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
    bar.addEventListener('click', onClick);
    return {
      destroy() {
        document.removeEventListener('pointerdown', onPointerDown, { capture: true });
        bar.removeEventListener('click', onClick);
      },
    };
  }
</script>

<div class="viewer ui-well">
  <div class="photo" role="img" aria-label={`Drawing: ${picture.name}`}>
    <div class="art" class:is-flipped={pressed.flip} class:is-zoomed={pressed.zoom}>
      <Picture {picture} />
      <div class="night" class:is-on={pressed.night}><Picture {picture} tone="night" /></div>
    </div>
    <span class="frame" class:is-on={pressed.frame}></span>
    <svg class="star" class:is-on={pressed.star} viewBox="0 0 16 16">
      <path d={STAR} />
    </svg>
  </div>

  <div
    class="icon-bar"
    class:show-pads={isPadded && showPads}
    role="group"
    aria-label="Picture tools"
    style:--reach={`${PAD_REACH}px`}
    use:scoreClicks
  >
    {#each BAR_ICONS as icon (icon.id)}
      <button
        type="button"
        class="icon-btn"
        class:is-padded={isPadded}
        aria-label={icon.label}
        aria-pressed={pressed[icon.id] ?? false}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          {#each icon.paths as d}
            <path {d} />
          {/each}
        </svg>
      </button>
    {/each}

    {#each marks as mark (mark.id)}
      <span
        class="mark"
        class:is-miss={!mark.hit}
        class:is-direct={mark.direct}
        style:left={`${mark.x}px`}
        style:top={`${mark.y}px`}
      ></span>
    {/each}
  </div>
</div>

<p class="ui-stats">
  <span class="ui-stat">Hits <span class="ui-count">{hits}</span></span>
  <span class="ui-stat">
    Misses <span class="ui-count" class:is-ok={hits > 0 && misses === 0} class:is-error={misses > 0}>{misses}</span>
  </span>
</p>

<p
  class="ui-hint"
  class:is-hit={statusState === 'hit'}
  class:is-miss={statusState === 'miss'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {#if statusText}
    {statusText}
  {:else}
    <span class="ui-hint-pointer">Click slightly beside an icon rather than dead centre.</span>
    <span class="ui-hint-touch">Tap slightly beside an icon rather than dead centre.</span>
  {/if}
</p>
<p class="vh" aria-live="polite">{statusText}</p>

<style>
  .viewer {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
  }

  .photo {
    position: relative;
    flex: 1 1 0;
    min-height: 0;
    border-radius: var(--r-well) var(--r-well) 0 0;
    overflow: hidden;
  }

  .art,
  .night,
  .frame {
    position: absolute;
    inset: 0;
  }

  .art {
    transition: transform var(--t-settle) var(--ease-settle);
  }

  .is-flipped {
    transform: scaleX(-1);
  }

  .is-zoomed {
    transform: scale(1.4);
  }

  .is-flipped.is-zoomed {
    transform: scale(-1.4, 1.4);
  }

  .night,
  .frame,
  .star {
    opacity: 0;
    transition: opacity var(--t-settle) ease;
  }

  .night.is-on,
  .frame.is-on,
  .star.is-on {
    opacity: 1;
  }

  .frame {
    border: 10px solid var(--ui-accent-ink);
    box-shadow: inset 0 0 0 8px #ffffff;
  }

  .star {
    position: absolute;
    top: 26px;
    right: 26px;
    width: 28px;
    height: 28px;
    fill: #ffffff;
    stroke: var(--ui-accent-ink);
    stroke-width: 1.25;
    stroke-linejoin: round;
  }

  .icon-bar {
    position: relative;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    place-items: center;
    height: 64px;
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  .icon-btn {
    position: relative;
    display: block;
    width: 16px;
    height: 16px;
    padding: 0;
    border: 0;
    border-radius: 3px;
    background: none;
    color: var(--ui-muted);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: color var(--t-quick) ease;
  }

  .icon-btn svg {
    display: block;
    width: 16px;
    height: 16px;
    fill: transparent;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition:
      transform var(--t-spring) var(--ease-spring),
      fill var(--t-quick) ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .icon-btn:hover {
      color: var(--ui-ink);
    }
  }

  .icon-btn:active svg {
    transform: scale(0.84);
    transition-duration: var(--t-press);
  }

  .icon-btn[aria-pressed='true'] {
    color: var(--ui-accent);
  }

  .icon-btn[aria-pressed='true'] svg {
    fill: var(--ui-accent-strong);
    animation: icon-wake var(--t-spring) var(--ease-pop) backwards;
  }

  .icon-btn:focus-visible {
    outline-offset: 4px;
  }

  /* The target stays square; rounding it would cut its corners out of
     hit-testing, so the rounded outline is a separate layer that takes no
     pointer events. */
  .icon-btn.is-padded::before,
  .icon-btn.is-padded::after {
    content: '';
    position: absolute;
    inset: calc(var(--reach) * -1);
  }

  .icon-btn.is-padded::after {
    border: 1.5px dashed transparent;
    border-radius: var(--r-control);
    pointer-events: none;
    transition:
      background-color var(--t-quick) ease,
      border-color var(--t-quick) ease;
  }

  .show-pads .icon-btn::after {
    border-color: color-mix(in srgb, var(--ui-accent) 80%, transparent);
    background-color: var(--ui-accent-soft);
  }

  @media (hover: hover) and (pointer: fine) {
    .show-pads .icon-btn:hover::after {
      background-color: var(--ui-accent-strong);
    }
  }

  .show-pads .icon-btn:active::after {
    border-style: solid;
    background-color: var(--ui-accent-strong);
  }

  .mark {
    position: absolute;
    width: 8px;
    height: 8px;
    margin: -4px 0 0 -4px;
    border-radius: 50%;
    background: var(--ui-ok);
    color: var(--ui-ok);
    pointer-events: none;
  }

  .mark.is-miss {
    background: var(--ui-error);
    color: var(--ui-error);
  }

  .mark.is-direct {
    background: none;
  }

  .mark::after {
    content: '';
    position: absolute;
    inset: -5px;
    border: 1.5px solid currentColor;
    border-radius: 50%;
    opacity: 0;
    animation: ripple var(--t-spring) var(--ease-settle);
  }

  @keyframes icon-wake {
    from {
      transform: scale(0.45);
    }
    to {
      transform: scale(1);
    }
  }

  @keyframes ripple {
    from {
      opacity: 0.85;
      transform: scale(0.4);
    }
    to {
      opacity: 0;
      transform: scale(2.2);
    }
  }

  @media (forced-colors: active) {
    .icon-btn[aria-pressed='true'] {
      forced-color-adjust: none;
      color: Highlight;
    }

    .mark:not(.is-direct) {
      forced-color-adjust: none;
      background: CanvasText;
    }

    .mark.is-miss {
      background: Canvas;
      box-shadow: inset 0 0 0 2px CanvasText;
    }
  }
</style>
