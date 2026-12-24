<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import FilePanel from './FilePanel.svelte';

  const START = 0.5;

  let width = $state(START);
  let px = $state(0);
  let showEnd = $state(true);
  let trayNote = $state('');
  let end: FilePanel | undefined = $state();
  let middle: FilePanel | undefined = $state();

  /** Emptied first, so the same words said twice are read out twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  async function onWidth() {
    await tick();
    const [without, withIt] = await Promise.all([end?.reading(), middle?.reading()]);
    void say(`Without: ${without} With: ${withIt}`);
  }

  function reset() {
    width = START;
    end?.reset();
    middle?.reset();
    void say('Both panels reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <FilePanel mode="end" {width} bind:px bind:this={end} />
    </PairCard>
    <PairCard side="with" toggle="Show the end" bind:on={showEnd}>
      <FilePanel mode="middle" {width} {showEnd} bind:this={middle} />
    </PairCard>
  </div>

  <Tray {play} label="Both panels">
    <label class="pm-tray-field" for="mt-width">
      Panel width
      <input
        type="range"
        id="mt-width"
        min="0"
        max="1"
        step="0.02"
        bind:value={width}
        style={`--p:${width};`}
        aria-valuetext={`${px} px`}
        onchange={onWidth}
      />
      <output for="mt-width" aria-hidden="true">{px} px</output>
    </label>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>
</div>
