<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import PhotoGrid from './PhotoGrid.svelte';

  let run = $state(0);
  let showStart = $state(true);
  let single: PhotoGrid | undefined = $state();
  let range: PhotoGrid | undefined = $state();
  let trayNote = $state('');
  /** Counts what ends the tray's clicks: a newer press, a reset, or a visitor's own click in either window. */
  let turn = 0;

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function stop() {
    turn += 1;
    single?.stop();
    range?.stop();
  }

  async function playBoth() {
    stop();
    const mine = turn;
    const [without, withRange] = await Promise.all([single?.play(), range?.play()]);
    if (mine === turn) void say(`Without: ${without} With: ${withRange}`);
  }

  function reset() {
    stop();
    run += 1;
    void say('Both albums reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <PhotoGrid mode="single" ontake={stop} bind:this={single} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the start" bind:on={showStart}>
      {#key run}
        <PhotoGrid mode="range" {showStart} ontake={stop} bind:this={range} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both albums">
    <button type="button" class="pm-chip" onclick={playBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 4.5 4 6l2.5-3M2.5 11.5 4 13l2.5-3M9.5 4.5h4M9.5 11.5h4" />
      </svg>
      Tick the screenshots in both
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
