<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Strip from './Strip.svelte';

  let showLines = $state(true);
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <Strip gives={false} />
    </PairCard>
    <PairCard side="with" toggle="Show resistance" bind:on={showLines}>
      <Strip gives={true} {showLines} />
    </PairCard>
  </div>

  <Tray {play} label="Both strips" />
</div>
