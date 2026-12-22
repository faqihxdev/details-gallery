<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import PayForm from './PayForm.svelte';
  import { PACE } from './keyboard';

  let showAttributes = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let textForm: PayForm | undefined = $state();
  let matchedForm: PayForm | undefined = $state();
  let trayNote = $state('');

  let timer = 0;
  let running = false;

  function halt() {
    clearTimeout(timer);
    running = false;
    textForm?.release();
    matchedForm?.release();
  }

  function handOver() {
    if (running) halt();
  }

  function clearBoth() {
    halt();
    textForm?.clear();
    matchedForm?.clear();
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  /** Both cards tap at the same pace, so the one with fewer taps is done first. */
  function fillIn() {
    clearBoth();
    bringPairIntoView();
    trayNote = 'Filling in both.';
    running = true;
    const tick = () => {
      if (!textForm || !matchedForm) return;
      const done = [textForm.advance(), matchedForm.advance()];
      if (done.includes(false)) {
        timer = window.setTimeout(tick, PACE.tap);
        return;
      }
      const without = textForm.tally();
      halt();
      trayNote = `Filled in both. Without took ${without.taps} taps, ${without.switches} of them to switch keys. With took ${matchedForm.tally().taps}, and no switching.`;
    };
    timer = window.setTimeout(tick, PACE.start);
  }

  function reset() {
    clearBoth();
    trayNote = 'Both cards reset.';
  }

  onDestroy(() => clearTimeout(timer));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <PayForm mode="text" ontakeover={handOver} bind:this={textForm} />
    </PairCard>
    <PairCard side="with" toggle="Show attributes" bind:on={showAttributes}>
      <PayForm mode="matched" {showAttributes} ontakeover={handOver} bind:this={matchedForm} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={fillIn}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 5h11M2.5 8h11M2.5 11h6" />
      </svg>
      Fill in both for me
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
