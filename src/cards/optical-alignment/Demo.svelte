<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Album from './Album.svelte';

  let showLines = $state(true);
</script>

<div class="pm-set">
  <Tray {play} label="Both albums" />

  <div class="pm-pair">
    <PairCard side="without">
      <Album mode="box" {showLines} />
    </PairCard>
    <PairCard side="with" toggle="Show lines" bind:on={showLines}>
      <Album mode="eye" {showLines} />
    </PairCard>
  </div>
</div>
