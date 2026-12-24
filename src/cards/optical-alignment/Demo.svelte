<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Album from './Album.svelte';

  const SIZE = { min: 48, max: 112, step: 8 };

  let size = $state(96);
  let showMeasures = $state(true);
  let box: Album | undefined = $state();
  let eye: Album | undefined = $state();
  let trayNote = $state('');

  const position = $derived((size - SIZE.min) / (SIZE.max - SIZE.min));

  function onInput() {
    box?.forget();
    eye?.forget();
  }

  async function onSize() {
    trayNote = '';
    await tick();
    trayNote = `Without: ${box?.atSize()} With: ${eye?.atSize()}`;
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <Album mode="box" {size} {showMeasures} bind:this={box} />
    </PairCard>
    <PairCard side="with" toggle="Show measures" bind:on={showMeasures}>
      <Album mode="eye" {size} {showMeasures} bind:this={eye} />
    </PairCard>
  </div>

  <Tray {play} label="Both albums">
    <label class="pm-tray-field" for="oa-size">
      Play button
      <input
        type="range"
        id="oa-size"
        min={SIZE.min}
        max={SIZE.max}
        step={SIZE.step}
        bind:value={size}
        style:--p={position}
        aria-valuetext={`${size} px`}
        oninput={onInput}
        onchange={onSize}
      />
      <output for="oa-size" aria-hidden="true">{size} px</output>
    </label>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>
</div>
