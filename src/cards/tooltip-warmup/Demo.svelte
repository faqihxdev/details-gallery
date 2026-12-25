<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Toolbar from './Toolbar.svelte';

  let showWarmup = $state(true);
</script>

<div class="pm-set">
  <Tray {play} pointer="mouse" label="Both toolbars" />

  <div class="pm-pair">
    <PairCard side="without">
      <Toolbar mode="fixed" />
    </PairCard>
    <PairCard side="with" toggle="Show warmup" bind:on={showWarmup}>
      <Toolbar mode="warmup" showState={showWarmup} />
    </PairCard>
  </div>
</div>
