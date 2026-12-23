<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Timer from './Timer.svelte';

  /** Three seconds before the minutes need a second digit. */
  const LATE = (9 * 60 + 57) * 1000;

  let showWidths = $state(true);
  let plain: Timer | undefined = $state();
  let steady: Timer | undefined = $state();
  let plainRuns = $state(false);
  let steadyRuns = $state(false);
  let trayNote = $state('');

  const running = $derived(plainRuns || steadyRuns);

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function startBoth(from = 0) {
    trayNote = '';
    const now = performance.now();
    plain?.start(from, now);
    steady?.start(from, now);
  }

  function stopBoth() {
    const results = [
      plainRuns && `Without: ${plain?.stop()}`,
      steadyRuns && `With: ${steady?.stop()}`,
    ].filter(Boolean);
    void say(results.join(' '));
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <Timer mode="plain" bind:running={plainRuns} bind:this={plain} />
    </PairCard>
    <PairCard side="with" toggle="Show widths" bind:on={showWidths}>
      <Timer mode="steady" {showWidths} bind:running={steadyRuns} bind:this={steady} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both timers">
    <button type="button" class="pm-chip both" onclick={() => (running ? stopBoth() : startBoth())}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={running ? 'M4.5 4.5h7v7h-7Z' : 'M5.5 3.5 12 8l-6.5 4.5Z'} />
      </svg>
      {running ? 'Stop both' : 'Start both'}
    </button>
    <button type="button" class="pm-chip" onclick={() => startBoth(LATE)}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 4.75V8l2.25 1.5M13.5 8a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0Z" />
      </svg>
      Start both at 9:57
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  /* Start and Stop differ in width, and neither may push the chip beside it. */
  .both {
    min-width: 8.6em;
  }
</style>
