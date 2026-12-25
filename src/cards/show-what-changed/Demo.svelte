<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import Budget from './Budget.svelte';
  import { play } from './demo';
</script>

<div class="pm-set">
  <Tray {play} label="Both budgets" />

  <div class="pm-pair">
    <PairCard side="without">
      <Budget mode="silent" />
    </PairCard>
    <PairCard side="with">
      <Budget mode="marked" />
    </PairCard>
  </div>
</div>
