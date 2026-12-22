<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Browser from './Browser.svelte';
  import { SAMPLE, nameOf } from './walks';

  let run = $state(0);
  let pageOnly: Browser | undefined = $state();
  let inAddress: Browser | undefined = $state();
  let trayNote = $state('');

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function setBoth() {
    pageOnly?.set(SAMPLE);
    inAddress?.set(SAMPLE);
    void say(`Both lists set to ${nameOf(SAMPLE)}.`);
  }

  function reloadBoth() {
    const without = pageOnly?.reload() ?? '';
    const withText = inAddress?.reload() ?? '';
    void say(`Without: ${without} With: ${withText}`);
  }

  function reset() {
    run += 1;
    void say('Both browsers reset.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Browser mode="page" bind:this={pageOnly} />
      {/key}
    </PairCard>
    <PairCard side="with">
      {#key run}
        <Browser mode="address" bind:this={inAddress} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both browsers">
    <button type="button" class="pm-chip" onclick={setBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 4.5h11M4.5 8h7M6.5 11.5h3" />
      </svg>
      Set both to {nameOf(SAMPLE)}
    </button>
    <button type="button" class="pm-chip" onclick={reloadBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reload both
    </button>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>
