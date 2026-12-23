<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Notice from './Notice.svelte';

  let run = $state(0);
  let trayNote = $state('');

  async function reset() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = 'Both notices reset.';
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Notice mode="every" />
      {/key}
    </PairCard>
    <PairCard side="with">
      {#key run}
        <Notice mode="roving" />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both notices">
    <p class="pm-tray-label rf-keys-note">Try it with Tab and the arrow keys.</p>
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
    .rf-keys-note {
      display: none;
    }
  }
</style>
