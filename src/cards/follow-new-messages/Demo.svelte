<script lang="ts">
  import { tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Chat from './Chat.svelte';

  let run = $state(0);
  let paused = $state(false);
  let showState = $state(true);
  /** The chat last scrolled up in. Only that one gets messages by itself, so the other does not talk over it. */
  let reading = $state<'without' | 'with'>();
  let always: Chat | undefined = $state();
  let reader: Chat | undefined = $state();
  let trayNote = $state('');

  function addToBoth() {
    trayNote = '';
    always?.add();
    reader?.add();
  }

  async function reset() {
    run += 1;
    trayNote = '';
    await tick();
    trayNote = 'Both chats reset.';
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      {#key run}
        <Chat mode="always" paused={paused || reading === 'with'} onleave={() => (reading = 'without')} bind:this={always} />
      {/key}
    </PairCard>
    <PairCard side="with" toggle="Show state" bind:on={showState}>
      {#key run}
        <Chat mode="reader" paused={paused || reading === 'without'} {showState} onleave={() => (reading = 'with')} bind:this={reader} />
      {/key}
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both chats">
    <button type="button" class="pm-chip" onclick={addToBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 3.5h11V11h-6l-3 2.5V11h-2ZM8 5.25v4M6 7.25h4" />
      </svg>
      Add a message to both
    </button>
    <label class="pm-tray-field pm-tray-check">
      <input type="checkbox" bind:checked={paused} />
      Pause messages
    </label>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>
