<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import MarketPhone from './MarketPhone.svelte';
  import { TEXT } from './zoom';

  let text = $state<number>(TEXT.start);
  let showSize = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let small: MarketPhone | undefined = $state();
  let legible: MarketPhone | undefined = $state();
  let trayNote = $state('');
  let running = false;

  /** Emptied first, so the same words said twice are read out twice. */
  async function say(line: string) {
    trayNote = '';
    await tick();
    trayNote = line;
  }

  function handOver() {
    if (!running) return;
    running = false;
    small?.release();
    legible?.release();
    void say('Stopped, so you can carry on.');
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  async function searchForMe() {
    bringPairIntoView();
    running = true;
    void say('Searching for a market in both.');
    const [without, withIt] = await Promise.all([small?.play(), legible?.play()]);
    if (!without || !withIt) return;
    running = false;
    void say(`Without: ${without} With: ${withIt}`);
  }

  function clearBoth() {
    running = false;
    small?.clear();
    legible?.clear();
  }

  function reset() {
    text = TEXT.start;
    clearBoth();
    void say('Both phones reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <MarketPhone legible={false} {text} ontakeover={handOver} bind:this={small} />
    </PairCard>
    <PairCard side="with" toggle="Show text size" bind:on={showSize}>
      <MarketPhone legible {text} {showSize} ontakeover={handOver} bind:this={legible} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both phones">
    <label class="pm-tray-field" for="fz-text">
      Text size in the design
      <input
        type="range"
        id="fz-text"
        min={TEXT.min}
        max={TEXT.max}
        step="1"
        bind:value={text}
        style={`--p:${(text - TEXT.min) / (TEXT.max - TEXT.min)};`}
        aria-valuetext={`${text} px`}
        oninput={clearBoth}
      />
      <output for="fz-text" aria-hidden="true">{text} px</output>
    </label>
    <div class="pm-tray-list">
      <button type="button" class="pm-chip" onclick={searchForMe}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM10.3 10.3l3.2 3.2" />
        </svg>
        Search for me
      </button>
      <button type="button" class="pm-chip" onclick={reset}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
        </svg>
        Reset both
      </button>
    </div>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  .pm-pair {
    scroll-margin-top: var(--s-3);
  }
</style>
