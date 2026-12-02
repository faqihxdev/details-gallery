<script lang="ts">
  import NoteList from './NoteList.svelte';
  import { meta } from './meta';

  let confirmOpen = $state(false);
</script>

<div class="exhibit-plinth">
  {#if meta.tryPrompt}
    <p class="exhibit-try">{meta.tryPrompt}</p>
  {/if}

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
