<script lang="ts">
  import TileRow from './TileRow.svelte';

  let showZone = $state(true);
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
        <TileRow mode="instant" idPrefix="tiles-instant" />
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
          <input type="checkbox" role="switch" bind:checked={showZone} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show dead zone
        </label>
      </figcaption>
      <div class="pm-window">
        <TileRow mode="dead-zone" idPrefix="tiles-zone" {showZone} />
      </div>
    </figure>
  </div>
</div>
