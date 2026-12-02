<script lang="ts">
  import LikeCard from './LikeCard.svelte';
  import { meta } from './meta';

  let delay = $state(1200);
  let fail = $state(false);

  const formattedDelay = $derived(delay === 0 ? 'None' : `${(delay / 1000).toFixed(1)} s`);
</script>

<div class="exhibit-plinth">
  {#if meta.tryPrompt}
    <p class="exhibit-try">{meta.tryPrompt}</p>
  {/if}

  <div class="controls" role="group" aria-label="Simulated network">
    <label class="control" for="net-delay">
      Network delay
      <input
        type="range"
        id="net-delay"
        min="0"
        max="3000"
        step="100"
        bind:value={delay}
        style:--p={delay / 3000}
        aria-valuetext={formattedDelay}
        aria-describedby="net-delay-value"
      />
      <output id="net-delay-value" for="net-delay">{formattedDelay}</output>
    </label>

    <label class="control control-check">
      <input type="checkbox" id="net-fail" bind:checked={fail} />
      Make requests fail
    </label>
  </div>

  <div class="exhibit-pair">
    <figure class="specimen specimen-without">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        Without
      </figcaption>
      <LikeCard mode="wait" {delay} {fail} />
    </figure>

    <figure class="specimen specimen-with">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        With
      </figcaption>
      <LikeCard mode="optimistic" {delay} {fail} />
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

  .control-check {
    cursor: pointer;
  }

  .control-check input {
    width: 18px;
    height: 18px;
    margin: 0;
    accent-color: var(--aim);
  }
</style>
