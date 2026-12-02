<script lang="ts">
  import { playTactile } from '../../lib/tactile-audio';
  import { PAD_REACH, TRAY_ICONS } from './icons';

  interface Props {
    mode: 'tight' | 'padded';
    showPads?: boolean;
  }

  interface Pulse {
    id: number;
    x: number;
    y: number;
    hit: boolean;
  }

  let { mode, showPads = false }: Props = $props();

  let pressed = $state<Record<string, boolean>>({});
  let hits = $state(0);
  let misses = $state(0);
  let pulses = $state<Pulse[]>([]);
  let statusText = $state('');
  let statusState = $state<'hit' | 'miss' | null>(null);
  let nextPulseId = 0;

  const isPadded = $derived(mode === 'padded');

  function distanceTo(rect: DOMRect, x: number, y: number): number {
    const dx = Math.max(rect.left - x, 0, x - rect.right);
    const dy = Math.max(rect.top - y, 0, y - rect.bottom);
    return Math.hypot(dx, dy);
  }

  function addPulse(tray: HTMLElement, x: number, y: number, hit: boolean) {
    const origin = tray.getBoundingClientRect();
    pulses.push({ id: nextPulseId++, x: x - origin.left, y: y - origin.top, hit });
  }

  function removePulse(id: number) {
    pulses = pulses.filter((pulse) => pulse.id !== id);
  }

  function inReach(rect: DOMRect, x: number, y: number, reach: number): boolean {
    return (
      x >= rect.left - reach &&
      x <= rect.right + reach &&
      y >= rect.top - reach &&
      y <= rect.bottom + reach
    );
  }

  // Every click on the tray is scored here, so a tap that lands beside a button
  // counts as a miss without the tray itself becoming a control.
  function scoreClicks(tray: HTMLElement) {
    let touch: { x: number; y: number; at: number } | null = null;

    const onPointerDown = (e: PointerEvent) => {
      touch = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY, at: e.timeStamp } : null;
    };

    const onClick = (e: MouseEvent) => {
      const buttons = [...tray.querySelectorAll<HTMLButtonElement>('.icon-btn')];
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
        // the click fires. Scoring the finger's own position keeps both trays
        // true to their geometry on every device.
        x = touch.x;
        y = touch.y;
        const reach = isPadded ? PAD_REACH : 0;
        hit = glyphs.findIndex((glyph) => inReach(glyph, x, y, reach));
      }

      if (hit >= 0) {
        const icon = TRAY_ICONS[hit];
        const off = Math.round(distanceTo(glyphs[hit], x, y));
        const on = !pressed[icon.id];

        pressed[icon.id] = on;
        hits += 1;
        statusState = 'hit';
        statusText = `${icon.label} ${on ? 'on' : 'off'}${off > 0 ? `, ${off} px off the icon` : ''}.`;
        playTactile(buttons[hit], on ? 'latch-on' : 'latch-off');
        addPulse(tray, x, y, true);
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
      statusText = `Missed ${TRAY_ICONS[nearest].label} by ${Math.max(1, Math.round(gap))} px.`;
      playTactile(tray, 'miss');
      addPulse(tray, x, y, false);
    };

    document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
    tray.addEventListener('click', onClick);
    return {
      destroy() {
        document.removeEventListener('pointerdown', onPointerDown, { capture: true });
        tray.removeEventListener('click', onClick);
      },
    };
  }
</script>

<div class="tray-bed">
  <div
    class="tray"
    class:show-pads={isPadded && showPads}
    role="group"
    aria-label="Note actions"
    style:--reach={`${PAD_REACH}px`}
    use:scoreClicks
  >
    {#each TRAY_ICONS as icon (icon.id)}
      <span class="tray-slot">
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
      </span>
    {/each}

    {#each pulses as pulse (pulse.id)}
      <span
        class="tray-pulse"
        class:is-miss={!pulse.hit}
        style:left={`${pulse.x}px`}
        style:top={`${pulse.y}px`}
        onanimationend={() => removePulse(pulse.id)}
      ></span>
    {/each}
  </div>
</div>

<p class="tally">
  <span class="tally-item">Hits <span class="readout">{hits}</span></span>
  <span class="tally-item">Misses <span class="readout">{misses}</span></span>
</p>

<p
  class="status"
  class:is-hit={statusState === 'hit'}
  class:is-miss={statusState === 'miss'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {#if statusText}
    {statusText}
  {:else}
    <span class="status-idle-pointer">Click slightly beside an icon rather than dead centre.</span>
    <span class="status-idle-touch">Tap slightly beside an icon rather than dead centre.</span>
  {/if}
</p>
<p class="vh" aria-live="polite">{statusText}</p>

<style>
  .tray-bed {
    display: grid;
    place-items: center;
    padding: 20px 0 14px;
  }

  .tray {
    position: relative;
    display: grid;
    grid-template-columns: repeat(5, 44px);
    gap: 2px;
    padding: 8px;
    border-radius: 16px;
    background: linear-gradient(180deg, #ffffff 0%, #fbf9f5 58%, #f5f2eb 100%);
    box-shadow:
      inset 0 1px 0 #ffffff,
      inset 0 -1px 0 hsl(var(--fn-shadow-hue) / 0.05),
      0 0 0 1px hsl(var(--fn-shadow-hue) / 0.075),
      0 1.5px 0 0.5px hsl(34deg 14% 70% / 0.85),
      0 3px 2px hsl(var(--fn-shadow-hue) / 0.2),
      0 7px 10px -3px hsl(var(--fn-shadow-hue) / 0.17),
      0 17px 22px -12px hsl(var(--fn-shadow-hue) / 0.22);
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  .tray-slot {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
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
    color: #46484d;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: color 120ms ease;
  }

  .icon-btn svg {
    display: block;
    width: 16px;
    height: 16px;
    fill: rgb(220 59 36 / 0);
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition:
      transform 340ms var(--fn-spring),
      fill 120ms ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .icon-btn:hover {
      color: var(--ink);
    }
  }

  .icon-btn:active svg {
    transform: scale(0.84);
    transition-duration: 60ms;
  }

  .icon-btn[aria-pressed='true'] {
    color: var(--dot);
  }

  .icon-btn[aria-pressed='true'] svg {
    fill: rgb(220 59 36 / 0.3);
    filter: drop-shadow(0 0 3px rgb(220 59 36 / 0.35));
    animation: icon-wake 440ms var(--fn-spring-pop) backwards;
  }

  .icon-btn:focus-visible {
    outline: 2px solid var(--aim);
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
    border: 1.25px dashed transparent;
    border-radius: 10px;
    pointer-events: none;
    transition:
      background-color 140ms ease,
      border-color 140ms ease;
  }

  .show-pads .icon-btn::after {
    border-color: rgb(36 86 214 / 0.72);
    background-color: rgb(36 86 214 / 0.07);
  }

  @media (hover: hover) and (pointer: fine) {
    .show-pads .icon-btn:hover::after {
      background-color: var(--aim-soft);
    }
  }

  .show-pads .icon-btn:active::after {
    border-style: solid;
    background-color: var(--aim-strong);
  }

  .tray-pulse {
    position: absolute;
    width: 18px;
    height: 18px;
    margin: -9px 0 0 -9px;
    border: 1.5px solid var(--aim);
    border-radius: 50%;
    pointer-events: none;
    animation: tray-pulse 460ms cubic-bezier(0.2, 0.7, 0.3, 1) both;
  }

  .tray-pulse.is-miss {
    border-color: var(--error);
  }

  .tray-pulse.is-miss::after {
    content: '';
    position: absolute;
    inset: 5px;
    border-radius: 50%;
    background: var(--error);
  }

  .tally {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    color: var(--muted);
    font-size: 0.84rem;
    font-weight: 500;
  }

  .tally-item {
    display: inline-flex;
    align-items: center;
    gap: 9px;
  }

  .status {
    min-height: 1.55em;
    color: var(--muted);
  }

  .status.is-hit {
    color: var(--ok);
  }

  .status.is-miss {
    color: var(--error);
  }

  @keyframes icon-wake {
    from {
      transform: scale(0.45);
    }
    to {
      transform: scale(1);
    }
  }

  @keyframes tray-pulse {
    from {
      opacity: 0.85;
      transform: scale(0.4);
    }
    to {
      opacity: 0;
      transform: scale(2.2);
    }
  }
</style>
