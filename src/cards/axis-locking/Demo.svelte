<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import ChatList from './ChatList.svelte';
  import type { Stroke } from './chats';

  const SLANT = { min: 10, max: 40, step: 5 };

  let showLock = $state(true);
  let slant = $state(25);
  let run = $state(0);
  let playing = $state(false);
  let trayNote = $state('');

  let without: ChatList | undefined = $state();
  let withLock: ChatList | undefined = $state();

  async function announce(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  async function play(stroke: Stroke) {
    if (playing || !without || !withLock) return;
    playing = true;
    const [plain, locked] = await Promise.all([without.play(stroke, slant), withLock.play(stroke, slant)]);
    playing = false;
    if (plain && locked) void announce(`Without: ${plain} With: ${locked}`);
  }

  function reset() {
    run += 1;
    void announce('Both lists reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <ChatList bind:this={without} locks={false} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show lock" bind:on={showLock}>
      {#key run}
        <ChatList bind:this={withLock} locks={true} {showLock} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel">
    <label class="pm-tray-field" for="al-slant">
      Slant
      <input
        type="range"
        id="al-slant"
        min={SLANT.min}
        max={SLANT.max}
        step={SLANT.step}
        bind:value={slant}
        style:--p={(slant - SLANT.min) / (SLANT.max - SLANT.min)}
        aria-valuetext={`${slant} degrees`}
      />
      <output for="al-slant" aria-hidden="true">{slant}°</output>
    </label>
    <div class="al-plays">
      <button type="button" class="pm-chip" aria-disabled={playing} onclick={() => play('scroll')}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13.5v-11M4.5 6 8 2.5 11.5 6" /></svg>
        Play a scroll
      </button>
      <button type="button" class="pm-chip" aria-disabled={playing} onclick={() => play('swipe')}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 8h-11M6 4.5 2.5 8 6 11.5" /></svg>
        Play a swipe
      </button>
    </div>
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
  .al-plays {
    display: flex;
    gap: var(--s-2);
  }

  @media (max-width: 520px) {
    .al-plays .pm-chip {
      flex: 1;
      justify-content: center;
    }
  }
</style>
