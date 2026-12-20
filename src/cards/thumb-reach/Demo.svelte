<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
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
  <div class="pm-pair">
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        {#key `${run}-${hand}`}
          <HeldPhone placement="top" {hand} />
        {/key}
      </div>
    </figure>

    <figure class="pm-pair-card pm-with">
      <i class="pm-card-line" aria-hidden="true"></i>
      <i class="pm-foil-base" aria-hidden="true"></i>
      <i class="pm-foil-tex" aria-hidden="true"></i>
      <i class="pm-foil-glare" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        With
        <label class="pm-switch">
          <input type="checkbox" role="switch" bind:checked={showZone} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show thumb zone
        </label>
      </figcaption>
      <div class="pm-window">
        {#key `${run}-${hand}`}
          <HeldPhone placement="bottom" {hand} {showZone} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel">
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
  </div>
</div>
