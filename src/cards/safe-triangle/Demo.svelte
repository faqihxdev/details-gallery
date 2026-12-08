<script lang="ts">
  import MenuStage from './MenuStage.svelte';

  let showAim = $state(true);
</script>

<div class="pm-set">
  <div class="pm-pair">
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        <MenuStage mode="naive" idPrefix="menu-naive" />
      </div>
    </figure>

    <figure class="pm-pair-card pm-with">
      <i class="pm-card-line" aria-hidden="true"></i>
      <i class="pm-foil-base" aria-hidden="true"></i>
      <i class="pm-foil-tex" aria-hidden="true"></i>
      <i class="pm-foil-glare" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        With
        <label class="pm-switch">
          <input type="checkbox" role="switch" bind:checked={showAim} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show the triangle
        </label>
      </figcaption>
      <div class="pm-window">
        <MenuStage mode="aim" {showAim} idPrefix="menu-aim" />
      </div>
    </figure>
  </div>
</div>
