<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import MenuStage from './MenuStage.svelte';

  let showAim = $state(true);
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <MenuStage mode="naive" idPrefix="menu-naive" />
    </PairCard>
    <PairCard side="with" toggle="Show the triangle" bind:on={showAim}>
      <MenuStage mode="aim" {showAim} idPrefix="menu-aim" />
    </PairCard>
  </div>

  <Tray {play} pointer="mouse" label="Both menus" />
</div>
