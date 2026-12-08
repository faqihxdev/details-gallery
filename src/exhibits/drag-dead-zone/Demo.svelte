<script lang="ts">
  import TileTray from './TileTray.svelte';

  let showZone = $state(true);
</script>

<div class="exhibit-plinth">
  <div class="exhibit-pair">
    <figure class="specimen specimen-without">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="specimen-art">
        <TileTray mode="instant" idPrefix="tiles-instant" />
      </div>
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
      <div class="specimen-art">
        <TileTray mode="dead-zone" idPrefix="tiles-zone" {showZone} />
      </div>
    </figure>
  </div>
</div>
