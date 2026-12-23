<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Page from './Page.svelte';
  import { ARRIVAL, FONT_FACES, KINDS, type Kind } from './fonts';

  let kind = $state<Kind>('serif');
  let delay = $state(ARRIVAL.initial);
  let pairEl: HTMLDivElement | undefined = $state();
  let raw: Page | undefined = $state();
  let sized: Page | undefined = $state();
  let trayNote = $state('');
  let noteTimer = 0;

  const formattedDelay = $derived(`${(delay / 1000).toFixed(1)} s`);
  const position = $derived((delay - ARRIVAL.min) / (ARRIVAL.max - ARRIVAL.min));

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  async function reloadBoth() {
    clearTimeout(noteTimer);
    trayNote = '';
    const [without, withIt] = await Promise.all([raw?.open(), sized?.open()]);
    // A card that was opened again meanwhile gives nothing back here, and speaks for itself.
    const note = [without && `Without: ${without}`, withIt && `With: ${withIt}`].filter(Boolean).join(' ');
    if (note) noteTimer = window.setTimeout(() => (trayNote = note), 60);
  }

  async function changeKind() {
    await tick();
    pressReload();
  }

  function pressReload() {
    bringPairIntoView();
    void reloadBoth();
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<svelte:element this={'style'}>{FONT_FACES}</svelte:element>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <Page mode="raw" {kind} {delay} bind:this={raw} />
    </PairCard>
    <PairCard side="with">
      <Page mode="sized" {kind} {delay} bind:this={sized} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Simulated font loading">
    <fieldset class="mf-choices">
      <legend class="pm-tray-label">Stand-in</legend>
      <div class="pm-tray-list">
        {#each KINDS as option (option.id)}
          <label class="pm-chip mf-choice">
            <input type="radio" name="mf-kind" value={option.id} bind:group={kind} onchange={changeKind} />
            {option.label}
          </label>
        {/each}
      </div>
    </fieldset>

    <label class="pm-tray-field" for="mf-arrival">
      Font takes
      <input
        type="range"
        id="mf-arrival"
        min={ARRIVAL.min}
        max={ARRIVAL.max}
        step={ARRIVAL.step}
        bind:value={delay}
        style:--p={position}
        aria-valuetext={formattedDelay}
      />
      <output for="mf-arrival" aria-hidden="true">{formattedDelay}</output>
    </label>

    <button type="button" class="pm-chip" onclick={pressReload}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reload both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  .pm-pair {
    scroll-margin-top: var(--s-3);
  }

  .mf-choices {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px var(--s-3);
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  /* A legend will not sit in a row with its fieldset's other children, so it is floated into one. */
  .mf-choices legend {
    float: left;
    padding: 0;
  }

  .mf-choice {
    cursor: pointer;
  }

  .mf-choice input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
    pointer-events: none;
  }

  .mf-choice:has(input:checked) {
    background: var(--mat-raised);
    color: var(--mat-raised-ink);
    box-shadow: 0 1px 0 var(--mat-raised-edge);
  }

  .mf-choice:has(input:focus-visible) {
    outline: 2px solid var(--mat-focus);
    outline-offset: 2px;
  }

  @media (max-width: 520px) {
    .mf-choices .pm-tray-list {
      flex: 1 1 auto;
    }

    .mf-choice {
      flex: 1 1 auto;
      justify-content: center;
    }
  }
</style>
