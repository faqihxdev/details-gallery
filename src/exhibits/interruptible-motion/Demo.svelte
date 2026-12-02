<script lang="ts">
  import Shutter from './Shutter.svelte';
  import { meta } from './meta';

  const SPEED = { min: 25, max: 100, step: 25, initial: 50 };

  let percent = $state(SPEED.initial);
  let showVelocity = $state(true);

  const speed = $derived(percent / 100);
  const formattedSpeed = $derived(`${speed}×`);
  const position = $derived((percent - SPEED.min) / (SPEED.max - SPEED.min));
  const detents = (SPEED.max - SPEED.min) / SPEED.step;
</script>

<div class="exhibit-plinth">
  {#if meta.tryPrompt}
    <p class="exhibit-try">{meta.tryPrompt}</p>
  {/if}

  <div class="controls" role="group" aria-label="Playback">
    <label class="control" for="motion-speed">
      Speed
      <input
        type="range"
        id="motion-speed"
        min={SPEED.min}
        max={SPEED.max}
        step={SPEED.step}
        bind:value={percent}
        style:--p={position}
        style:--ticks={detents}
        aria-valuetext={`${formattedSpeed} speed`}
      />
      <output for="motion-speed" aria-hidden="true">{formattedSpeed}</output>
    </label>
  </div>

  <div class="exhibit-pair">
    <figure class="specimen specimen-without">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        Without
      </figcaption>
      <Shutter mode="locked" {speed} />
    </figure>

    <figure class="specimen specimen-with">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        With
        <label class="switch">
          <input type="checkbox" role="switch" bind:checked={showVelocity} />
          <span class="switch-track" aria-hidden="true"></span>
          Show velocity
        </label>
      </figcaption>
      <Shutter mode="spring" {speed} showTrace={showVelocity} />
    </figure>
  </div>
</div>

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 28px;
    font-size: 0.9375rem;
  }

  .control {
    display: inline-flex;
    align-items: center;
    gap: 10px;
  }

  .control input[type='range'] {
    width: 150px;
    accent-color: var(--aim);
  }

  .control output {
    min-width: 3.2em;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
</style>
