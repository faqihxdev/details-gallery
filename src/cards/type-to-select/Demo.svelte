<script lang="ts">
  import { onMount, tick } from 'svelte';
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
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        {#key run}
          <CountrySelect mode="plain" ontakeover={handOver} bind:this={plainSelect} />
        {/key}
      </div>
    </figure>

    <figure class="pm-pair-card pm-with">
      <i class="pm-card-line" aria-hidden="true"></i>
      <i class="pm-foil-base" aria-hidden="true"></i>
      <i class="pm-foil-tex" aria-hidden="true"></i>
      <i class="pm-foil-glare" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        With
        <label class="pm-switch">
          <input type="checkbox" role="switch" bind:checked={showTyped} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show what you typed
        </label>
      </figcaption>
      <div class="pm-window">
        {#key run}
          <CountrySelect mode="typeahead" showState={showTyped} ontakeover={handOver} bind:this={aheadSelect} />
        {/key}
      </div>
    </figure>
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
