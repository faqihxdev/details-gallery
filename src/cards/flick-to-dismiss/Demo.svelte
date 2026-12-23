<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import MapPhone from './MapPhone.svelte';
  import type { Stroke } from './flick';

  const STROKES: readonly { stroke: Stroke; label: string; icon: string }[] = [
    { stroke: 'flick', label: 'Play a flick', icon: 'M8 2.5v11M4.5 10 8 13.5 11.5 10' },
    { stroke: 'slow', label: 'Play a slow drag', icon: 'M8 2.5v1.2M8 6.4v1.2M8 10.3v3.2M4.5 10 8 13.5 11.5 10' },
    { stroke: 'back', label: 'Play a flick back up', icon: 'M4 3v6.5a3.5 3.5 0 0 0 7 0V3.5M8 6l3-3 3 3' },
  ];

  let showSpeed = $state(true);
  let run = $state(0);
  let playing = $state(false);
  let trayNote = $state('');

  let byDistance: MapPhone | undefined = $state();
  let bySpeed: MapPhone | undefined = $state();

  async function announce(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  async function play(stroke: Stroke) {
    const [first, second] = [byDistance, bySpeed];
    if (playing || !first || !second || first.isHeld() || second.isHeld()) return;
    playing = true;
    // Both sheets are open before either finger moves, so the two strokes run together.
    const opened = await Promise.all([first.ready(), second.ready()]);
    const [plain, quick] = opened.every(Boolean) ? await Promise.all([first.play(stroke), second.play(stroke)]) : [];
    playing = false;
    if (plain && quick) void announce(`Without: ${plain} With: ${quick}`);
  }

  function reset() {
    run += 1;
    void announce('Both sheets reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <MapPhone bind:this={byDistance} readsSpeed={false} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show speed" bind:on={showSpeed}>
      {#key run}
        <MapPhone bind:this={bySpeed} readsSpeed={true} {showSpeed} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel">
    <div class="fd-plays">
      {#each STROKES as { stroke, label, icon } (stroke)}
        <button type="button" class="pm-chip" aria-disabled={playing} onclick={() => play(stroke)}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d={icon} /></svg>
          {label}
        </button>
      {/each}
    </div>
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
  .fd-plays {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
  }

  @media (max-width: 520px) {
    .fd-plays .pm-chip {
      flex: 1 1 auto;
      justify-content: center;
    }
  }
</style>
