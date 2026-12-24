<script lang="ts">
  import { onMount, tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import ExpenseForm from './ExpenseForm.svelte';
  import { carriesFiles } from './report';

  let showCatch = $state(true);
  let run = $state(0);
  let trayNote = $state('');

  async function reset() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = 'Both forms reset.';
  }

  /**
   * The rest of this page applies the same fix: a file let go on the mat, between or around the
   * cards, is ignored instead of opening in place of the page.
   */
  onMount(() => {
    const guard = (e: DragEvent) => {
      if (!carriesFiles(e) || e.defaultPrevented) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'none';
    };
    window.addEventListener('dragover', guard);
    window.addEventListener('drop', guard);
    return () => {
      window.removeEventListener('dragover', guard);
      window.removeEventListener('drop', guard);
    };
  });
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <ExpenseForm mode="open" />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the catch" bind:on={showCatch}>
      {#key run}
        <ExpenseForm mode="catch" showState={showCatch} />
      {/key}
    </PairCard>
  </div>

  <Tray {play} pointer="mouse" label="Both forms">
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>
</div>
