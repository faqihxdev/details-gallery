<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import PostBox from './PostBox.svelte';
  import { UPLOAD_SECONDS } from './upload';

  let run = $state(0);
  let uploadS = $state<number>(UPLOAD_SECONDS.start);
  let failFirst = $state(false);
  let pairEl: HTMLDivElement | undefined = $state();
  let atPost: PostBox | undefined = $state();
  let atPick: PostBox | undefined = $state();
  let trayNote = $state('');
  /** Counts what ends the played post: a newer one, a reset, or a visitor's own press in either window. */
  let turn = 0;

  const filled = $derived((uploadS - UPLOAD_SECONDS.min) / (UPLOAD_SECONDS.max - UPLOAD_SECONDS.min));

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function stop() {
    turn += 1;
    atPost?.stop();
    atPick?.stop();
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  async function postBoth() {
    stop();
    const mine = turn;
    run += 1;
    void say('Adding the video and typing the same caption in both.');
    await tick();
    bringPairIntoView();
    const [without, withIt] = await Promise.all([atPost?.play(), atPick?.play()]);
    if (mine === turn && without && withIt) void say(`Both posted. Without: ${without} With: ${withIt}`);
  }

  function reset() {
    stop();
    run += 1;
    void say('Both cards reset.');
  }

  onDestroy(() => (turn += 1));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      {#key run}
        <PostBox mode="at-post" uploadMs={uploadS * 1000} {failFirst} ontake={stop} bind:this={atPost} />
      {/key}
    </PairCard>
    <PairCard side="with">
      {#key run}
        <PostBox mode="at-pick" uploadMs={uploadS * 1000} {failFirst} ontake={stop} bind:this={atPick} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Simulated upload">
    <label class="pm-tray-field" for="eu-time">
      Upload takes
      <input
        type="range"
        id="eu-time"
        min={UPLOAD_SECONDS.min}
        max={UPLOAD_SECONDS.max}
        step="1"
        bind:value={uploadS}
        style:--p={filled.toFixed(4)}
        aria-valuetext={`${uploadS} seconds`}
      />
      <output for="eu-time" aria-hidden="true">{uploadS} s</output>
    </label>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={failFirst} />
      Fail the first try
    </label>
    <button type="button" class="pm-chip" onclick={postBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 12.5v-9M4.2 7.2 8 3.4l3.8 3.8" />
      </svg>
      Post in both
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

  .pm-tray-field input[type='range'] {
    width: 132px;
  }

  @media (max-width: 520px) {
    .pm-tray-field input[type='range'] {
      width: 100%;
    }
  }
</style>
