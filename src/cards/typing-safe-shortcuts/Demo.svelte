<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import MailApp from './MailApp.svelte';
  import { PACE, REPLY } from './shortcuts';

  let showState = $state(true);
  let shortcuts = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let anyApp: MailApp | undefined = $state();
  let safeApp: MailApp | undefined = $state();
  let trayNote = $state('');

  let timer = 0;
  let running = false;

  function both(run: (app: MailApp) => void) {
    if (anyApp) run(anyApp);
    if (safeApp) run(safeApp);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((app) => app.release());
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function typeForMe() {
    halt();
    both((app) => app.clear());
    bringPairIntoView();
    trayNote = `Typing ${REPLY} into both replies.`;

    const run = [...REPLY];
    let index = 0;
    running = true;
    const next = (wait: number) => {
      timer = window.setTimeout(() => {
        both((app) => app.press(run[index]));
        index += 1;
        if (index < run.length) return next(PACE.key);
        halt();
        both((app) => app.release());
        trayNote = `Without: ${anyApp?.result()} With: ${safeApp?.result()}`;
      }, wait);
    };
    next(PACE.start);
  }

  function reset() {
    halt();
    both((app) => app.clear());
    trayNote = 'Both inboxes reset.';
  }

  onDestroy(() => clearTimeout(timer));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <MailApp mode="any" {shortcuts} ontakeover={handOver} bind:this={anyApp} />
    </PairCard>
    <PairCard side="with" toggle="Show focus" bind:on={showState}>
      <MailApp mode="safe" {shortcuts} {showState} ontakeover={handOver} bind:this={safeApp} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={typeForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 5h11M2.5 8h11M2.5 11h6" />
      </svg>
      Type it for me
    </button>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={shortcuts} />
      Single-key shortcuts
    </label>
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
