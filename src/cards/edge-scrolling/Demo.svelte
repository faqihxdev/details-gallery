<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import SlideList from './SlideList.svelte';

  let showZones = $state(true);
  let run = $state(0);
  let trayNote = $state('');
  let plainEl: HTMLElement | undefined = $state();
  let edgeEl: HTMLElement | undefined = $state();
  let plainList: SlideList | undefined = $state();
  let edgeList: SlideList | undefined = $state();

  /** Goes up whenever a run starts or stops, so one that was overtaken goes no further. */
  let turn = 0;

  function halt() {
    turn += 1;
    plainList?.release();
    edgeList?.release();
  }

  function bringIntoView(card: HTMLElement) {
    const box = card.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  async function fresh(note: string) {
    halt();
    run += 1;
    trayNote = '';
    await tick();
    trayNote = note;
  }

  async function carry() {
    await fresh('Carrying Thank you to the bottom edge of both lists.');
    const mine = turn;
    if (!plainEl || !edgeEl) return;
    bringIntoView(plainEl);
    if (plainEl.offsetTop === edgeEl.offsetTop) {
      await Promise.all([plainList?.run(), edgeList?.run()]);
      return;
    }
    // Stacked on a phone, the cards take turns, each while it is on screen.
    await plainList?.run();
    if (mine !== turn) return;
    bringIntoView(edgeEl);
    await edgeList?.run();
  }

  onDestroy(() => (turn += 1));
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without" bind:el={plainEl}>
      {#key run}
        <SlideList mode="still" idPrefix="es-still" ontakeover={halt} bind:this={plainList} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show the edges" bind:on={showZones} bind:el={edgeEl}>
      {#key run}
        <SlideList mode="edges" idPrefix="es-edges" {showZones} ontakeover={halt} bind:this={edgeList} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both lists">
    <button type="button" class="pm-chip" onclick={carry}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
      </svg>
      Carry it to the edge
    </button>
    <button type="button" class="pm-chip" onclick={() => fresh('Both lists reset.')}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  .pm-pair :global(.pm-pair-card) {
    scroll-margin-top: var(--s-3);
  }
</style>
