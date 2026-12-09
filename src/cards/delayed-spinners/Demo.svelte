<script lang="ts">
  import Panel from './Panel.svelte';
  import { LOAD_CHOICES, loadMs, type LoadChoice } from './team';

  let showTiming = $state(true);
  let choice = $state<LoadChoice>('150');
  let instantPanel: Panel | undefined = $state();
  let delayedPanel: Panel | undefined = $state();
  let instantBusy = $state(false);
  let delayedBusy = $state(false);

  const anyBusy = $derived(instantBusy || delayedBusy);
  const nextLoad = () => loadMs(choice);

  function loadBoth() {
    if (anyBusy) return;
    const ms = nextLoad();
    instantPanel?.load(ms);
    delayedPanel?.load(ms);
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        <Panel mode="instant" {nextLoad} bind:busy={instantBusy} bind:this={instantPanel} />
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
          <input type="checkbox" role="switch" bind:checked={showTiming} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show timing
        </label>
      </figcaption>
      <div class="pm-window">
        <Panel
          mode="delayed"
          showState={showTiming}
          {nextLoad}
          bind:busy={delayedBusy}
          bind:this={delayedPanel}
        />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Simulated loading">
    <fieldset class="ds-choices">
      <legend class="pm-tray-label">Load time</legend>
      <div class="pm-tray-list">
        {#each LOAD_CHOICES as option (option.id)}
          <label class="pm-chip ds-choice">
            <input type="radio" name="ds-load-time" value={option.id} bind:group={choice} />
            {option.label}
          </label>
        {/each}
      </div>
    </fieldset>

    <button
      type="button"
      class="pm-chip ds-both"
      aria-disabled={anyBusy ? 'true' : undefined}
      onclick={loadBoth}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Load both
    </button>
  </div>
</div>

<style>
  .ds-choices {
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
  .ds-choices legend {
    float: left;
    padding: 0;
  }

  .ds-choice {
    cursor: pointer;
    font-variant-numeric: tabular-nums;
  }

  .ds-choice input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
    pointer-events: none;
  }

  .ds-choice:has(input:checked) {
    background: var(--mat-raised);
    color: var(--mat-raised-ink);
    box-shadow: 0 1px 0 var(--mat-raised-edge);
  }

  .ds-choice:has(input:focus-visible) {
    outline: 2px solid var(--mat-focus);
    outline-offset: 2px;
  }

  .ds-both[aria-disabled='true'] {
    cursor: progress;
  }

  .ds-both[aria-disabled='true']:active {
    transform: none;
  }

  @media (max-width: 520px) {
    .ds-choices {
      flex-direction: column;
      align-items: stretch;
      gap: var(--s-2);
    }

    .ds-choices legend {
      float: none;
      margin-bottom: var(--s-2);
    }

    .ds-choice {
      flex: 1 1 auto;
      justify-content: center;
    }

    .ds-both {
      justify-content: center;
    }
  }
</style>
