<script lang="ts">
  import { onMount } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Article from './Article.svelte';
  import { PACE, RUN } from './months';

  let showEdge = $state(true);
  let touch = $state(false);
  let pairEl: HTMLDivElement | undefined = $state();
  let loose: Article | undefined = $state();
  let contained: Article | undefined = $state();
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

  function both(act: (article: Article) => void) {
    if (loose) act(loose);
    if (contained) act(contained);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((article) => article.release());
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  type Step = { wait: number; act: (article: Article) => void };

  const swipes = (count: number, first: number): Step[] =>
    Array.from({ length: count }, (_, i): Step[] => [
      { wait: i === 0 ? first : PACE.swipe / 2, act: (article) => article.swipe() },
      { wait: PACE.swipe / 2, act: (article) => article.lift() },
    ]).flat();

  const notches = (count: number, first: number): Step[] =>
    Array.from({ length: count }, (_, i) => ({
      wait: i === 0 ? first : PACE.notch,
      act: (article: Article) => article.notch(),
    }));

  function scrollForMe() {
    halt();
    both((article) => void article.reset());
    bringPairIntoView();
    note('Scrolling the months to the end in both, then scrolling on.');

    const steps: Step[] = [
      { wait: PACE.start, act: (article) => article.point() },
      ...(touch ? swipes(RUN.swipes, PACE.point) : notches(RUN.notches, PACE.point)),
      ...(touch ? swipes(RUN.moreSwipes, PACE.pause) : notches(RUN.more, PACE.pause)),
      { wait: PACE.end, act: (article) => article.release() },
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
    both((article) => void article.reset());
    note('Both articles reset.');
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
      <Article mode="loose" ontakeover={handOver} bind:this={loose} />
    </PairCard>
    <PairCard side="with" toggle="Show the edge" bind:on={showEdge}>
      <Article mode="contained" showState={showEdge} ontakeover={handOver} bind:this={contained} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both articles">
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
