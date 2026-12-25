<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import StepBoard from './StepBoard.svelte';

  const SPEED = { min: 25, max: 100, step: 25, initial: 100 };

  let percent = $state(SPEED.initial);
  let showPath = $state(true);

  const speed = $derived(percent / 100);
  const formattedSpeed = $derived(`${speed}×`);
  const position = $derived((percent - SPEED.min) / (SPEED.max - SPEED.min));
</script>

<div class="pm-set">
  <Tray {play} label="Both lists">
    <label class="pm-tray-field" for="slide-speed">
      Speed
      <input
        type="range"
        id="slide-speed"
        min={SPEED.min}
        max={SPEED.max}
        step={SPEED.step}
        bind:value={percent}
        style:--p={position}
        aria-valuetext={`${formattedSpeed} speed`}
      />
      <output for="slide-speed" aria-hidden="true">{formattedSpeed}</output>
    </label>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      <StepBoard mode="cut" {speed} />
    </PairCard>
    <PairCard side="with" toggle="Show path" bind:on={showPath}>
      <StepBoard mode="slide" {speed} {showPath} />
    </PairCard>
  </div>
</div>
