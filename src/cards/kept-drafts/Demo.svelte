<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import Composer from './Composer.svelte';
  import { play } from './demo';
  import { beginDemo, clearAside, endDemo, forgetAll, hasOwnDraft } from './threads';

  // What an earlier visit to this page left would cover the visitor's own draft.
  clearAside();

  let showStorage = $state(true);
  let run = $state(0);
  let reloaded = $state(false);
  let trayNote = $state('');

  let noteTimer = 0;

  function say(text: string) {
    trayNote = text;
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (trayNote = ''), 2400);
  }

  function reload() {
    reloaded = true;
    run += 1;
    say('Both cards reloaded.');
  }

  function before() {
    beginDemo();
    reloaded = false;
    // The card may have opened with the draft an earlier demo left, and this one would type after it.
    run += 1;
  }

  function reset() {
    forgetAll();
    reloaded = false;
    run += 1;
    say('Both cards reset, and the saved drafts deleted.');
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <Tray {play} {before} after={endDemo} auto={!hasOwnDraft()}>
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
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Composer mode="forget" {reloaded} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show storage" bind:on={showStorage}>
      {#key run}
        <Composer mode="keep" showState={showStorage} {reloaded} />
      {/key}
    </PairCard>
  </div>
</div>
