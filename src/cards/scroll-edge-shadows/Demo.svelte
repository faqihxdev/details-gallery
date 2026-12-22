<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import ShopRow from './ShopRow.svelte';

  let showCount = $state(true);
  let run = $state(0);
  let trayNote = $state('');

  async function reset() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = 'Both rows reset.';
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <ShopRow mode="plain" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show count" bind:on={showCount}>
      {#key run}
        <ShopRow mode="shaded" {showCount} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both rows">
    <p class="pm-tray-label se-keys">Try it with a wheel, a drag or the arrow keys.</p>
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
    .se-keys {
      display: none;
    }
  }
</style>
