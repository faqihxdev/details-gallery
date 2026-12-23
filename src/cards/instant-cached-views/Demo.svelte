<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Orders from './Orders.svelte';
  import { LOAD_TIME, READ_MS } from './orders';

  let delay = $state(LOAD_TIME.initial);
  let fails = $state(false);
  let run = $state(0);
  let playing = $state(false);
  let trayNote = $state('');
  let pairEl: HTMLDivElement | undefined = $state();
  let clears: Orders | undefined = $state();
  let keeps: Orders | undefined = $state();

  let next = 0;
  let timer = 0;

  const formattedDelay = $derived(`${(delay / 1000).toFixed(1)} s`);
  const position = $derived((delay - LOAD_TIME.min) / (LOAD_TIME.max - LOAD_TIME.min));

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
    if (playing || !clears || !keeps) return;
    const [without, kept, mine] = [clears, keeps, run];
    playing = true;
    bringPairIntoView();
    await Promise.all([without.settled(), kept.settled()]);
    if (mine !== run) return;

    without.openRow(next);
    kept.openRow(next);
    next += 1;
    await new Promise((done) => (timer = window.setTimeout(done, READ_MS)));
    if (mine !== run) return;

    const results = await Promise.all([without.goBack(), kept.goBack()]);
    if (mine !== run) return;
    playing = false;
    void say(`Without: ${results[0]} With: ${results[1]}`);
  }

  function reset() {
    clearTimeout(timer);
    run += 1;
    next = 0;
    playing = false;
    void say('Both lists reset and loading for the first time.');
  }

  onDestroy(() => clearTimeout(timer));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      {#key run}
        <Orders mode="clear" {delay} {fails} bind:this={clears} />
      {/key}
    </PairCard>
    <PairCard side="with">
      {#key run}
        <Orders mode="keep" {delay} {fails} bind:this={keeps} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both lists">
    <label class="pm-tray-field" for="icv-delay">
      Load time
      <input
        type="range"
        id="icv-delay"
        min={LOAD_TIME.min}
        max={LOAD_TIME.max}
        step={LOAD_TIME.step}
        bind:value={delay}
        style:--p={position}
        aria-valuetext={formattedDelay}
      />
      <output for="icv-delay" aria-hidden="true">{formattedDelay}</output>
    </label>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={fails} />
      Make requests fail
    </label>
    <button type="button" class="pm-chip" aria-disabled={playing} onclick={play}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M6 4 2.5 7.5 6 11M2.5 7.5H10a3.25 3.25 0 0 1 0 6.5H8.5" />
      </svg>
      Open and go back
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
