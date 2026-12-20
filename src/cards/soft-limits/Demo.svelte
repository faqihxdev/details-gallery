<script lang="ts">
  import { onMount, tick } from 'svelte';
  import BioField from './BioField.svelte';
  import { LIMIT, SAMPLE, count } from './bio';

  let showLimit = $state(true);
  let run = $state(0);
  let pairEl: HTMLDivElement | undefined = $state();
  let cutField: BioField | undefined = $state();
  let keepField: BioField | undefined = $state();
  let trayNote = $state('');
  let noteTimer = 0;

  /** Emptied first, so pressing the same button twice is read out twice. */
  function note(text: string) {
    clearTimeout(noteTimer);
    trayNote = '';
    noteTimer = window.setTimeout(() => {
      trayNote = text;
      noteTimer = window.setTimeout(() => (trayNote = ''), 6000);
    }, 60);
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  /** Starts both fields afresh, so a second run does not add to the first one's counts. */
  async function pasteForMe() {
    run += 1;
    await tick();
    bringPairIntoView();
    cutField?.paste(SAMPLE);
    keepField?.paste(SAMPLE);
    const all = count(SAMPLE);
    const over = all - LIMIT;
    note(
      `Pasted a ${all}-character bio into both. Without kept ${LIMIT} characters and cut ${over}. With kept all ${all} and marked the ${over} over the limit.`,
    );
  }

  function reset() {
    run += 1;
    note('Both fields cleared.');
  }

  onMount(() => () => clearTimeout(noteTimer));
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
          <BioField mode="cut" bind:this={cutField} />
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
          <input type="checkbox" role="switch" bind:checked={showLimit} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show limit
        </label>
      </figcaption>
      <div class="pm-window">
        {#key run}
          <BioField mode="keep" showState={showLimit} bind:this={keepField} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both fields">
    <button type="button" class="pm-chip" onclick={pasteForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M5.5 3H4.5A1.5 1.5 0 0 0 3 4.5v8A1.5 1.5 0 0 0 4.5 14h7a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 11.5 3h-1M6 2h4v2.2H6z" />
      </svg>
      Paste for me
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
