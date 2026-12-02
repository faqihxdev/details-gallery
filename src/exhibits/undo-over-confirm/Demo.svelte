<script lang="ts">
  import { onMount } from 'svelte';
  import NoteList from './NoteList.svelte';

  let confirmOpen = $state(false);
  let isMac = $state(false);

  const shortcut = $derived(isMac ? '⌘Z' : 'Ctrl+Z');

  onMount(() => {
    isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);
  });

  $effect(() => {
    if (!confirmOpen || typeof document === 'undefined') return;
    const targets = document.querySelectorAll<HTMLElement>(
      '.skip, .fn-exhibit-head, .exhibit-try, .fn-spec-section, .fn-paddles, .fn-colophon',
    );
    const previous = Array.from(targets, (el) => [el, el.inert] as const);
    for (const el of targets) el.inert = true;
    return () => {
      for (const [el, wasInert] of previous) el.inert = wasInert;
    };
  });
</script>

<div class="exhibit-plinth">
  <p class="exhibit-try exhibit-try-pointer">
    Delete notes on both sides; restore with Undo or {shortcut}.
  </p>
  <p class="exhibit-try exhibit-try-touch">
    Delete notes on both sides, then restore them with Undo.
  </p>

  <div class="exhibit-pair">
    <figure class="specimen specimen-without">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        Without
      </figcaption>
      <NoteList mode="confirm" idPrefix="notes-confirm" bind:modalOpen={confirmOpen} />
    </figure>

    <figure class="specimen specimen-with" inert={confirmOpen}>
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        With
      </figcaption>
      <NoteList mode="undo" idPrefix="notes-undo" externalModalOpen={confirmOpen} />
    </figure>
  </div>
</div>

<style>
  .exhibit-try-touch {
    display: none;
  }

  @media (hover: none) {
    .exhibit-try-pointer {
      display: none;
    }

    .exhibit-try-touch {
      display: block;
    }
  }
</style>
