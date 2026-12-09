<script lang="ts">
  import { onDestroy } from 'svelte';
  import Session from './Session.svelte';

  let showClock = $state(true);
  let run = $state(0);
  let trayNote = $state('');
  let silentCard: Session | undefined = $state();
  let warnCard: Session | undefined = $state();
  let noteTimer = 0;

  function note(text: string) {
    trayNote = text;
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (trayNote = ''), 2400);
  }

  function startBoth() {
    silentCard?.start();
    warnCard?.start();
    note('Both sessions started.');
  }

  function skipBoth() {
    silentCard?.skip();
    warnCard?.skip();
    note('Moved both clocks on to 3 minutes 30 seconds left.');
  }

  function reset() {
    run += 1;
    note('Both cards reset.');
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
          <Session mode="silent" bind:this={silentCard} />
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
          <input type="checkbox" role="switch" bind:checked={showClock} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show clock
        </label>
      </figcaption>
      <div class="pm-window">
        {#key run}
          <Session mode="warn" showState={showClock} bind:this={warnCard} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <p class="pm-tray-label">A session lasts 10 minutes. Here 1 second is 20 seconds.</p>
    <ul class="pm-tray-list">
      <li>
        <button type="button" class="pm-chip" onclick={startBoth}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5 3.5v9l7-4.5z" />
          </svg>
          Start both
        </button>
      </li>
      <li>
        <button type="button" class="pm-chip" onclick={skipBoth}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 4l5 4-5 4zM9 4l5 4-5 4z" />
          </svg>
          Skip ahead
        </button>
      </li>
      <li>
        <button type="button" class="pm-chip" onclick={reset}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
          </svg>
          Reset both
        </button>
      </li>
    </ul>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>
