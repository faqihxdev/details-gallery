<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Receipts from './Receipts.svelte';

  let pairEl: HTMLDivElement | undefined = $state();
  let animated: Receipts | undefined = $state();
  let calm: Receipts | undefined = $state();
  let trayNote = $state('');
  /** Counts the tray's runs and resets, so only the latest one speaks. */
  let turn = 0;

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  async function play() {
    const mine = ++turn;
    bringPairIntoView();
    const [without, withText] = await Promise.all([animated?.play(), calm?.play()]);
    // A visitor who steps into one card takes it over, and the other plays on.
    const results = [without && `Without: ${without}`, withText && `With: ${withText}`].filter(Boolean);
    if (mine === turn && results.length) void say(results.join(' '));
  }

  function reset() {
    turn += 1;
    animated?.reset();
    calm?.reset();
    void say('Both lists reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <Receipts mode="animated" bind:this={animated} />
    </PairCard>
    <PairCard side="with">
      <Receipts mode="calm" bind:this={calm} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both lists">
    <button type="button" class="pm-chip" onclick={play}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M5 3.5v9l7.5-4.5Z" />
      </svg>
      Sort both at one pace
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
