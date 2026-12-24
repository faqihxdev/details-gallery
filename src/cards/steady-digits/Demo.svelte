<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Timer from './Timer.svelte';

  /** Three seconds before the minutes need a second digit. */
  const LATE = (9 * 60 + 57) * 1000;

  let showWidths = $state(true);
  let late = $state(false);

  const from = $derived(late ? LATE : 0);
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key from}
        <Timer mode="plain" {from} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show widths" bind:on={showWidths}>
      {#key from}
        <Timer mode="steady" {from} {showWidths} />
      {/key}
    </PairCard>
  </div>

  <Tray {play} label="Both timers">
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={late} />
      Start at 9:57
    </label>
  </Tray>
</div>
