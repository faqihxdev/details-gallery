<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import IconBar from './IconBar.svelte';

  let showPads = $state(true);
</script>

<div class="pm-set">
  <Tray {play} label="Both toolbars" />

  <div class="pm-pair">
    <PairCard side="without">
      <IconBar mode="tight" />
    </PairCard>
    <PairCard side="with" toggle="Show hit areas" bind:on={showPads}>
      <IconBar mode="padded" {showPads} />
    </PairCard>
  </div>
</div>
