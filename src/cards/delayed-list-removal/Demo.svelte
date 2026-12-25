<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import TaskList from './TaskList.svelte';

  let run = $state(0);
  let showState = $state(true);
  let trayNote = $state('');

  /** Clears first, so the same result said twice is announced twice. */
  async function reset() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = 'Both lists reset.';
  }
</script>

<div class="pm-set">
  <Tray {play} label="Both lists">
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
        <TaskList mode="at-once" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show state" bind:on={showState}>
      {#key run}
        <TaskList mode="held" {showState} />
      {/key}
    </PairCard>
  </div>
</div>
