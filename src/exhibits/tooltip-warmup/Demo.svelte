<script lang="ts">
  import Toolbar from './Toolbar.svelte';
  import { meta } from './meta';

  let showWarmup = $state(true);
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
      <Toolbar mode="fixed" />
    </figure>

    <figure class="specimen specimen-with">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        With
        <label class="switch">
          <input type="checkbox" role="switch" bind:checked={showWarmup} />
          <span class="switch-track" aria-hidden="true"></span>
          Show warmup
        </label>
      </figcaption>
      <Toolbar mode="warmup" showState={showWarmup} />
    </figure>
  </div>
</div>
