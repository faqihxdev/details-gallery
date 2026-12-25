<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import FramedPicture from './FramedPicture.svelte';

  const LEAST = 4;
  /** The outer corner's radius. A gap this wide leaves the inner corner square. */
  const RADIUS = 28;
  const START = 12;

  let gap = $state(START);
  let moved = $state(false);
  let showCentre = $state(true);
  let trayNote = $state('');
  let same: FramedPicture | undefined = $state();
  let nested: FramedPicture | undefined = $state();

  function reset() {
    gap = START;
    moved = false;
  }

  /** Emptied first, so the same words said twice are read out twice. */
  async function onGap() {
    trayNote = '';
    await tick();
    trayNote = `Without: ${same?.reading()} With: ${nested?.reading()}`;
  }
</script>

<div class="pm-set">
  <Tray {play} before={reset} label="Both pictures">
    <label class="pm-tray-field" for="cc-gap">
      Gap
      <input
        type="range"
        id="cc-gap"
        min={LEAST}
        max={RADIUS}
        step="2"
        bind:value={gap}
        style={`--p:${(gap - LEAST) / (RADIUS - LEAST)};`}
        aria-valuetext={`${gap} px`}
        oninput={() => (moved = true)}
        onchange={onGap}
      />
      <output for="cc-gap" aria-hidden="true">{gap} px</output>
    </label>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      <FramedPicture mode="same" radius={RADIUS} {gap} {moved} bind:this={same} />
    </PairCard>
    <PairCard side="with" toggle="Show the centre" bind:on={showCentre}>
      <FramedPicture mode="nested" radius={RADIUS} {gap} {moved} {showCentre} bind:this={nested} />
    </PairCard>
  </div>
</div>
