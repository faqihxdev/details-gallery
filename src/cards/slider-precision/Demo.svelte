<script lang="ts">
  import { onMount } from 'svelte';
  import PriceFilter from './PriceFilter.svelte';
  import { GOAL, PRODUCTS, UNDER_GOAL, dollars } from './shop';

  let showProducts = $state(true);
  let linear: PriceFilter | undefined = $state();
  let spaced: PriceFilter | undefined = $state();
  let trayNote = $state('');
  let noteTimer = 0;

  /** Empties the live region first, so the same words said twice are read out twice. */
  function reset() {
    linear?.reset();
    spaced?.reset();
    trayNote = '';
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (trayNote = 'Both filters reset to every price.'), 60);
  }

  onMount(() => () => clearTimeout(noteTimer));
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
        <PriceFilter mode="linear" bind:this={linear} />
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
        <label class="pm-switch">
          <input type="checkbox" role="switch" bind:checked={showProducts} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show the prices
        </label>
      </figcaption>
      <div class="pm-window">
        <PriceFilter mode="spaced" {showProducts} bind:this={spaced} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both filters">
    <p class="pm-tray-label">
      Both shops sell the same {PRODUCTS.length} pairs, {UNDER_GOAL} of them under {dollars(GOAL)}.
    </p>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>
