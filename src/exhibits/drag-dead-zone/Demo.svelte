<script lang="ts">
  import TileTray from './TileTray.svelte';
  import { meta } from './meta';

  let showZone = $state(true);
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
      <TileTray mode="instant" idPrefix="tiles-instant" />
    </figure>

    <figure class="specimen specimen-with">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        With
        <label class="switch">
          <input type="checkbox" role="switch" bind:checked={showZone} />
          <span class="switch-track" aria-hidden="true"></span>
          Show dead zone
        </label>
      </figcaption>
      <TileTray mode="dead-zone" idPrefix="tiles-zone" {showZone} />
    </figure>
  </div>
</div>
