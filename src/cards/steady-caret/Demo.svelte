<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import AmountField from './AmountField.svelte';
  import { PACE, RUNS, type RunId } from './amount';

  let showCaret = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let jumpField: AmountField | undefined = $state();
  let steadyField: AmountField | undefined = $state();
  let trayNote = $state('');

  let timer = 0;
  let running = false;

  function both(act: (field: AmountField) => void) {
    if (jumpField) act(jumpField);
    if (steadyField) act(steadyField);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((f) => f.release());
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function play(id: RunId) {
    halt();
    both((f) => f.reset());
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && pairEl?.contains(active)) active.blur();
    bringPairIntoView();

    const run = RUNS[id];
    const steps: { wait: number; act: () => void }[] = [
      { wait: PACE.start, act: () => both((f) => f.place(run.at)) },
      ...run.keys.map((key, i) => ({
        wait: i === 0 ? PACE.place : PACE.key,
        act: () => both((f) => f.press(key)),
      })),
      { wait: PACE.key, act: () => both((f) => f.finish(run.goal, run.done)) },
    ];

    running = true;
    trayNote = '';
    let index = 0;
    const next = () => {
      const step = steps[index++];
      if (!step) {
        running = false;
        return;
      }
      timer = window.setTimeout(() => {
        step.act();
        next();
      }, step.wait);
    };
    next();
  }

  function reset() {
    halt();
    both((f) => f.reset());
    trayNote = 'Both fields reset to 12,500.';
  }

  onDestroy(() => clearTimeout(timer));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <AmountField mode="jump" ontakeover={handOver} bind:this={jumpField} />
    </PairCard>
    <PairCard side="with" toggle="Show caret" bind:on={showCaret}>
      <AmountField mode="steady" showState={showCaret} ontakeover={handOver} bind:this={steadyField} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel">
    <p class="pm-tray-label" id="sc-runs-label">Do it for me</p>
    <ul class="pm-tray-list" aria-labelledby="sc-runs-label">
      <li>
        <button type="button" class="pm-chip" aria-label="Do it for me: change the 5 in 12,500 to a 7" onclick={() => play('fix')}>
          Fix the 5
        </button>
      </li>
      <li>
        <button
          type="button"
          class="pm-chip"
          aria-label="Do it for me: press Backspace just after the comma in 12,500"
          onclick={() => play('comma')}
        >
          Backspace after the comma
        </button>
      </li>
    </ul>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  .pm-pair {
    scroll-margin-top: var(--s-3);
  }
</style>
