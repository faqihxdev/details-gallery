<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Signup from './Signup.svelte';

  let showMissing = $state(true);
  let run = $state(0);
  let trayNote = $state('');
  let noteTimer: ReturnType<typeof setTimeout> | undefined;

  function reset() {
    run += 1;
    trayNote = 'Both forms reset.';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => (trayNote = ''), 2000);
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Signup mode="disabled" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show what’s missing" bind:on={showMissing}>
      {#key run}
        <Signup mode="enabled" showState={showMissing} />
      {/key}
    </PairCard>
  </div>

  <Tray {play} label="Both forms">
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>
</div>
