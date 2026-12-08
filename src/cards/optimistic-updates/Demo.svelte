<script lang="ts">
  import LikeCard from './LikeCard.svelte';

  let delay = $state(1200);
  let fail = $state(false);

  const formattedDelay = $derived(delay === 0 ? 'None' : `${(delay / 1000).toFixed(1)} s`);
</script>

<div class="pm-set">
  <div class="pm-pair">
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        <LikeCard mode="wait" {delay} {fail} />
      </div>
    </figure>

    <figure class="pm-pair-card pm-with">
      <i class="pm-card-line" aria-hidden="true"></i>
      <i class="pm-foil-base" aria-hidden="true"></i>
      <i class="pm-foil-tex" aria-hidden="true"></i>
      <i class="pm-foil-glare" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        With
      </figcaption>
      <div class="pm-window">
        <LikeCard mode="optimistic" {delay} {fail} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Simulated network">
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
  </div>
</div>
