<script lang="ts">
  import { onDestroy } from 'svelte';
  import Composer from './Composer.svelte';
  import { SAMPLE, TYPE_MS, forgetAll } from './threads';

  let showStorage = $state(true);
  let run = $state(0);
  let reloaded = $state(false);
  let trayNote = $state('');
  let pairEl: HTMLDivElement | undefined = $state();
  let forgetField: Composer | undefined = $state();
  let keepField: Composer | undefined = $state();

  let typeTimer = 0;
  let noteTimer = 0;

  function say(text: string) {
    trayNote = text;
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (trayNote = ''), 2400);
  }

  function halt() {
    clearTimeout(typeTimer);
    typeTimer = 0;
    forgetField?.release();
    keepField?.release();
  }

  function reload() {
    halt();
    reloaded = true;
    run += 1;
    say('Both cards reloaded.');
  }

  function reset() {
    halt();
    forgetAll();
    reloaded = false;
    run += 1;
    say('Both cards reset, and the saved drafts deleted.');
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
    const active = document.activeElement;
    if (active instanceof HTMLTextAreaElement && pairEl?.contains(active)) active.blur();
    bringPairIntoView();
    say(`Typing “${SAMPLE}” into both.`);
    let index = 0;
    const next = () => {
      const char = SAMPLE[index++];
      if (char === undefined) {
        halt();
        say('Typed into both. Now switch thread or reload.');
        return;
      }
      forgetField?.typeChar(char);
      keepField?.typeChar(char);
      typeTimer = window.setTimeout(next, TYPE_MS);
    };
    typeTimer = window.setTimeout(next, 300);
  }

  onDestroy(() => {
    clearTimeout(typeTimer);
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
          <Composer mode="forget" {reloaded} ontakeover={halt} bind:this={forgetField} />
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
          <input type="checkbox" role="switch" bind:checked={showStorage} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show storage
        </label>
      </figcaption>
      <div class="pm-window">
        {#key run}
          <Composer mode="keep" showState={showStorage} {reloaded} ontakeover={halt} bind:this={keepField} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={typeForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 5h11M2.5 8h11M2.5 11h6" />
      </svg>
      Type for me
    </button>
    <button type="button" class="pm-chip" onclick={reload}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reload both
    </button>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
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
