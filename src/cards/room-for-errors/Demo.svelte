<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import PasswordForm from './PasswordForm.svelte';
  import { play } from './demo';

  let showRoom = $state(true);
  let run = $state(0);
  let trayNote = $state('');
  let noteTimer = 0;

  function reset() {
    run += 1;
    trayNote = 'Both forms cleared.';
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (trayNote = ''), 2000);
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <Tray {play} label="Both forms">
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
        <PasswordForm mode="push" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the room" bind:on={showRoom}>
      {#key run}
        <PasswordForm mode="reserve" showState={showRoom} />
      {/key}
    </PairCard>
  </div>
</div>
