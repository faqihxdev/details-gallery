<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import Inbox from './Inbox.svelte';
  import type { Pointer } from './mail';

  let pointer = $state<Pointer>('mouse');
  let run = $state(0);
  let trayNote = $state('');

  async function announce(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function pointWith(next: Pointer, event: MouseEvent) {
    if (next === pointer) return;
    pointer = next;
    playTactile(event.currentTarget as Element, 'select');
    void announce(
      next === 'touch'
        ? 'Pointing with a touch screen, which has no hover. In With, the buttons now show on every message.'
        : 'Pointing with a mouse. Both inboxes show a message’s buttons under the pointer.',
    );
  }

  function reset() {
    run += 1;
    void announce('Both inboxes reset.');
  }

  onMount(() => {
    if (matchMedia('(hover: none)').matches) pointer = 'touch';
  });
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
        {#key run}
          <Inbox reachable={false} {pointer} />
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
      </figcaption>
      <div class="pm-window">
        {#key run}
          <Inbox reachable={true} {pointer} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel">
    <p class="pm-tray-label ah-mouse-only" id="ah-point-label">Point with</p>
    <div
      class="pm-seg ah-mouse-only"
      role="group"
      aria-labelledby="ah-point-label"
      data-on={pointer === 'mouse' ? '1' : '2'}
    >
      <button type="button" aria-pressed={pointer === 'mouse'} onclick={(e) => pointWith('mouse', e)}>Mouse</button>
      <button type="button" aria-pressed={pointer === 'touch'} onclick={(e) => pointWith('touch', e)}>Touch screen</button>
      <span class="pm-seg-thumb" aria-hidden="true"></span>
    </div>
    <p class="pm-tray-label ah-touch-only">On a touch screen, which has no hover.</p>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  .ah-touch-only {
    display: none;
  }

  /* A real touch screen cannot hover, so there is no mouse to switch to. */
  @media (hover: none) {
    .ah-mouse-only {
      display: none;
    }

    .ah-touch-only {
      display: block;
    }
  }
</style>
