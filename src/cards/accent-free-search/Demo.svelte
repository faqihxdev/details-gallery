<script lang="ts">
  import { onDestroy } from 'svelte';
  import CitySearch from './CitySearch.svelte';
  import { PACE, WORDS } from './cities';

  let showFolded = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let plainBox: CitySearch | undefined = $state();
  let foldedBox: CitySearch | undefined = $state();
  let trayNote = $state('');

  let timer = 0;
  let noteTimer = 0;
  let running = false;
  let nextWord = 0;

  function both(act: (box: CitySearch) => void) {
    if (plainBox) act(plainBox);
    if (foldedBox) act(foldedBox);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((box) => box.release());
    trayNote = '';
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
    clearTimeout(noteTimer);
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && pairEl?.contains(active)) active.blur();
    bringPairIntoView();

    const word = WORDS[nextWord];
    nextWord = (nextWord + 1) % WORDS.length;
    const chars = [...word];
    let index = 0;
    running = true;
    trayNote = `Typing “${word}” into both boxes.`;

    const next = () => {
      timer = window.setTimeout(
        () => {
          both((box) => box.typeChar(chars[index], index === 0));
          index += 1;
          if (index < chars.length) return next();
          halt();
          both((box) => box.release());
          trayNote = `Typed “${word}” into both. ${plainBox?.report() ?? ''} ${foldedBox?.report() ?? ''}`;
        },
        index === 0 ? PACE.start : PACE.key,
      );
    };
    next();
  }

  function clearBoth() {
    halt();
    both((box) => box.clear());
    trayNote = 'Both boxes cleared.';
    // Emptied again, so a second Clear both is read out too.
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (trayNote = ''), 2000);
  }

  onDestroy(() => {
    clearTimeout(timer);
    clearTimeout(noteTimer);
  });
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
        <CitySearch mode="plain" ontakeover={handOver} bind:this={plainBox} />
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
          <input type="checkbox" role="switch" bind:checked={showFolded} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show folded
        </label>
      </figcaption>
      <div class="pm-window">
        <CitySearch mode="folded" {showFolded} ontakeover={handOver} bind:this={foldedBox} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both boxes">
    <button type="button" class="pm-chip" onclick={typeForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <rect x="1.75" y="4" width="12.5" height="8.5" rx="1.75" />
        <path d="M4.5 6.75h.01M7 6.75h.01M9.5 6.75h.01M12 6.75h.01M5.5 9.75h5" />
      </svg>
      Type it for me
    </button>
    <button type="button" class="pm-chip" onclick={clearBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Clear both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  .pm-pair {
    scroll-margin-top: var(--s-3);
  }
</style>
