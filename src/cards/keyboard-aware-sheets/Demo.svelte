<script lang="ts">
  import { onDestroy } from 'svelte';
  import SheetPhone from './SheetPhone.svelte';
  import { PACE, SAMPLE } from './sheet';

  let showViewport = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let pinned: SheetPhone | undefined = $state();
  let riding: SheetPhone | undefined = $state();
  let trayNote = $state('');

  let timers: number[] = [];
  let running = false;

  function both(run: (phone: SheetPhone) => void) {
    if (pinned) run(pinned);
    if (riding) run(riding);
  }

  function halt() {
    for (const t of timers) clearTimeout(t);
    timers = [];
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((phone) => phone.release(true));
    trayNote = 'Stopped typing, so you can carry on.';
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  const at = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));

  /** Types into both with the keyboard up, then posts: With presses Post at once, Without has to close the keyboard first. */
  function typeForMe() {
    halt();
    both((phone) => phone.clear());
    bringPairIntoView();
    trayNote = 'Typing a comment into both, then posting it.';
    running = true;

    let t = PACE.start;
    at(t, () => both((phone) => phone.drive('open')));
    t += PACE.look;
    for (const ch of SAMPLE) {
      at(t, () => both((phone) => phone.drive(ch)));
      t += PACE.key;
    }
    t += PACE.look;
    at(t, () => riding?.drive('post'));
    at(t, () => pinned?.drive('close'));
    t += PACE.close;
    at(t, () => pinned?.drive('post'));
    t += PACE.post;
    at(t, () => {
      halt();
      both((phone) => phone.release());
      trayNote = 'Posted in both. Without had to close the keyboard to reach Post. With posted with the keyboard still open.';
    });
  }

  function reset() {
    halt();
    both((phone) => phone.clear());
    trayNote = 'Both phones reset.';
  }

  onDestroy(halt);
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
        <SheetPhone mode="pinned" ontakeover={handOver} bind:this={pinned} />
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
          <input type="checkbox" role="switch" bind:checked={showViewport} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show viewport
        </label>
      </figcaption>
      <div class="pm-window">
        <SheetPhone mode="riding" {showViewport} ontakeover={handOver} bind:this={riding} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={typeForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 5h11M2.5 8h11M2.5 11h6" />
      </svg>
      Type a comment for me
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
