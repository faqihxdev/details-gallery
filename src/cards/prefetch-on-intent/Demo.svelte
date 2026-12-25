<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import { LOAD_TIME, span } from './pages';
  import Site from './Site.svelte';

  let delay = $state(LOAD_TIME.initial);
  let saving = $state(false);
  let showLoads = $state(true);
  let run = $state(0);
  let trayNote = $state('');

  const formattedDelay = $derived(span(delay));
  const position = $derived((delay - LOAD_TIME.min) / (LOAD_TIME.max - LOAD_TIME.min));

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function reset() {
    run += 1;
    void say('Both sites reset.');
  }
</script>

<div class="pm-set">
  <Tray {play} pointer="mouse" label="Both sites">
    <label class="pm-tray-field" for="poi-delay">
      Load time
      <input
        type="range"
        id="poi-delay"
        min={LOAD_TIME.min}
        max={LOAD_TIME.max}
        step={LOAD_TIME.step}
        bind:value={delay}
        style:--p={position}
        aria-valuetext={formattedDelay}
      />
      <output for="poi-delay" aria-hidden="true">{formattedDelay}</output>
    </label>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={saving} />
      Save data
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
        <Site mode="click" {delay} {saving} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show early loads" bind:on={showLoads}>
      {#key run}
        <Site mode="intent" {delay} {saving} {showLoads} />
      {/key}
    </PairCard>
  </div>
</div>
