<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Orders from './Orders.svelte';
  import { LOAD_TIME } from './orders';

  let delay = $state(LOAD_TIME.initial);
  let fails = $state(false);
  let run = $state(0);
  let trayNote = $state('');

  const formattedDelay = $derived(`${(delay / 1000).toFixed(1)} s`);
  const position = $derived((delay - LOAD_TIME.min) / (LOAD_TIME.max - LOAD_TIME.min));

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function reset() {
    run += 1;
    void say('Both lists reset and loading for the first time.');
  }
</script>

<div class="pm-set">
  <Tray {play} label="Both lists">
    <label class="pm-tray-field" for="icv-delay">
      Load time
      <input
        type="range"
        id="icv-delay"
        min={LOAD_TIME.min}
        max={LOAD_TIME.max}
        step={LOAD_TIME.step}
        bind:value={delay}
        style:--p={position}
        aria-valuetext={formattedDelay}
      />
      <output for="icv-delay" aria-hidden="true">{formattedDelay}</output>
    </label>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={fails} />
      Make reloads fail
    </label>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Orders mode="clear" {delay} {fails} />
      {/key}
    </PairCard>
    <PairCard side="with">
      {#key run}
        <Orders mode="keep" {delay} {fails} />
      {/key}
    </PairCard>
  </div>
</div>
