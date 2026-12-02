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
      />
      <output for="net-delay" aria-hidden="true">{formattedDelay}</output>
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

  .control output {
    min-width: 3.2em;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }

  .control-check {
    gap: 10px;
    min-height: 44px;
    margin-block: -6px;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .control-check input {
    -webkit-appearance: none;
    appearance: none;
    position: relative;
    flex: none;
    width: 22px;
    height: 22px;
    margin: 0;
    border-radius: 7px;
    background: var(--fn-well-bg);
    box-shadow:
      inset 0 0 0 1.5px hsl(var(--fn-shadow-hue) / 0.5),
      inset 0 3px 4px hsl(var(--fn-shadow-hue) / 0.22),
      0 1px 0 rgb(255 255 255 / 0.95);
    cursor: pointer;
  }

  .control-check input::before {
    content: '';
    position: absolute;
    inset: 2px;
    border-radius: 5px;
    background: linear-gradient(180deg, #d64c41 0%, #b3261e 58%, #9a1f18 100%);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.34),
      inset 0 -1px 0 rgb(80 10 6 / 0.4),
      0 1px 1.5px rgb(60 8 4 / 0.5);
    opacity: 0;
    transform: scale(0.5);
    transition:
      transform 360ms var(--fn-spring-pop),
      opacity 90ms ease;
  }

  .control-check input::after {
    content: '';
    position: absolute;
    inset: 0;
    background: center / 12px 12px no-repeat
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 14'%3E%3Cpath d='M3 7.3 5.7 10 11 4.4' fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    opacity: 0;
    transform: scale(0.5);
    transition:
      transform 360ms var(--fn-spring-pop),
      opacity 90ms ease;
  }

  .control-check input:checked {
    box-shadow:
      inset 0 0 0 1.5px rgb(110 20 14 / 0.7),
      inset 0 3px 4px hsl(var(--fn-shadow-hue) / 0.22),
      0 1px 0 rgb(255 255 255 / 0.95);
  }

  .control-check input:checked::before,
  .control-check input:checked::after {
    opacity: 1;
    transform: scale(1);
  }

  .control-check:active input::before {
    transform: scale(0.9);
  }

  .control-check input:focus-visible {
    outline: 2px solid var(--aim);
    outline-offset: 3px;
  }
</style>
