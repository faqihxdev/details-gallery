<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import RoomList from './RoomList.svelte';

  let run = $state(0);
  let showClick = $state(true);
  let trayNote = $state('');

  async function reset() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = 'Both menus are open again, and you are in no room.';
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <RoomList mode="through" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the click" bind:on={showClick}>
      {#key run}
        <RoomList mode="kept" showState={showClick} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both lists">
    <p class="pm-tray-label">Pressing a room joins it at once, with your mic on.</p>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>
