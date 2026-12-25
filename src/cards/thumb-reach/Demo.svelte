<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import HeldPhone from './HeldPhone.svelte';
  import type { Hand } from './grip';

  let showZone = $state(true);
  let hand = $state<Hand>('right');
  let run = $state(0);
  let trayNote = $state('');

  async function announce(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function hold(next: Hand, event: MouseEvent) {
    if (next === hand) return;
    hand = next;
    playTactile(event.currentTarget as Element, 'select');
    void announce(
      next === 'left'
        ? 'Held in the left hand. In With, New moved to the bottom left.'
        : 'Held in the right hand. In With, New moved to the bottom right.',
    );
  }

  function reset() {
    run += 1;
    void announce('Both phones reset.');
  }
</script>

<div class="pm-set">
  <Tray {play} pointer="drawn" label="Both phones">
    <p class="pm-tray-label" id="tr-hold-label">Hold in</p>
    <div class="pm-seg" role="group" aria-labelledby="tr-hold-label" data-on={hand === 'right' ? '1' : '2'}>
      <button type="button" aria-pressed={hand === 'right'} onclick={(e) => hold('right', e)}>Right hand</button>
      <button type="button" aria-pressed={hand === 'left'} onclick={(e) => hold('left', e)}>Left hand</button>
      <span class="pm-seg-thumb" aria-hidden="true"></span>
    </div>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      {#key `${run}-${hand}`}
        <HeldPhone placement="top" {hand} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show thumb zone" bind:on={showZone}>
      {#key `${run}-${hand}`}
        <HeldPhone placement="bottom" {hand} {showZone} />
      {/key}
    </PairCard>
  </div>
</div>
