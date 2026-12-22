<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Chat from './Chat.svelte';
  import { SAMPLES } from './strings';

  let showBreaks = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let plain: Chat | undefined = $state();
  let wrapped: Chat | undefined = $state();
  let trayNote = $state('');
  let noteTimer = 0;

  /** Read out even when the words are the same as last time. */
  function say(text: string) {
    clearTimeout(noteTimer);
    trayNote = '';
    noteTimer = window.setTimeout(() => (trayNote = text), 60);
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  async function sendToBoth({ said, text }: (typeof SAMPLES)[number]) {
    const [without, withIt] = await Promise.all([plain?.post(text), wrapped?.post(text)]);
    bringPairIntoView();
    say(`Sent ${said} to both. Without: ${without} With: ${withIt}`);
  }

  function reset() {
    plain?.clear();
    wrapped?.clear();
    say('Both chats reset.');
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <Chat mode="plain" bind:this={plain} />
    </PairCard>
    <PairCard side="with" toggle="Show breaks" bind:on={showBreaks}>
      <Chat mode="wrapped" {showBreaks} bind:this={wrapped} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel">
    <p class="pm-tray-label" id="wl-samples">Send to both</p>
    <ul class="pm-tray-list" aria-labelledby="wl-samples">
      {#each SAMPLES as sample (sample.label)}
        <li>
          <button type="button" class="pm-chip" onclick={() => sendToBoth(sample)}>{sample.label}</button>
        </li>
      {/each}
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
