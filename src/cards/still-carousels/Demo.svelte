<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Carousel from './Carousel.svelte';

  let showStrip = $state(true);
  let showTimer = $state(true);
  let paused = $state(false);
  let run = $state(0);
  let resetNote = $state('');
  let noteTimer: ReturnType<typeof setTimeout> | undefined;

  function reset() {
    run += 1;
    resetNote = 'Both cards reset.';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => (resetNote = ''), 2000);
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Carousel mode="timed" {showTimer} {paused} idPrefix="carousel-timed" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show slides" bind:on={showStrip}>
      {#key run}
        <Carousel mode="still" {showStrip} idPrefix="carousel-still" />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={showTimer} />
      Show timer
    </label>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={paused} />
      Pause timer
    </label>
    <p class="vh" role="status">{resetNote}</p>
  </div>
</div>
