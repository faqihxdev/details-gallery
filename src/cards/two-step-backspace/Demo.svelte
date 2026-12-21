<script lang="ts">
  import { onDestroy } from 'svelte';
  import ChipField from './ChipField.svelte';
  import { HELD_REPEATS, PACE, TYPED } from './recipients';

  let showState = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let atOnce: ChipField | undefined = $state();
  let twoStep: ChipField | undefined = $state();
  let trayNote = $state('');

  let timer = 0;
  let running = false;

  function both(act: (field: ChipField) => void) {
    if (atOnce) act(atOnce);
    if (twoStep) act(twoStep);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((field) => field.release());
    trayNote = '';
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  /** Types a partial name, then deletes it with one Backspace held a beat too long. */
  function deleteForMe() {
    halt();
    clearTimeout(noteTimer);
    both((field) => field.clear());
    bringPairIntoView();
    trayNote = `Typing ${TYPED} into both, then holding Backspace.`;

    const steps: { key: string; repeat: boolean; wait: number }[] = [
      ...[...TYPED].map((key, i) => ({ key, repeat: false, wait: i === 0 ? PACE.start : PACE.key })),
      { key: 'Backspace', repeat: false, wait: PACE.think },
      ...Array.from({ length: HELD_REPEATS }, () => ({ key: 'Backspace', repeat: true, wait: PACE.repeat })),
    ];
    let index = 0;
    running = true;
    const next = () => {
      timer = window.setTimeout(() => {
        const step = steps[index];
        both((field) => field.press(step.key, step.repeat));
        index += 1;
        if (index < steps.length) return next();
        halt();
        const said = [atOnce?.report(), twoStep?.report()].filter(Boolean).join(' ');
        both((field) => field.release());
        trayNote = `Typed ${TYPED} into both and held Backspace a moment too long. ${said}`;
      }, steps[index].wait);
    };
    next();
  }

  let noteTimer = 0;

  function reset() {
    halt();
    both((field) => field.clear());
    trayNote = 'Both cards reset.';
    // Cleared again, so a second Reset both is read out too.
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (trayNote = ''), 2000);
  }

  onDestroy(() => {
    clearTimeout(timer);
    clearTimeout(noteTimer);
  });
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        <ChipField mode="at-once" ontakeover={handOver} bind:this={atOnce} />
      </div>
    </figure>

    <figure class="pm-pair-card pm-with">
      <i class="pm-card-line" aria-hidden="true"></i>
      <i class="pm-foil-base" aria-hidden="true"></i>
      <i class="pm-foil-tex" aria-hidden="true"></i>
      <i class="pm-foil-glare" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        With
        <label class="pm-switch">
          <input type="checkbox" role="switch" bind:checked={showState} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show step
        </label>
      </figcaption>
      <div class="pm-window">
        <ChipField mode="two-step" {showState} ontakeover={handOver} bind:this={twoStep} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={deleteForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M5.6 3.5h7.4v9H5.6L2 8Z M7.4 6l3 4M10.4 6l-3 4" />
      </svg>
      Delete a name for me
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

<style>
  .pm-pair {
    scroll-margin-top: var(--s-3);
  }
</style>
