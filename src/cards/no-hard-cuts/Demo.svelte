<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Album from './Album.svelte';

  const SPEED = { min: 25, max: 100, step: 25, initial: 100 };

  let percent = $state(SPEED.initial);

  const speed = $derived(percent / 100);
  const formattedSpeed = $derived(`${speed}×`);
  const position = $derived((percent - SPEED.min) / (SPEED.max - SPEED.min));
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <Album mode="cut" {speed} />
    </PairCard>
    <PairCard side="with">
      <Album mode="grow" {speed} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Playback">
    <label class="pm-tray-field" for="cuts-speed">
      Speed
      <input
        type="range"
        id="cuts-speed"
        min={SPEED.min}
        max={SPEED.max}
        step={SPEED.step}
        bind:value={percent}
        style:--p={position}
        aria-valuetext={`${formattedSpeed} speed`}
      />
      <output for="cuts-speed" aria-hidden="true">{formattedSpeed}</output>
    </label>
  </div>
</div>
