<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import ProfilePost from './ProfilePost.svelte';

  let showArea = $state(true);
  let run = $state(0);
  let resetNote = $state('');
  let noteTimer = 0;

  function reset() {
    run += 1;
    resetNote = 'Both cards reset.';
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (resetNote = ''), 2000);
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <ProfilePost mode="strict" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show hover area" bind:on={showArea}>
      {#key run}
        <ProfilePost mode="forgiving" showState={showArea} />
      {/key}
    </PairCard>
  </div>

  <Tray {play} pointer="mouse">
    <p class="pm-tray-label hp-keys">Try it with Tab and Escape too.</p>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{resetNote}</p>
  </Tray>
</div>

<style>
  @media (hover: none) {
    .hp-keys {
      display: none;
    }
  }
</style>
