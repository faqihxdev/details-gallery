<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import LikeCard from './LikeCard.svelte';

  let delay = $state(1200);
  let fail = $state(false);

  const formattedDelay = $derived(delay === 0 ? 'None' : `${(delay / 1000).toFixed(1)} s`);
</script>

<div class="pm-set">
  <Tray {play} label="Simulated network">
    <label class="pm-tray-field" for="net-delay">
      Network delay
      <input
        type="range"
        id="net-delay"
        min="0"
        max="3000"
        step="100"
        bind:value={delay}
        style:--p={delay / 3000}
        aria-valuetext={formattedDelay}
      />
      <output for="net-delay" aria-hidden="true">{formattedDelay}</output>
    </label>

    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" id="net-fail" bind:checked={fail} />
      Make requests fail
    </label>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      <LikeCard mode="wait" {delay} {fail} />
    </PairCard>
    <PairCard side="with">
      <LikeCard mode="optimistic" {delay} {fail} />
    </PairCard>
  </div>
</div>
