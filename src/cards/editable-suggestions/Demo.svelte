<script lang="ts">
  import { onMount, tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import SearchBox from './SearchBox.svelte';
  import { RUN } from './products';

  let showTyped = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let highlightBox: SearchBox | undefined = $state();
  let fillBox: SearchBox | undefined = $state();
  let trayNote = $state('');

  let timer = 0;
  let running = false;

  function both(act: (box: SearchBox) => void) {
    if (highlightBox) act(highlightBox);
    if (fillBox) act(fillBox);
  }

  /** Empties the status first, so the same note said twice is still read out. */
  async function note(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((box) => box.release());
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function typeForMe() {
    halt();
    both((box) => box.reset());
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && pairEl?.contains(active)) active.blur();
    bringPairIntoView();
    void note('Typing “run” into both, going down to the second suggestion, then adding “ women”.');

    let index = 0;
    running = true;
    const next = () => {
      const step = RUN[index++];
      if (!step) {
        halt();
        both((box) => box.release());
        return;
      }
      timer = window.setTimeout(() => {
        both((box) => box.press(step.key));
        next();
      }, step.wait);
    };
    next();
  }

  function reset() {
    halt();
    both((box) => box.reset());
    void note('Both boxes reset.');
  }

  onMount(() => () => clearTimeout(timer));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <SearchBox mode="highlight" ontakeover={handOver} bind:this={highlightBox} />
    </PairCard>
    <PairCard side="with" toggle="Show what you typed" bind:on={showTyped}>
      <SearchBox mode="fill" showState={showTyped} ontakeover={handOver} bind:this={fillBox} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both boxes">
    <button type="button" class="pm-chip" onclick={typeForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 5h11M2.5 8h11M2.5 11h6" />
      </svg>
      Type it for me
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
