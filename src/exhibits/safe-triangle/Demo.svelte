<script lang="ts">
  import MenuStage from './MenuStage.svelte';

  let showAim = $state(true);
</script>

<div class="exhibit-plinth">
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
