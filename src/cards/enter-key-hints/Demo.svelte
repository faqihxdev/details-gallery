<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import OrderPhone from './OrderPhone.svelte';
  import { PACE, RUN, type Look } from './order';

  let showAttributes = $state(true);
  let look = $state<Look>('words');
  let pairEl: HTMLDivElement | undefined = $state();
  let unset: OrderPhone | undefined = $state();
  let hinted: OrderPhone | undefined = $state();
  let trayNote = $state('');

  let timer = 0;
  let running = false;

  function both(run: (phone: OrderPhone) => void) {
    if (unset) run(unset);
    if (hinted) run(hinted);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((phone) => phone.release());
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function pressForMe() {
    halt();
    both((phone) => {
      phone.clear();
      phone.hold();
    });
    bringPairIntoView();
    trayNote = 'Pressing Enter in every field of both cards.';
    running = true;
    let index = 0;
    const next = () => {
      timer = window.setTimeout(() => {
        both((phone) => phone.step(RUN[index]));
        index += 1;
        if (index < RUN.length) return next();
        halt();
        both((phone) => phone.release());
        trayNote =
          look === 'words'
            ? 'Pressed Enter 4 times in both. In Without the key said return each time. In With it said search, next, done and send.'
            : 'Pressed Enter 4 times in both. In Without the key showed a bent arrow each time. In With it showed a sign for search, next, done and send.';
      }, PACE);
    };
    next();
  }

  function draw(to: Look) {
    look = to;
    trayNote =
      to === 'words'
        ? 'The Enter key is a word: return in Without, and what it does in With.'
        : 'The Enter key is a symbol: a bent arrow in Without, and a sign for what it does in With.';
  }

  function reset() {
    halt();
    both((phone) => phone.clear());
    trayNote = 'Both cards reset.';
  }

  onDestroy(() => clearTimeout(timer));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <OrderPhone mode="unset" {look} ontakeover={handOver} bind:this={unset} />
    </PairCard>
    <PairCard side="with" toggle="Show attributes" bind:on={showAttributes}>
      <OrderPhone mode="hinted" {look} {showAttributes} ontakeover={handOver} bind:this={hinted} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={pressForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 3.5v5H3.5M6.7 5.3 3.5 8.5l3.2 3.2" />
      </svg>
      Press Enter for me
    </button>
    <div class="pm-seg" role="group" aria-label="Enter key drawn as" data-on={look === 'words' ? '1' : '2'}>
      <button type="button" aria-pressed={look === 'words'} onclick={() => draw('words')}>Words</button>
      <button type="button" aria-pressed={look === 'symbols'} onclick={() => draw('symbols')}>Symbols</button>
      <span class="pm-seg-thumb" aria-hidden="true"></span>
    </div>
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
