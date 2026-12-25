<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import ProductList from './ProductList.svelte';

  let blur = $state(false);
  let run = $state(0);
  let trayNote = $state('');
  let noteTimer: ReturnType<typeof setTimeout> | undefined;

  function note(text: string) {
    trayNote = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => (trayNote = ''), 4000);
  }

  function onBlur() {
    note(
      blur
        ? 'Both windows are now sharp only around the button in use.'
        : 'Both windows are sharp all over again.',
    );
  }

  function reset() {
    run += 1;
    note('Both cards reset.');
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <Tray {play} label="Both windows">
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={blur} onchange={onBlur} />
      Blur what you are not looking at
    </label>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <ProductList mode="corner" {blur} />
      {/key}
    </PairCard>
    <PairCard side="with">
      {#key run}
        <ProductList mode="place" {blur} />
      {/key}
    </PairCard>
  </div>
</div>
