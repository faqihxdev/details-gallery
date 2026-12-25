<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import DayColumn from './DayColumn.svelte';
  import { play } from './demo';

  let showPull = $state(true);
</script>

<div class="pm-set">
  <Tray {play} label="Both calendars" />

  <div class="pm-pair">
    <PairCard side="without">
      <DayColumn snaps={false} />
    </PairCard>
    <PairCard side="with" toggle="Show the pull" bind:on={showPull}>
      <DayColumn snaps {showPull} />
    </PairCard>
  </div>
</div>
