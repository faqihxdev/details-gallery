<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import LeagueChart from './LeagueChart.svelte';
</script>

<div class="pm-set">
  <Tray {play} label="Both charts" />

  <div class="pm-pair">
    <PairCard side="without">
      <LeagueChart />
    </PairCard>
    <PairCard side="with">
      <LeagueChart quiet />
    </PairCard>
  </div>
</div>
