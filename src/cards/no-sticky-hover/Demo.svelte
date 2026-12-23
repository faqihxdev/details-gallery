<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import PairCard from '../../components/PairCard.svelte';
  import PostPhone from './PostPhone.svelte';
  import type { Pointer } from './pointer';

  let pointer = $state<Pointer>('finger');
  let showHover = $state(true);
  let run = $state(0);
  let trayNote = $state('');

  let sticky: PostPhone | undefined = $state();
  let guarded: PostPhone | undefined = $state();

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
      next === 'mouse'
        ? 'Pointing with a mouse, which can hover. Both phones light the button under it.'
        : 'Pointing with a finger. A tapped button stays lit in Without.',
    );
  }

  async function tapBoth() {
    if (!sticky || !guarded) return;
    // The drawn finger is a finger, so the phones stop answering to the mouse.
    if (pointer === 'mouse') {
      pointer = 'finger';
      await tick();
    }
    const [plain, quick] = await Promise.all([sticky.tap('share'), guarded.tap('share')]);
    if (plain && quick) void announce(`Without: ${plain} With: ${quick}`);
  }

  function stopPlay() {
    sticky?.stopPlay();
    guarded?.stopPlay();
  }

  function reset() {
    run += 1;
    void announce('Both phones reset.');
  }

  onMount(() => {
    if (matchMedia('(hover: none)').matches) pointer = 'touch';
  });
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <PostPhone bind:this={sticky} guarded={false} {pointer} ontakeover={stopPlay} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show :hover" bind:on={showHover}>
      {#key run}
        <PostPhone bind:this={guarded} guarded={true} {pointer} {showHover} ontakeover={stopPlay} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel">
    <p class="pm-tray-label nh-mouse-only" id="nh-point-label">Point with</p>
    <div
      class="pm-seg nh-mouse-only"
      role="group"
      aria-labelledby="nh-point-label"
      data-on={pointer === 'mouse' ? '2' : '1'}
    >
      <button type="button" aria-pressed={pointer !== 'mouse'} onclick={(e) => pointWith('finger', e)}>Finger</button>
      <button type="button" aria-pressed={pointer === 'mouse'} onclick={(e) => pointWith('mouse', e)}>Mouse</button>
      <span class="pm-seg-thumb" aria-hidden="true"></span>
    </div>
    <button type="button" class="pm-chip" onclick={tapBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 10V2.4M5.2 5.1 8 2.4l2.8 2.7M4.9 7.4H3.4v6.1h9.2V7.4h-1.5" />
      </svg>
      Tap Share in both
    </button>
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
  /* A real touch screen cannot hover, so there is no mouse to switch to. */
  @media (hover: none) {
    .nh-mouse-only {
      display: none;
    }
  }
</style>
