<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Bookings from './Bookings.svelte';

  let run = $state(0);
  let every: Bookings | undefined = $state();
  let plain: Bookings | undefined = $state();
  let trayNote = $state('');
  /** Counts what ends the tray's drag: a newer one, a reset, or a visitor's own press in either window. */
  let turn = 0;

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function stop() {
    turn += 1;
    every?.stop();
    plain?.stop();
  }

  /** A page has one selection, so the cards take turns, and the one that keeps it goes last. */
  async function dragBoth() {
    stop();
    const mine = turn;
    const without = await every?.play();
    if (mine !== turn) return;
    const withText = await plain?.play();
    if (mine === turn) void say(`Without: ${without} With: ${withText}`);
  }

  function reset() {
    stop();
    run += 1;
    window.getSelection()?.removeAllRanges();
    void say('Both lists reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Bookings mode="every" ontake={stop} bind:this={every} />
      {/key}
    </PairCard>
    <PairCard side="with">
      {#key run}
        <Bookings mode="plain" ontake={stop} bind:this={plain} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both lists">
    <button type="button" class="pm-chip" onclick={dragBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 8h11M10 4.5 13.5 8 10 11.5M2.5 4.5v7" />
      </svg>
      Drag across both codes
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
