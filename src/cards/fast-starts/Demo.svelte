<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Shop from './Shop.svelte';
  import { EASE_IN_OUT, EASE_OUT } from './curves';

  const SPEED = { min: 25, max: 100, step: 25, initial: 100 };

  let percent = $state(SPEED.initial);
  let showCurves = $state(true);
  let plainOpen = $state(false);
  let quickOpen = $state(false);
  let trayNote = $state('');

  let plain: Shop | undefined = $state();
  let quick: Shop | undefined = $state();

  const speed = $derived(percent / 100);
  const formattedSpeed = $derived(`${speed}×`);
  const position = $derived((percent - SPEED.min) / (SPEED.max - SPEED.min));
  const anyOpen = $derived(plainOpen || quickOpen);

  async function toggleBoth() {
    const next = !anyOpen;
    trayNote = '';
    await tick();
    const [slow, fast] = await Promise.all([plain?.set(next), quick?.set(next)]);
    trayNote = [slow && `Without: ${slow}`, fast && `With: ${fast}`].filter(Boolean).join(' ');
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <Shop bind:this={plain} bind:open={plainOpen} curve={EASE_IN_OUT} {speed} {showCurves} id="fast-plain" />
    </PairCard>
    <PairCard side="with">
      <Shop bind:this={quick} bind:open={quickOpen} curve={EASE_OUT} quick {speed} {showCurves} id="fast-quick" />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Playback">
    <button type="button" class="pm-chip both" onclick={toggleBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={anyOpen ? 'M3 8h9M8.5 4.5 12 8l-3.5 3.5' : 'M13 8H4M7.5 4.5 4 8l3.5 3.5'} />
      </svg>
      {anyOpen ? 'Close both' : 'Open both'}
    </button>
    <label class="pm-tray-field" for="fast-speed">
      Speed
      <input
        type="range"
        id="fast-speed"
        min={SPEED.min}
        max={SPEED.max}
        step={SPEED.step}
        bind:value={percent}
        style:--p={position}
        aria-valuetext={`${formattedSpeed} speed`}
      />
      <output for="fast-speed" aria-hidden="true">{formattedSpeed}</output>
    </label>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={showCurves} />
      Show curves
    </label>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  /* Its words change, and the slider beside it must not move. */
  .both {
    min-width: 8.6em;
    justify-content: center;
  }

  /* Stacked, the two carts are never in view together. */
  @media (max-width: 719px) {
    .both {
      display: none;
    }
  }
</style>
