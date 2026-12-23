<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Guide from './Guide.svelte';
  import { ASKED } from './questions';

  let run = $state(0);
  let showHold = $state(true);
  let native: Guide | undefined = $state();
  let steady: Guide | undefined = $state();
  let trayNote = $state('');
  let timer = 0;

  function fresh() {
    clearTimeout(timer);
    run += 1;
    trayNote = '';
  }

  /** Both pages go back to the end of the first answer, and rest there long enough to be seen. */
  function openInBoth() {
    fresh();
    timer = window.setTimeout(() => {
      native?.press(ASKED);
      steady?.press(ASKED);
    }, 700);
  }

  async function reset() {
    fresh();
    await tick();
    trayNote = 'Both pages reset.';
  }

  /** Someone using either page before the tray's turn keeps what they did. */
  const stand = () => clearTimeout(timer);

  onDestroy(stand);
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Guide mode="native" onuse={stand} bind:this={native} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the hold" bind:on={showHold}>
      {#key run}
        <Guide mode="steady" {showHold} onuse={stand} bind:this={steady} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both pages">
    <button type="button" class="pm-chip" onclick={openInBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6.25 8 10.25l4-4" /></svg>
      Open quiet hours in both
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
