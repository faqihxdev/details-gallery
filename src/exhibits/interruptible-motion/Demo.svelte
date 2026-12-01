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
      <output for="motion-speed">{formattedSpeed}</output>
    </label>
  </div>

  {#if meta.tryPrompt}
    <p class="exhibit-try">{meta.tryPrompt}</p>
  {/if}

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

  .switch {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
    font-weight: 400;
    font-size: 0.875rem;
    cursor: pointer;
  }

  .switch input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
  }

  .switch-track {
    position: relative;
    width: 32px;
    height: 18px;
    border-radius: 9px;
    background: var(--line);
  }

  .switch-track::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--surface);
  }
</style>
