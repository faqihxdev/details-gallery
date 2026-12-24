<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { EASE_IN_OUT, EASE_OUT } from './curves';
  import { play } from './demo';
  import Shop from './Shop.svelte';

  const SPEED = { min: 25, max: 100, step: 25, initial: 100 };

  let percent = $state(SPEED.initial);
  let showCurves = $state(true);

  const speed = $derived(percent / 100);
  const formattedSpeed = $derived(`${speed}×`);
  const position = $derived((percent - SPEED.min) / (SPEED.max - SPEED.min));
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <Shop curve={EASE_IN_OUT} {speed} {showCurves} id="fast-plain" />
    </PairCard>
    <PairCard side="with">
      <Shop curve={EASE_OUT} quick {speed} {showCurves} id="fast-quick" />
    </PairCard>
  </div>

  <Tray {play} label="Both carts">
    <label class="pm-tray-field" for="fast-speed">
      Speed
      <input
        type="range"
        id="fast-speed"
        min={SPEED.min}
        max={SPEED.max}
        step={SPEED.step}
        bind:value={percent}
        style:--p={position}
        aria-valuetext={`${formattedSpeed} speed`}
      />
      <output for="fast-speed" aria-hidden="true">{formattedSpeed}</output>
    </label>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={showCurves} />
      Show curves
    </label>
  </Tray>
</div>
