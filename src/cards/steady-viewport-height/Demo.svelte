<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import BrowserPhone from './BrowserPhone.svelte';

  let showHeight = $state(true);
  let large: BrowserPhone | undefined = $state();
  let small: BrowserPhone | undefined = $state();
  let trayNote = $state('');

  async function announce(text: string) {
    trayNote = '';
    await tick();
    trayNote = text;
  }

  function scrollBoth() {
    large?.scrollALittle();
    small?.scrollALittle();
    void announce('Both pages scrolled a little and the toolbars slid away. All of Buy ticket shows in both.');
  }

  function putBack() {
    large?.reset();
    small?.reset();
    void announce('Both pages are back at the top with the toolbars showing.');
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <BrowserPhone unit="vh" bind:this={large} />
    </PairCard>
    <PairCard side="with" toggle="Show height" bind:on={showHeight}>
      <BrowserPhone unit="svh" {showHeight} bind:this={small} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={scrollBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 3v10M4 9l4 4 4-4" />
      </svg>
      Scroll both a little
    </button>
    <button type="button" class="pm-chip" onclick={putBack}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Put the toolbars back
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>
