<script lang="ts">
  import { onMount } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import { PERIODS } from './board';
  import StepBoard from './StepBoard.svelte';

  const SPEED = { min: 25, max: 100, step: 25, initial: 100 };

  let percent = $state(SPEED.initial);
  let showPath = $state(true);
  let cutBoard: StepBoard | undefined = $state();
  let slideBoard: StepBoard | undefined = $state();
  let trayNote = $state('');
  let noteTimer = 0;

  const speed = $derived(percent / 100);
  const formattedSpeed = $derived(`${speed}×`);
  const position = $derived((percent - SPEED.min) / (SPEED.max - SPEED.min));

  /** Sorts both lists the same way: by the next period that neither of them shows. */
  async function sortBoth() {
    const showing = [cutBoard?.shown(), slideBoard?.shown()];
    const at = PERIODS.findIndex(({ id }) => id === showing[1]);
    const next = [...PERIODS.slice(at), ...PERIODS.slice(0, at)].find(({ id }) => !showing.includes(id));
    if (!next) return;
    // Emptied first, so the same words said twice are read out twice.
    clearTimeout(noteTimer);
    trayNote = '';
    const [without, withText] = await Promise.all([cutBoard?.show(next.id, true), slideBoard?.show(next.id, true)]);
    noteTimer = window.setTimeout(() => (trayNote = `Without: ${without} With: ${withText}`), 60);
  }

  onMount(() => () => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <StepBoard mode="cut" {speed} bind:this={cutBoard} />
    </PairCard>
    <PairCard side="with" toggle="Show path" bind:on={showPath}>
      <StepBoard mode="slide" {speed} {showPath} bind:this={slideBoard} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both lists">
    <button type="button" class="pm-chip" onclick={sortBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M5 13V3M2.5 5.5 5 3l2.5 2.5M11 3v10M8.5 10.5 11 13l2.5-2.5" />
      </svg>
      Sort both
    </button>
    <label class="pm-tray-field" for="slide-speed">
      Speed
      <input
        type="range"
        id="slide-speed"
        min={SPEED.min}
        max={SPEED.max}
        step={SPEED.step}
        bind:value={percent}
        style:--p={position}
        aria-valuetext={`${formattedSpeed} speed`}
      />
      <output for="slide-speed" aria-hidden="true">{formattedSpeed}</output>
    </label>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>
