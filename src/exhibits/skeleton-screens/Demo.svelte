<script lang="ts">
  import LoadCard from './LoadCard.svelte';
  import { meta } from './meta';
  import { LOAD_TIME } from './post';

  let delay = $state(LOAD_TIME.initial);
  let run = $state(0);

  const formattedDelay = $derived(`${(delay / 1000).toFixed(1)} s`);
  const position = $derived((delay - LOAD_TIME.min) / (LOAD_TIME.max - LOAD_TIME.min));
  const detents = (LOAD_TIME.max - LOAD_TIME.min) / LOAD_TIME.step;
</script>

<div class="exhibit-plinth">
  {#if meta.tryPrompt}
    <p class="exhibit-try">{meta.tryPrompt}</p>
  {/if}

  <div class="controls" role="group" aria-label="Simulated loading">
    <label class="control" for="load-time">
      Load time
      <input
        type="range"
        id="load-time"
        min={LOAD_TIME.min}
        max={LOAD_TIME.max}
        step={LOAD_TIME.step}
        bind:value={delay}
        style:--p={position}
        style:--ticks={detents}
        aria-valuetext={formattedDelay}
      />
      <output for="load-time" aria-hidden="true">{formattedDelay}</output>
    </label>

    <button type="button" class="key reload" onclick={() => (run += 1)}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reload both
    </button>
  </div>

  <div class="exhibit-pair">
    <figure class="specimen specimen-without">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        Without
      </figcaption>
      <LoadCard mode="spinner" {delay} {run} />
    </figure>

    <figure class="specimen specimen-with">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        With
      </figcaption>
      <LoadCard mode="skeleton" {delay} {run} />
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

  .reload {
    margin-left: auto;
  }

  @media (max-width: 520px) {
    .reload {
      margin-left: 0;
    }
  }
</style>
