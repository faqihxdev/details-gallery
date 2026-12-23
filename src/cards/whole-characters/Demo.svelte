<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import StatusField from './StatusField.svelte';
  import { FAMILY } from './characters';

  let showCharacters = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let codeUnits: StatusField | undefined = $state();
  let whole: StatusField | undefined = $state();
  let trayNote = $state('');
  let noteTimer = 0;

  /** Emptied first, so pressing the same button twice is read out twice. */
  function note(text: string) {
    clearTimeout(noteTimer);
    trayNote = '';
    noteTimer = window.setTimeout(() => (trayNote = text), 60);
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function both(act: (field: StatusField) => void) {
    if (codeUnits) act(codeUnits);
    if (whole) act(whole);
    bringPairIntoView();
    note(`Without: ${codeUnits?.report()} With: ${whole?.report()}`);
  }

  function reset() {
    codeUnits?.clear();
    whole?.clear();
    note('Both cards reset.');
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <StatusField unit="code-units" bind:this={codeUnits} />
    </PairCard>
    <PairCard side="with" toggle="Show characters" bind:on={showCharacters}>
      <StatusField unit="characters" {showCharacters} bind:this={whole} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={() => both((field) => field.add(FAMILY))}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 3.2v9.6M3.2 8h9.6" />
      </svg>
      Add the family
    </button>
    <button type="button" class="pm-chip" onclick={() => both((field) => field.erase(true))}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M5.6 3.5h7.4v9H5.6L2 8Z M7.4 6l3 4M10.4 6l-3 4" />
      </svg>
      Delete once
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
