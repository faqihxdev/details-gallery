<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Studio from './Studio.svelte';

  let run = $state(0);
  let showGutter = $state(true);
  let plainOpen = $state(false);
  let steadyOpen = $state(false);
  let plain: Studio | undefined = $state();
  let steady: Studio | undefined = $state();
  let trayNote = $state('');

  const bothOpen = $derived(plainOpen && steadyOpen);

  function toggleBoth() {
    const closing = bothOpen;
    trayNote = '';
    for (const page of [plain, steady]) {
      if (closing) page?.close();
      else page?.visit();
    }
  }

  async function reset() {
    run += 1;
    plainOpen = steadyOpen = false;
    trayNote = '';
    await tick();
    trayNote = 'Both pages reset.';
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Studio mode="hidden" bind:open={plainOpen} bind:this={plain} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the gutter" bind:on={showGutter}>
      {#key run}
        <Studio mode="gutter" {showGutter} bind:open={steadyOpen} bind:this={steady} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both pages">
    <button type="button" class="pm-chip" onclick={toggleBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4 2.75h8A1.25 1.25 0 0 1 13.25 4v8A1.25 1.25 0 0 1 12 13.25H4A1.25 1.25 0 0 1 2.75 12V4A1.25 1.25 0 0 1 4 2.75ZM5.5 8h5" />
      </svg>
      <!-- Both names share one place, so the tray keeps its width too. -->
      <span class="names">
        <span class:is-away={bothOpen}>Open a dialog in both</span>
        <span class:is-away={!bothOpen}>Close both dialogs</span>
      </span>
    </button>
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
  .names {
    display: grid;
    justify-items: start;
  }

  .names > span {
    grid-area: 1 / 1;
  }

  .is-away {
    visibility: hidden;
  }
</style>
