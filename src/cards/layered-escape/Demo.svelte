<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import EventDialog from './EventDialog.svelte';

  let showLayer = $state(true);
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
        <EventDialog mode="all" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the top layer" bind:on={showLayer}>
      {#key run}
        <EventDialog mode="top" showState={showLayer} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <p class="pm-tray-label le-keys">Try it with Enter, the arrow keys and Escape.</p>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{resetNote}</p>
  </div>
</div>

<style>
  @media (hover: none) {
    .le-keys {
      display: none;
    }
  }
</style>
