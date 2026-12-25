<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import LoadCard from './LoadCard.svelte';
  import { LOAD_TIME } from './post';

  let delay = $state(LOAD_TIME.initial);

  const formattedDelay = $derived(`${(delay / 1000).toFixed(1)} s`);
  const position = $derived((delay - LOAD_TIME.min) / (LOAD_TIME.max - LOAD_TIME.min));
</script>

<div class="pm-set">
  <Tray {play} label="Simulated loading">
    <label class="pm-tray-field" for="load-time">
      Load time
      <input
        type="range"
        id="load-time"
        min={LOAD_TIME.min}
        max={LOAD_TIME.max}
        step={LOAD_TIME.step}
        bind:value={delay}
        style:--p={position}
        aria-valuetext={formattedDelay}
      />
      <output for="load-time" aria-hidden="true">{formattedDelay}</output>
    </label>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      <LoadCard mode="spinner" {delay} />
    </PairCard>
    <PairCard side="with">
      <LoadCard mode="skeleton" {delay} />
    </PairCard>
  </div>
</div>
