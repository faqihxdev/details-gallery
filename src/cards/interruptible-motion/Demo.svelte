<script lang="ts">
  import Shutter from './Shutter.svelte';

  const SPEED = { min: 25, max: 100, step: 25, initial: 50 };

  let percent = $state(SPEED.initial);
  let showVelocity = $state(true);

  const speed = $derived(percent / 100);
  const formattedSpeed = $derived(`${speed}×`);
  const position = $derived((percent - SPEED.min) / (SPEED.max - SPEED.min));
</script>

<div class="pm-set">
  <div class="pm-pair">
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        <Shutter mode="locked" {speed} />
      </div>
    </figure>

    <figure class="pm-pair-card pm-with">
      <i class="pm-card-line" aria-hidden="true"></i>
      <i class="pm-foil-base" aria-hidden="true"></i>
      <i class="pm-foil-tex" aria-hidden="true"></i>
      <i class="pm-foil-glare" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        With
        <label class="pm-switch">
          <input type="checkbox" role="switch" bind:checked={showVelocity} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show velocity
        </label>
      </figcaption>
      <div class="pm-window">
        <Shutter mode="spring" {speed} showTrace={showVelocity} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Playback">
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
  </div>
</div>
