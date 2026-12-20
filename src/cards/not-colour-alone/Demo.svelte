<script lang="ts">
  import { onMount } from 'svelte';
  import StatusBoard from './StatusBoard.svelte';
  import { FIRST_DOWN, freshOutage, type Mode, type Service } from './services';

  /**
   * Deuteranopia at full severity, from Machado, Oliveira and Fernandes (2009). The matrix works
   * on linear light, which is what an SVG filter uses unless told otherwise.
   */
  const DEUTERANOPIA = '0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0';

  const uid = $props.id();
  const filterId = `nca-cvd-${uid}`;

  let simulate = $state(false);
  let run = $state(0);
  let outages = $state<Record<Mode, readonly Service[]>>({ ...FIRST_DOWN });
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

  function onSimulate() {
    note(
      simulate
        ? 'Both windows now show deuteranopia. Red and green turn the same olive, so the Without dots look alike.'
        : 'Both windows are back to their own colours.',
    );
  }

  function reset() {
    outages = { colour: freshOutage(outages.colour), shape: freshOutage(outages.shape) };
    run += 1;
    note('Two new services are down in each window.');
  }

  onMount(() => () => clearTimeout(noteTimer));
</script>

<svg class="nca-defs" aria-hidden="true" focusable="false">
  <filter id={filterId} color-interpolation-filters="linearRGB">
    <feColorMatrix type="matrix" values={DEUTERANOPIA} />
  </filter>
</svg>

<div class="pm-set">
  <div class="pm-pair" class:is-cvd={simulate} style:--nca-filter={`url(#${filterId})`}>
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        {#key run}
          <StatusBoard mode="colour" down={outages.colour} />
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
      </figcaption>
      <div class="pm-window">
        {#key run}
          <StatusBoard mode="shape" down={outages.shape} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both windows">
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={simulate} onchange={onSimulate} />
      See it with deuteranopia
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
  .nca-defs {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
  }

  .is-cvd :global(.pm-window) {
    filter: var(--nca-filter);
  }
</style>
