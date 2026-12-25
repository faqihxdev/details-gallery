<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import Reader from './Reader.svelte';

  let showPath = $state(true);
</script>

<div class="pm-set">
  <Tray {play} pointer="mouse" label="Both articles">
    <p class="pm-tray-label ph-keys">Try it with Tab and Escape too.</p>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      <Reader mode="enter" />
    </PairCard>
    <PairCard side="with" toggle="Show pointer path" bind:on={showPath}>
      <Reader mode="rest" {showPath} />
    </PairCard>
  </div>
</div>

<style>
  @media (hover: none) {
    .ph-keys {
      display: none;
    }
  }
</style>
