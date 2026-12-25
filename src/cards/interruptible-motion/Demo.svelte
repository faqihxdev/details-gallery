<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Shutter from './Shutter.svelte';

  const SPEED = { min: 25, max: 100, step: 25, initial: 50 };

  let percent = $state(SPEED.initial);
  let showVelocity = $state(true);

  const speed = $derived(percent / 100);
  const formattedSpeed = $derived(`${speed}×`);
  const position = $derived((percent - SPEED.min) / (SPEED.max - SPEED.min));
</script>

<div class="pm-set">
  <Tray {play} label="Both panels">
    <label class="pm-tray-field" for="motion-speed">
      Speed
      <input
        type="range"
        id="motion-speed"
        min={SPEED.min}
        max={SPEED.max}
        step={SPEED.step}
        bind:value={percent}
        style:--p={position}
        aria-valuetext={`${formattedSpeed} speed`}
      />
      <output for="motion-speed" aria-hidden="true">{formattedSpeed}</output>
    </label>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      <Shutter mode="locked" {speed} />
    </PairCard>
    <PairCard side="with" toggle="Show velocity" bind:on={showVelocity}>
      <Shutter mode="spring" {speed} showTrace={showVelocity} />
    </PairCard>
  </div>
</div>
