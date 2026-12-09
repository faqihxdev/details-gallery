<script lang="ts">
  import { onDestroy } from 'svelte';
  import MessageBox from './MessageBox.svelte';
  import { PACE, PHRASE, PHRASE_ROMAJI, RUN } from './ime';

  let showComposition = $state(true);
  let simulated = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let eagerBox: MessageBox | undefined = $state();
  let guardedBox: MessageBox | undefined = $state();
  let trayNote = $state('');

  let timer = 0;
  let running = false;

  function both(run: (box: MessageBox) => void) {
    if (eagerBox) run(eagerBox);
    if (guardedBox) run(guardedBox);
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

  const waitBefore = (key: string): number =>
    key === 'Enter' ? PACE.enter : key === ' ' ? PACE.space : PACE.key;

  function typeForMe() {
    halt();
    both((box) => box.clear());
    simulated = true;
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && pairEl?.contains(active)) active.blur();
    bringPairIntoView();
    trayNote = `Typing ${PHRASE_ROMAJI} into both, with Space and Enter after each word.`;

    let index = 0;
    running = true;
    const next = (wait: number) => {
      timer = window.setTimeout(() => {
        both((box) => box.press(RUN[index]));
        index += 1;
        if (index >= RUN.length) {
          halt();
          both((box) => box.release());
          trayNote = `Typed ${PHRASE} into both.`;
          return;
        }
        next(waitBefore(RUN[index]));
      }, wait);
    };
    next(PACE.start);
  }

  function reset() {
    halt();
    both((box) => box.clear());
    trayNote = 'Both cards reset.';
  }

  onDestroy(() => clearTimeout(timer));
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
        <MessageBox mode="eager" {simulated} ontakeover={handOver} bind:this={eagerBox} />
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
          <input type="checkbox" role="switch" bind:checked={showComposition} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show composition
        </label>
      </figcaption>
      <div class="pm-window">
        <MessageBox mode="guarded" {simulated} showState={showComposition} ontakeover={handOver} bind:this={guardedBox} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={typeForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 5h11M2.5 8h11M2.5 11h6" />
      </svg>
      Type it for me
    </button>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={simulated} />
      Japanese input
    </label>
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
