<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import AnchorStage from './AnchorStage.svelte';
  import { play } from './demo';

  const SPEED = { min: 25, max: 100, step: 25, initial: 50 };

  let percent = $state(SPEED.initial);
  let showOrigin = $state(true);

  const speed = $derived(percent / 100);
  const formattedSpeed = $derived(`${speed}×`);
  const position = $derived((percent - SPEED.min) / (SPEED.max - SPEED.min));
</script>

<div class="pm-set">
  <Tray {play} label="Both screens">
    <label class="pm-tray-field" for="anchor-speed">
      Speed
      <input
        type="range"
        id="anchor-speed"
        min={SPEED.min}
        max={SPEED.max}
        step={SPEED.step}
        bind:value={percent}
        style:--p={position}
        aria-valuetext={`${formattedSpeed} speed`}
      />
      <output for="anchor-speed" aria-hidden="true">{formattedSpeed}</output>
    </label>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      <AnchorStage mode="centre" {speed} showOrigin idPrefix="anchor-centre" />
    </PairCard>
    <PairCard side="with" toggle="Show origin" bind:on={showOrigin}>
      <AnchorStage mode="anchored" {speed} {showOrigin} idPrefix="anchor-edge" />
    </PairCard>
  </div>
</div>
