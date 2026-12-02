<script lang="ts">
  import IconTray from './IconTray.svelte';
  import { meta } from './meta';

  let showPads = $state(true);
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
      <IconTray mode="tight" />
    </figure>

    <figure class="specimen specimen-with">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        With
        <label class="switch">
          <input type="checkbox" role="switch" bind:checked={showPads} />
          <span class="switch-track" aria-hidden="true"></span>
          Show hit areas
        </label>
      </figcaption>
      <IconTray mode="padded" {showPads} />
    </figure>
  </div>
</div>
