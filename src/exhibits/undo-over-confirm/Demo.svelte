<script lang="ts">
  import NoteList from './NoteList.svelte';

  let confirmOpen = $state(false);
  let withoutBayEl: HTMLElement | undefined = $state();

  function refocusModal() {
    const dialog = withoutBayEl?.querySelector<HTMLElement>('[role="alertdialog"]');
    dialog?.scrollIntoView({ block: 'center' });
    dialog?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }

  $effect(() => {
    if (!confirmOpen || typeof document === 'undefined') return;
    const targets = document.querySelectorAll<HTMLElement>(
      '.skip, .pm-bar, .pm-notes, .pm-paddles',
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

<div class="exhibit-plinth">
  <div class="exhibit-pair">
    <figure
      class="specimen specimen-without"
      class:is-modal-host={confirmOpen}
      bind:this={withoutBayEl}
    >
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="specimen-art">
        <NoteList mode="confirm" idPrefix="notes-confirm" bind:modalOpen={confirmOpen} />
      </div>
    </figure>

    <figure class="specimen specimen-with" inert={confirmOpen}>
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        With
      </figcaption>
      <div class="specimen-art">
        <NoteList mode="undo" idPrefix="notes-undo" externalModalOpen={confirmOpen} />
      </div>
    </figure>
  </div>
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

  .is-modal-host {
    position: relative;
    z-index: 41;
  }
</style>
