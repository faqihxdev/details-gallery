<script lang="ts">
  import { onDestroy } from 'svelte';
  import Signup from './Signup.svelte';

  let showMissing = $state(true);
  let run = $state(0);
  let prefill = $state(false);
  let trayNote = $state('');
  let noteTimer: ReturnType<typeof setTimeout> | undefined;

  function restart(filled: boolean, note: string) {
    prefill = filled;
    run += 1;
    trayNote = note;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => (trayNote = ''), 2000);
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
          <Signup mode="disabled" {prefill} />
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
          <input type="checkbox" role="switch" bind:checked={showMissing} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show what’s missing
        </label>
      </figcaption>
      <div class="pm-window">
        {#key run}
          <Signup mode="enabled" showState={showMissing} {prefill} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both forms">
    <button
      type="button"
      class="pm-chip"
      onclick={() => restart(true, 'Both forms reset, with the email address filled in and the box left unticked.')}
    >
      Leave one gap
    </button>
    <button type="button" class="pm-chip" onclick={() => restart(false, 'Both forms reset.')}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>
