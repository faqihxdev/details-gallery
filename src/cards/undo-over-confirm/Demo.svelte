<script lang="ts">
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
  import NoteList from './NoteList.svelte';

  let confirmOpen = $state(false);
  let withoutEl: HTMLElement | undefined = $state();

  function refocusModal() {
    const dialog = withoutEl?.querySelector<HTMLElement>('[role="alertdialog"]');
    dialog?.scrollIntoView({ block: 'center' });
    dialog?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }

  $effect(() => {
    if (!confirmOpen || typeof document === 'undefined') return;
    const targets = document.querySelectorAll<HTMLElement>(
      '.skip, .pm-bar, .pm-notes, .pm-tray',
    );
    const previous = Array.from(targets, (el) => [el, el.inert] as const);
    for (const el of targets) el.inert = true;
    return () => {
      for (const [el, wasInert] of previous) el.inert = wasInert;
    };
  });
</script>

{#if confirmOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="confirm-veil" aria-hidden="true" onclick={refocusModal}></div>
{/if}

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without" class={{ 'is-modal-host': confirmOpen }} bind:el={withoutEl}>
      <NoteList mode="confirm" idPrefix="notes-confirm" bind:modalOpen={confirmOpen} />
    </PairCard>
    <PairCard side="with" inert={confirmOpen}>
      <NoteList mode="undo" idPrefix="notes-undo" externalModalOpen={confirmOpen} />
    </PairCard>
  </div>

  <Tray {play} label="Both lists" />
</div>

<style>
  .confirm-veil {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: rgba(6, 11, 10, 0.56);
    -webkit-backdrop-filter: blur(1.5px);
    backdrop-filter: blur(1.5px);
  }

  .pm-pair > :global(.is-modal-host) {
    position: relative;
    z-index: 41;
  }
</style>
