<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import CommandMenu from './CommandMenu.svelte';

  let showRest = $state(true);
  let run = $state(0);
  let pairEl: HTMLDivElement | undefined = $state();
  let enters: CommandMenu | undefined = $state();
  let moves: CommandMenu | undefined = $state();
  let trayNote = $state('');
  /** Counts what ends the tray's run: a newer one, a reset, or a visitor's own press in either window. */
  let turn = 0;

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function stop(keep?: 'without' | 'with') {
    turn += 1;
    enters?.stop(keep === 'without');
    moves?.stop(keep === 'with');
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  async function play() {
    stop();
    const mine = turn;
    bringPairIntoView();
    const [without, withText] = await Promise.all([enters?.play(), moves?.play()]);
    if (mine === turn) void say(`Without: ${without} With: ${withText}`);
  }

  function reset() {
    stop();
    run += 1;
    void say('Both menus reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      {#key run}
        <CommandMenu mode="enters" ontake={() => stop('without')} bind:this={enters} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the resting place" bind:on={showRest}>
      {#key run}
        <CommandMenu mode="moves" {showRest} ontake={() => stop('with')} bind:this={moves} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both menus">
    <button type="button" class="pm-chip" onclick={play}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M5 3.5v9l7.5-4.5Z" />
      </svg>
      Play it in both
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
