<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import TaskList from './TaskList.svelte';

  let run = $state(0);
  let showState = $state(true);
  let atOnce: TaskList | undefined = $state();
  let held: TaskList | undefined = $state();
  let trayNote = $state('');
  /** Counts what ends the tray's clicks: a newer play, a reset, or a visitor's own press in either window. */
  let turn = 0;

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function stop() {
    turn += 1;
    atOnce?.stop();
    held?.stop();
  }

  async function tickBoth() {
    stop();
    const mine = turn;
    run += 1;
    trayNote = '';
    await tick();
    const [without, withText] = await Promise.all([atOnce?.play(), held?.play()]);
    if (mine === turn) void say(`Without: ${without} With: ${withText}`);
  }

  function reset() {
    stop();
    run += 1;
    void say('Both lists reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <TaskList mode="at-once" ontake={stop} bind:this={atOnce} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show state" bind:on={showState}>
      {#key run}
        <TaskList mode="held" {showState} ontake={stop} bind:this={held} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both lists">
    <button type="button" class="pm-chip" onclick={tickBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 5 4 6.5 6.8 3.4M2.5 11.2 4 12.7l2.8-3.1M9.5 5h4M9.5 11.2h4" />
      </svg>
      Tick two in both
    </button>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>
