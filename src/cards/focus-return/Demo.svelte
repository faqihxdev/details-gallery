<script lang="ts">
  import { onDestroy } from 'svelte';
  import FileList from './FileList.svelte';

  let showFocus = $state(true);
  let run = $state(0);
  let resetNote = $state('');
  let noteTimer: ReturnType<typeof setTimeout> | undefined;

  function reset() {
    run += 1;
    resetNote = 'Both cards reset.';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => (resetNote = ''), 2000);
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <div class="pm-pair">
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        {#key run}
          <FileList mode="forget" />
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
          <FileList mode="restore" showState={showFocus} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <p class="pm-tray-label fr-keys">Try it with Tab, Enter and Escape.</p>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{resetNote}</p>
  </div>
</div>

<style>
  @media (hover: none) {
    .fr-keys {
      display: none;
    }
  }
</style>
