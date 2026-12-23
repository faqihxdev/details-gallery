<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Site from './Site.svelte';
  import { LOAD_TIME, STOPS, span } from './pages';

  let delay = $state(LOAD_TIME.initial);
  let saving = $state(false);
  let showLoads = $state(true);
  let run = $state(0);
  let trayNote = $state('');
  let pairEl: HTMLDivElement | undefined = $state();
  let clicks: Site | undefined = $state();
  let intends: Site | undefined = $state();

  let turn = 0;
  let next = 0;

  const formattedDelay = $derived(span(delay));
  const position = $derived((delay - LOAD_TIME.min) / (LOAD_TIME.max - LOAD_TIME.min));

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function stop() {
    turn += 1;
    clicks?.stop();
    intends?.stop();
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
    // The visitor may have opened either stop already, and there are three, so one is always free.
    while (clicks?.shows(STOPS[next]) || intends?.shows(STOPS[next])) next = (next + 1) % STOPS.length;
    const id = STOPS[next];
    next = (next + 1) % STOPS.length;
    bringPairIntoView();
    const [without, withText] = await Promise.all([clicks?.play(id), intends?.play(id)]);
    if (mine === turn) void say(`Without: ${without} With: ${withText}`);
  }

  function reset() {
    stop();
    run += 1;
    next = 0;
    void say('Both sites reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      {#key run}
        <Site mode="click" {delay} {saving} ontake={stop} bind:this={clicks} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show early loads" bind:on={showLoads}>
      {#key run}
        <Site mode="intent" {delay} {saving} {showLoads} ontake={stop} bind:this={intends} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both sites">
    <label class="pm-tray-field" for="poi-delay">
      Load time
      <input
        type="range"
        id="poi-delay"
        min={LOAD_TIME.min}
        max={LOAD_TIME.max}
        step={LOAD_TIME.step}
        bind:value={delay}
        style:--p={position}
        aria-valuetext={formattedDelay}
      />
      <output for="poi-delay" aria-hidden="true">{formattedDelay}</output>
    </label>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={saving} />
      Save data
    </label>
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
