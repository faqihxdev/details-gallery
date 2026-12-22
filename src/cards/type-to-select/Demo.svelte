<script lang="ts">
  import { onMount, tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import CountrySelect from './CountrySelect.svelte';
  import { PACE, RUNS, type RunId } from './countries';

  let showTyped = $state(true);
  let run = $state(0);
  let pairEl: HTMLDivElement | undefined = $state();
  let plainSelect: CountrySelect | undefined = $state();
  let aheadSelect: CountrySelect | undefined = $state();
  let trayNote = $state('');

  let timer = 0;
  let running = false;

  function both(act: (select: CountrySelect) => void) {
    if (plainSelect) act(plainSelect);
    if (aheadSelect) act(aheadSelect);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((s) => s.release());
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  async function play(id: RunId) {
    halt();
    run += 1;
    await tick();
    bringPairIntoView();
    const { label, keys } = RUNS[id];
    trayNote = `Typing ${label} into both selects.`;
    running = true;
    let index = 0;
    const next = (wait: number) => {
      timer = window.setTimeout(() => {
        const key = keys[index++];
        both((s) => void s.press(key));
        if (index < keys.length) {
          next(PACE.key);
          return;
        }
        running = false;
        both((s) => s.release());
        trayNote = `Typed ${label} into both selects.`;
      }, wait);
    };
    next(PACE.start);
  }

  function reset() {
    halt();
    run += 1;
    trayNote = 'Both selects reset.';
  }

  onMount(() => () => clearTimeout(timer));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      {#key run}
        <CountrySelect mode="plain" ontakeover={handOver} bind:this={plainSelect} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show what you typed" bind:on={showTyped}>
      {#key run}
        <CountrySelect mode="typeahead" showState={showTyped} ontakeover={handOver} bind:this={aheadSelect} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel">
    <p class="pm-tray-label" id="tts-runs-label">Type it for me</p>
    <ul class="pm-tray-list" aria-labelledby="tts-runs-label">
      <li>
        <button type="button" class="pm-chip pm-chip-mono" aria-label="Type it for me: por" onclick={() => play('por')}>
          por
        </button>
      </li>
      <li>
        <button
          type="button"
          class="pm-chip pm-chip-mono"
          aria-label="Type it for me: p three times"
          onclick={() => play('ppp')}
        >
          p p p
        </button>
      </li>
    </ul>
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
