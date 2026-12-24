<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Strip from './Strip.svelte';

  let showLines = $state(true);
  let playing = $state(false);
  let trayNote = $state('');

  let stiff: Strip | undefined = $state();
  let stretchy: Strip | undefined = $state();

  async function play() {
    const [first, second] = [stiff, stretchy];
    if (playing || !first || !second || first.isHeld() || second.isHeld()) return;
    playing = true;
    // Both strips are in place before either finger moves, so the two drags run together.
    const placed = await Promise.all([first.ready(), second.ready()]);
    const [plain, giving] = placed.every(Boolean) ? await Promise.all([first.play(), second.play()]) : [];
    playing = false;
    if (!plain || !giving) return;
    trayNote = '';
    await tick();
    trayNote = `Without: ${plain} With: ${giving}`;
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <Strip bind:this={stiff} gives={false} />
    </PairCard>
    <PairCard side="with" toggle="Show resistance" bind:on={showLines}>
      <Strip bind:this={stretchy} gives={true} {showLines} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel">
    <button type="button" class="pm-chip" aria-disabled={playing} onclick={play}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 8h-11M6 4.5 2.5 8 6 11.5" /></svg>
      Play a drag past the end
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>
