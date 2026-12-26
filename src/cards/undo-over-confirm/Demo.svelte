<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import NoteList from './NoteList.svelte';
</script>

<div class="pm-set">
  <Tray {play} label="Both lists" />

  <div class="pm-pair">
    <PairCard side="without">
      <NoteList mode="confirm" idPrefix="notes-confirm" />
    </PairCard>
    <PairCard side="with">
      <NoteList mode="undo" idPrefix="notes-undo" />
    </PairCard>
  </div>
</div>
