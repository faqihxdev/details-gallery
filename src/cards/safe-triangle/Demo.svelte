<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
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
</div>
