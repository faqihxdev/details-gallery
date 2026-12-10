<script lang="ts">
  import { onMount } from 'svelte';
  import Checkout from './Checkout.svelte';
  import { PACE, RIGHT_POSTCODE, RUN, type Action } from './flow';

  let showFocus = $state(true);
  let run = $state(0);
  let pairEl: HTMLDivElement | undefined = $state();
  let restartCard: Checkout | undefined = $state();
  let inlineCard: Checkout | undefined = $state();
  let trayNote = $state('');

  const timers = { restart: 0, inline: 0 };
  let running = 0;
  let noteTimer = 0;

  function note(text: string) {
    trayNote = text;
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (trayNote = ''), 2400);
  }

  function halt() {
    clearTimeout(timers.restart);
    clearTimeout(timers.inline);
    running = 0;
  }

  function handOver() {
    if (!running) return;
    halt();
    restartCard?.release();
    inlineCard?.release();
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  /** Plays one card's actions in turn, each after its own pause. */
  function play(which: 'restart' | 'inline', card: () => Checkout | undefined) {
    const actions = RUN[which];
    let index = 0;
    const next = (wait: number) => {
      timers[which] = window.setTimeout(() => {
        card()?.act(actions[index]);
        index += 1;
        const action: Action | undefined = actions[index];
        if (!action) {
          card()?.release();
          running -= 1;
          if (running === 0) note(`Changed the postcode to ${RIGHT_POSTCODE} in both.`);
          return;
        }
        next(PACE[action.act]);
      }, wait);
    };
    next(PACE.start);
  }

  function fixForMe() {
    halt();
    run += 1;
    const active = document.activeElement;
    if (active instanceof HTMLElement && pairEl?.contains(active)) active.blur();
    bringPairIntoView();
    note(`Changing the postcode to ${RIGHT_POSTCODE} in both.`);
    running = 2;
    // The cards are new after the key changes, so look them up when each action runs.
    play('restart', () => restartCard);
    play('inline', () => inlineCard);
  }

  function reset() {
    halt();
    run += 1;
    note('Both cards reset.');
  }

  onMount(() => () => {
    halt();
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
        {#key run}
          <Checkout mode="restart" ontakeover={handOver} bind:this={restartCard} />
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
          <input type="checkbox" role="switch" bind:checked={showFocus} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show focus
        </label>
      </figcaption>
      <div class="pm-window">
        {#key run}
          <Checkout mode="inline" showState={showFocus} ontakeover={handOver} bind:this={inlineCard} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={fixForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M10.6 2.9 13.1 5.4 6 12.5H3.5V10z" />
      </svg>
      Fix it for me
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
