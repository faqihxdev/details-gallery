<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Inbox from './Inbox.svelte';

  let showMemory = $state(true);
</script>

<div class="pm-set">
  <Tray {play} label="Both inboxes" />

  <div class="pm-pair">
    <PairCard side="without">
      <Inbox mode="reset" />
    </PairCard>
    <PairCard side="with" toggle="Show memory" bind:on={showMemory}>
      <Inbox mode="remember" showState={showMemory} />
    </PairCard>
  </div>
</div>
