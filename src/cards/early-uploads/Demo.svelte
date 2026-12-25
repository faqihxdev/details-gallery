<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import PostBox from './PostBox.svelte';
  import { UPLOAD_SECONDS } from './upload';

  let run = $state(0);
  let uploadS = $state<number>(UPLOAD_SECONDS.start);
  let failFirst = $state(false);
  let trayNote = $state('');

  const filled = $derived((uploadS - UPLOAD_SECONDS.min) / (UPLOAD_SECONDS.max - UPLOAD_SECONDS.min));

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function reset() {
    run += 1;
    void say('Both cards reset.');
  }
</script>

<div class="pm-set">
  <Tray {play} label="Simulated upload">
    <label class="pm-tray-field" for="eu-time">
      Upload takes
      <input
        type="range"
        id="eu-time"
        min={UPLOAD_SECONDS.min}
        max={UPLOAD_SECONDS.max}
        step="1"
        bind:value={uploadS}
        style:--p={filled.toFixed(4)}
        aria-valuetext={`${uploadS} seconds`}
      />
      <output for="eu-time" aria-hidden="true">{uploadS} s</output>
    </label>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={failFirst} />
      Fail the first try
    </label>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <PostBox mode="at-post" uploadMs={uploadS * 1000} {failFirst} />
      {/key}
    </PairCard>
    <PairCard side="with">
      {#key run}
        <PostBox mode="at-pick" uploadMs={uploadS * 1000} {failFirst} />
      {/key}
    </PairCard>
  </div>
</div>

<style>
  .pm-tray-field input[type='range'] {
    width: 132px;
  }

  @media (max-width: 520px) {
    .pm-tray-field input[type='range'] {
      width: 100%;
    }
  }
</style>
