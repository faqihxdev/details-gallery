<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import PhoneForm from './PhoneForm.svelte';
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <PhoneForm mode="strict" />
    </PairCard>
    <PairCard side="with">
      <PhoneForm mode="good" />
    </PairCard>
  </div>

  <Tray {play} label="Both forms" />
</div>
