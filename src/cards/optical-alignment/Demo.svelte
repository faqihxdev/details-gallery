<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Player from './Player.svelte';

  let showLines = $state(true);
</script>

<div class="pm-set">
  <Tray {play} label="Both players">
    <label class="pm-switch">
      <input type="checkbox" role="switch" bind:checked={showLines} />
      <span class="pm-switch-track" aria-hidden="true"></span>
      Show lines
    </label>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      <Player mode="box" {showLines} />
    </PairCard>
    <PairCard side="with">
      <Player mode="eye" {showLines} />
    </PairCard>
  </div>
</div>
