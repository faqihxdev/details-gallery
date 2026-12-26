<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Panel from './Panel.svelte';
  import { LOAD_CHOICES, loadMs, type LoadChoice } from './team';

  let showTiming = $state(true);
  let choice = $state<LoadChoice>('150');

  let drawn: number[] = [];

  /** A card's first random load takes as long as the other card's first, and so on, so the two compare. */
  const nextLoad = (nth: number) => (choice === 'random' ? (drawn[nth] ??= loadMs(choice)) : loadMs(choice));
</script>

<div class="pm-set">
  <Tray {play} before={() => void (drawn = [])} label="Simulated loading">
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
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      <Panel mode="instant" {nextLoad} />
    </PairCard>
    <PairCard side="with" toggle="Show timing" bind:on={showTiming}>
      <Panel mode="delayed" showState={showTiming} {nextLoad} />
    </PairCard>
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
    outline-offset: 3px;
  }

  @media (forced-colors: active) {
    .ds-choice:has(input:checked) {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
    }
  }

  @media (max-width: 619px) {
    .ds-choices {
      flex: 1 0 auto;
      flex-wrap: nowrap;
    }

    .ds-choices legend {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    .ds-choices .pm-tray-list {
      flex: 1 0 auto;
      flex-wrap: nowrap;
      gap: 3px;
    }

    .ds-choice {
      flex: 1 0 auto;
      justify-content: center;
      padding: 0 5px;
      font-size: var(--fs-micro);
    }
  }

  /* Forced colours adds a 1 px border on each chip; trim 1 px of side padding so all five choices still fit at 390 wide. */
  @media (forced-colors: active) and (max-width: 619px) {
    .ds-choice {
      padding: 0 4px;
    }
  }
</style>
