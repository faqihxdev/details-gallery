<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import Checkout from './Checkout.svelte';
  import { play } from './demo';

  let showRequest = $state(true);
  let run = $state(0);
  let resetNote = $state('');
  let noteTimer: ReturnType<typeof setTimeout> | undefined;

  function reset() {
    run += 1;
    resetNote = 'Both cards reset.';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => (resetNote = ''), 2000);
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Checkout mode="unguarded" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show request" bind:on={showRequest}>
      {#key run}
        <Checkout mode="guarded" showState={showRequest} />
      {/key}
    </PairCard>
  </div>

  <Tray {play} label="Both checkouts">
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{resetNote}</p>
  </Tray>
</div>
