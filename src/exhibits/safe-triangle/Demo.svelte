<script lang="ts">
  import MenuStage from './MenuStage.svelte';
  import { meta } from './meta';

  let showAim = $state(true);
</script>

<div class="exhibit-plinth">
  {#if meta.tryPrompt}
    <p class="exhibit-try exhibit-try-pointer">{meta.tryPrompt}</p>
    <p class="exhibit-try exhibit-try-touch">Press Replay path on both sides to see the diagonal sweep.</p>
  {/if}

  <div class="exhibit-pair">
    <figure class="specimen specimen-without">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        Without
      </figcaption>
      <MenuStage mode="naive" idPrefix="menu-naive" />
    </figure>

    <figure class="specimen specimen-with">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        With
        <label class="switch">
          <input type="checkbox" role="switch" bind:checked={showAim} />
          <span class="switch-track" aria-hidden="true"></span>
          Show the triangle
        </label>
      </figcaption>
      <MenuStage mode="aim" {showAim} idPrefix="menu-aim" />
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
