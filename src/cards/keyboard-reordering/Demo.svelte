<script lang="ts">
  import { tick } from 'svelte';
  import TaskList from './TaskList.svelte';

  let showHeard = $state(true);
  let run = $state(0);
  let trayNote = $state('');

  async function reset() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = 'Both lists reset.';
  }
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
          <TaskList mode="drag" idPrefix="kr-drag" />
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
          <input type="checkbox" role="switch" bind:checked={showHeard} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show what is heard
        </label>
      </figcaption>
      <div class="pm-window">
        {#key run}
          <TaskList mode="every" idPrefix="kr-every" {showHeard} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both lists">
    <p class="pm-tray-label kr-keys">Try it with Tab, Space and the arrow keys.</p>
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
  @media (hover: none) {
    .kr-keys {
      display: none;
    }
  }
</style>
