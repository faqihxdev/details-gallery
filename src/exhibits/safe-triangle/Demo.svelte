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
      <div class="specimen-art">
        <MenuStage mode="naive" idPrefix="menu-naive" />
      </div>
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
      <div class="specimen-art">
        <MenuStage mode="aim" {showAim} idPrefix="menu-aim" />
      </div>
    </figure>
  </div>
</div>
