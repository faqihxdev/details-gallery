<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import EmailField from './EmailField.svelte';
  import { play } from './demo';

  let showTiming = $state(true);
  let run = $state(0);
  let trayNote = $state('');
  let noteTimer = 0;

  function reset() {
    run += 1;
    trayNote = 'Both fields cleared.';
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (trayNote = ''), 2000);
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <Tray {play} label="Both fields">
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Clear both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <EmailField mode="eager" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show timing" bind:on={showTiming}>
      {#key run}
        <EmailField mode="patient" showState={showTiming} />
      {/key}
    </PairCard>
  </div>
</div>
