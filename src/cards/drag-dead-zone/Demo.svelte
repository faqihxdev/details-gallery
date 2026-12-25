<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import TileRow from './TileRow.svelte';

  let showZone = $state(true);
</script>

<div class="pm-set">
  <Tray {play} label="Both rows" />

  <div class="pm-pair">
    <PairCard side="without">
      <TileRow mode="instant" idPrefix="tiles-instant" />
    </PairCard>
    <PairCard side="with" toggle="Show dead zone" bind:on={showZone}>
      <TileRow mode="dead-zone" idPrefix="tiles-zone" {showZone} />
    </PairCard>
  </div>
</div>
