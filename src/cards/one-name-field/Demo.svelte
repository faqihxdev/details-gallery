<script lang="ts">
  import { onMount } from 'svelte';
  import NameForm from './NameForm.svelte';
  import { SAMPLES, type SampleId } from './names';

  let showWords = $state(true);
  let run = $state(0);
  let pairEl: HTMLDivElement | undefined = $state();
  let splitForm: NameForm | undefined = $state();
  let wholeForm: NameForm | undefined = $state();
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

  function fill(id: SampleId) {
    bringPairIntoView();
    const without = splitForm?.fill(id) ?? '';
    const withText = wholeForm?.fill(id) ?? '';
    note(`Filled in ${SAMPLES[id].whole} and pressed Continue. Without: ${without} With: ${withText}`);
  }

  function clearBoth() {
    run += 1;
    note('Both forms cleared.');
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
          <NameForm mode="split" bind:this={splitForm} />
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
          <input type="checkbox" role="switch" bind:checked={showWords} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show words
        </label>
      </figcaption>
      <div class="pm-window">
        {#key run}
          <NameForm mode="whole" showState={showWords} bind:this={wholeForm} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel">
    <p class="pm-tray-label" id="nf-fill-label">Fill in for me</p>
    <ul class="pm-tray-list" aria-labelledby="nf-fill-label">
      <li>
        <button type="button" class="pm-chip" aria-label="Fill in Sukarno, a name of one word" onclick={() => fill('one')}>
          Sukarno
        </button>
      </li>
      <li>
        <button type="button" class="pm-chip" aria-label="Fill in Kim Min-jun, family name first" onclick={() => fill('family')}>
          Kim Min-jun
        </button>
      </li>
    </ul>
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
