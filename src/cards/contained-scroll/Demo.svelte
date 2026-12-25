<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Article from './Article.svelte';

  let showEdge = $state(true);
  let run = $state(0);
  let trayNote = $state('');

  async function reset() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = 'Both articles reset.';
  }
</script>

<div class="pm-set">
  <Tray {play} label="Both articles">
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
        <Article mode="loose" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the edge" bind:on={showEdge}>
      {#key run}
        <Article mode="contained" showState={showEdge} />
      {/key}
    </PairCard>
  </div>
</div>
