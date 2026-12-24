<script lang="ts">
  import { onMount, tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import { drawnScreenshot } from './pictures';
  import Request from './Request.svelte';

  let showClipboard = $state(true);
  let run = $state(0);
  let sample = $state.raw<File | null>(null);
  let trayNote = $state('');
  let noteTimer = 0;

  /** Emptied first, so pressing the same button twice is read out twice. */
  function note(text: string) {
    clearTimeout(noteTimer);
    trayNote = '';
    noteTimer = window.setTimeout(() => (trayNote = text), 60);
  }

  async function reset() {
    run += 1;
    await tick();
    note('Both requests reset.');
  }

  onMount(() => {
    // Without it, Attach only has no screenshot to save until one is pasted.
    drawnScreenshot().then((file) => (sample = file), () => {});
    return () => clearTimeout(noteTimer);
  });
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Request mode="ignore" {sample} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show clipboard" bind:on={showClipboard}>
      {#key run}
        <Request mode="attach" {sample} showState={showClipboard} />
      {/key}
    </PairCard>
  </div>

  <Tray {play} label="Both requests">
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>
</div>
