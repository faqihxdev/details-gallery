<script lang="ts">
  import { onMount } from 'svelte';
  import BookingForm from './BookingForm.svelte';
  import { PACE, RUN, fieldOf } from './booking';

  let showWheel = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let grabForm: BookingForm | undefined = $state();
  let scrollForm: BookingForm | undefined = $state();
  let trayNote = $state('');

  let timer = 0;
  let noteTimer = 0;
  let running = false;

  /** Empties the live region first, so the same words said twice are read out twice. */
  function note(text: string) {
    trayNote = '';
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (trayNote = text), 60);
  }

  function both(act: (form: BookingForm) => void) {
    if (grabForm) act(grabForm);
    if (scrollForm) act(scrollForm);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((form) => form.release());
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function scrollForMe() {
    halt();
    both((form) => form.reset());
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && pairEl?.contains(active)) active.blur();
    bringPairIntoView();
    const label = fieldOf(RUN.field).label;
    note(`Pointing at ${label}, which has focus, and scrolling down ${RUN.notches} notches in both.`);

    const steps: { wait: number; act: () => void }[] = [
      { wait: PACE.start, act: () => both((form) => form.point(RUN.field)) },
      ...Array.from({ length: RUN.notches }, (_, i) => ({
        wait: i === 0 ? PACE.point : PACE.notch,
        act: () => both((form) => form.notch()),
      })),
      { wait: PACE.end, act: () => both((form) => form.finish(RUN.notches)) },
    ];

    running = true;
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
    both((form) => form.reset());
    note('Both forms reset.');
  }

  onMount(() => () => {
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
        <BookingForm mode="grab" ontakeover={handOver} bind:this={grabForm} />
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
          <input type="checkbox" role="switch" bind:checked={showWheel} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show the wheel
        </label>
      </figcaption>
      <div class="pm-window">
        <BookingForm mode="scroll" showState={showWheel} ontakeover={handOver} bind:this={scrollForm} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both forms">
    <button type="button" class="pm-chip" onclick={scrollForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 2.5v8M4.8 7.6 8 10.8l3.2-3.2M4 13.5h8" />
      </svg>
      Scroll for me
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
