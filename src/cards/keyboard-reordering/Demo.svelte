<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import TaskList from './TaskList.svelte';

  let showHeard = $state(true);
  let run = $state(0);
  let trayNote = $state('');

  async function reset() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = 'Both lists reset.';
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <TaskList mode="drag" idPrefix="kr-drag" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show what is heard" bind:on={showHeard}>
      {#key run}
        <TaskList mode="every" idPrefix="kr-every" {showHeard} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both lists">
    <p class="pm-tray-label kr-keys">Try it with Tab, Space and the arrow keys.</p>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  @media (hover: none) {
    .kr-keys {
      display: none;
    }
  }
</style>
