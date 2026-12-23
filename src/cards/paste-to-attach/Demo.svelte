<script lang="ts">
  import { onMount, tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Request from './Request.svelte';
  import { CELLS } from './pictures';
  import sampleUrl from './sample.png?url';

  let showClipboard = $state(true);
  let run = $state(0);
  let pairEl: HTMLDivElement | undefined = $state();
  let ignoring: Request | undefined = $state();
  let attaching: Request | undefined = $state();
  let trayNote = $state('');
  let noteTimer = 0;

  /** A real PNG file, named as a browser names a pasted screenshot, so it goes the way a real one does. */
  let sample = $state.raw<File | null>(null);

  async function loadSample(): Promise<File | null> {
    try {
      const answer = await fetch(sampleUrl);
      if (answer.ok) sample = new File([await answer.blob()], 'image.png', { type: 'image/png' });
    } catch {
      // Pressed again, the tray tries again.
    }
    return sample;
  }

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

  async function pasteForMe(what: string, text = '') {
    const picture = sample ?? (await loadSample());
    if (!picture) {
      note('The drawn screenshot did not load. Paste a picture of your own.');
      return;
    }
    bringPairIntoView();
    const [without, withIt] = await Promise.all([ignoring?.paste([picture], text), attaching?.paste([picture], text)]);
    note(`Pasted ${what} into both. Without: ${without} With: ${withIt}`);
  }

  async function reset() {
    run += 1;
    await tick();
    note('Both requests reset.');
  }

  onMount(() => {
    void loadSample();
    return () => clearTimeout(noteTimer);
  });
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      {#key run}
        <Request mode="ignore" {sample} bind:this={ignoring} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show clipboard" bind:on={showClipboard}>
      {#key run}
        <Request mode="attach" {sample} showState={showClipboard} bind:this={attaching} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both requests">
    <button type="button" class="pm-chip" onclick={() => pasteForMe('a screenshot')}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.75 3.25h10.5v9.5H2.75ZM3 11l3-3 2.5 2.5L10.25 9 13 11.5M10.5 6h.01" />
      </svg>
      Paste a screenshot
    </button>
    <button type="button" class="pm-chip" onclick={() => pasteForMe('spreadsheet cells', CELLS)}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.75 3.25h10.5v9.5H2.75ZM2.75 6.4h10.5M2.75 9.6h10.5M7 3.25v9.5" />
      </svg>
      Paste spreadsheet cells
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
