<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Today from './Today.svelte';
  import { SLOW, seconds } from './today';

  let slow = $state<number>(SLOW.initial);
  let fails = $state(false);
  let run = $state(0);
  let trayNote = $state('');

  const position = $derived((slow - SLOW.min) / (SLOW.max - SLOW.min));

  /** Emptied first, so the same words said twice are read out twice. */
  async function reload() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = fails
      ? `Both screens loading again. The slowest part fails after ${seconds(slow)}.`
      : `Both screens loading again. The slowest part takes ${seconds(slow)}.`;
  }
</script>

<div class="pm-set">
  <Tray {play} before={() => (fails = false)} label="Both screens">
    <label class="pm-tray-field" for="ready-slow">
      Slowest part
      <input
        type="range"
        id="ready-slow"
        min={SLOW.min}
        max={SLOW.max}
        step={SLOW.step}
        bind:value={slow}
        style:--p={position}
        aria-valuetext={seconds(slow)}
        onchange={reload}
      />
      <output for="ready-slow" aria-hidden="true">{seconds(slow)}</output>
    </label>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={fails} onchange={reload} />
      Make the slowest fail
    </label>
    <button type="button" class="pm-chip" onclick={reload}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reload both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Today mode="together" {slow} {fails} />
      {/key}
    </PairCard>
    <PairCard side="with">
      {#key run}
        <Today mode="each" {slow} {fails} />
      {/key}
    </PairCard>
  </div>
</div>
