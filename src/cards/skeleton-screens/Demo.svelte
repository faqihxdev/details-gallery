<script lang="ts">
  import LoadCard from './LoadCard.svelte';
  import { LOAD_TIME } from './post';

  let delay = $state(LOAD_TIME.initial);
  let run = $state(0);

  const formattedDelay = $derived(`${(delay / 1000).toFixed(1)} s`);
  const position = $derived((delay - LOAD_TIME.min) / (LOAD_TIME.max - LOAD_TIME.min));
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
        <LoadCard mode="spinner" {delay} {run} />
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
        <LoadCard mode="skeleton" {delay} {run} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Simulated loading">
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

    <button type="button" class="pm-chip" onclick={() => (run += 1)}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reload both
    </button>
  </div>
</div>
