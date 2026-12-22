<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import HelpPage from './HelpPage.svelte';

  let showPadding = $state(true);
  let run = $state(0);
  let trayNote = $state('');

  async function reset() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = 'Both pages reset.';
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <HelpPage mode="plain" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show scroll padding" bind:on={showPadding}>
      {#key run}
        <HelpPage mode="padded" {showPadding} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both pages">
    <p class="pm-tray-label uf-keys">Try it with Tab and Shift+Tab.</p>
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
    .uf-keys {
      display: none;
    }
  }
</style>
