<script lang="ts">
  import { onMount } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import CafePage from './CafePage.svelte';
  import { PACE, RUN } from './city';

  let showWheel = $state(true);
  let touch = $state(false);
  let pairEl: HTMLDivElement | undefined = $state();
  let greedyPage: CafePage | undefined = $state();
  let passivePage: CafePage | undefined = $state();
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

  function both(act: (page: CafePage) => void) {
    if (greedyPage) act(greedyPage);
    if (passivePage) act(passivePage);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((page) => page.release());
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  type Step = { wait: number; act: (page: CafePage) => void };

  const swipes = (): Step[] =>
    Array.from({ length: RUN.swipes }, (_, i): Step[] => [
      { wait: i === 0 ? PACE.point : PACE.swipe / 2, act: (page) => page.swipe() },
      { wait: PACE.swipe / 2, act: (page) => page.lift() },
    ]).flat();

  const notches = (): Step[] =>
    Array.from({ length: RUN.notches }, (_, i) => ({
      wait: i === 0 ? PACE.point : PACE.notch,
      act: (page: CafePage) => page.notch(),
    }));

  function scrollForMe() {
    halt();
    both((page) => page.reset());
    bringPairIntoView();
    note(
      touch
        ? 'Swiping up twice on the map in both.'
        : `Pointing at the map and scrolling down ${RUN.notches} notches in both.`,
    );

    const steps: Step[] = [
      { wait: PACE.start, act: (page) => page.point() },
      ...(touch ? swipes() : notches()),
      { wait: PACE.end, act: (page) => page.finish() },
    ];

    running = true;
    const next = () => {
      const step = steps.shift();
      if (!step) {
        running = false;
        return;
      }
      timer = window.setTimeout(() => {
        both(step.act);
        next();
      }, step.wait);
    };
    next();
  }

  function reset() {
    halt();
    both((page) => page.reset());
    note('Both pages reset.');
  }

  onMount(() => {
    const noHover = window.matchMedia('(hover: none)');
    const read = () => (touch = noHover.matches);
    read();
    noHover.addEventListener('change', read);
    return () => {
      noHover.removeEventListener('change', read);
      clearTimeout(timer);
      clearTimeout(noteTimer);
    };
  });
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <CafePage mode="greedy" ontakeover={handOver} bind:this={greedyPage} />
    </PairCard>
    <PairCard side="with" toggle={touch ? 'Show the finger' : 'Show the wheel'} bind:on={showWheel}>
      <CafePage mode="passive" showState={showWheel} ontakeover={handOver} bind:this={passivePage} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both pages">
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
