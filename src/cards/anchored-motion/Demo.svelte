<script lang="ts">
  import AnchorStage from './AnchorStage.svelte';

  const SPEED = { min: 25, max: 100, step: 25, initial: 100 };

  let percent = $state(SPEED.initial);
  let showOrigin = $state(true);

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
        <AnchorStage mode="centre" {speed} idPrefix="anchor-centre" />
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
          <input type="checkbox" role="switch" bind:checked={showOrigin} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show origin
        </label>
      </figcaption>
      <div class="pm-window">
        <AnchorStage mode="anchored" {speed} {showOrigin} idPrefix="anchor-edge" />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Playback">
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
  </div>
</div>
