<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import BasketLine from './BasketLine.svelte';
  import { PRESSES } from './basket';

  let run = $state(0);
  let showArea = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let loud: BasketLine | undefined = $state();
  let quiet: BasketLine | undefined = $state();
  let trayNote = $state('');
  /** Counts what ends the tray's run: a newer one, a reset, or a visitor's own press in either window. */
  let turn = 0;

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function stop() {
    turn += 1;
    loud?.stop();
    quiet?.stop();
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  async function pressBoth() {
    stop();
    const mine = turn;
    window.getSelection()?.removeAllRanges();
    bringPairIntoView();
    const [without, withText] = await Promise.all([loud?.play(), quiet?.play()]);
    if (mine === turn) void say(`Without: ${without} With: ${withText}`);
  }

  function reset() {
    stop();
    run += 1;
    window.getSelection()?.removeAllRanges();
    void say('Both baskets reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      {#key run}
        <BasketLine mode="button" ontake={stop} bind:this={loud} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the area" bind:on={showArea}>
      {#key run}
        <BasketLine mode="group" showState={showArea} ontake={stop} bind:this={quiet} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both baskets">
    <button type="button" class="pm-chip" onclick={pressBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 3v10M3 8h10" />
      </svg>
      Press + {PRESSES} times in both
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
  .pm-pair {
    scroll-margin-top: var(--s-3);
  }
</style>
