<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import { REACH } from './mail';
  import OpenMessage from './OpenMessage.svelte';

  let showGap = $state(true);
  let hurried = $state(true);
  let run = $state(0);
  let trayNote = $state('');

  async function reset() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = 'Both cards reset.';
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <OpenMessage layout="mixed" {hurried} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the gap" bind:on={showGap}>
      {#key run}
        <OpenMessage layout="apart" {hurried} {showGap} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" aria-describedby="apart-aim" bind:checked={hurried} />
      Hurried aim
    </label>
    <p class="pm-tray-label" id="apart-aim">
      Each press lands up to {REACH} px off:
      <span class="key"><i aria-hidden="true"></i> aimed,</span>
      <span class="key"><i class="landed" aria-hidden="true"></i> landed</span>
    </p>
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
  .key {
    white-space: nowrap;
  }

  .key i {
    display: inline-block;
    width: 10px;
    height: 10px;
    margin-inline: 4px 3px;
    border: 2px solid var(--mat-ink);
    border-radius: 50%;
  }

  .key .landed {
    background: var(--mat-ink);
  }
</style>
