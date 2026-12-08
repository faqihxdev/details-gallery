<script lang="ts">
  import IconTray from './IconTray.svelte';

  let showPads = $state(true);
</script>

<div class="exhibit-plinth">
  <div class="exhibit-pair">
    <figure class="specimen specimen-without">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="specimen-art">
        <IconTray mode="tight" />
      </div>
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
      <div class="specimen-art">
        <IconTray mode="padded" {showPads} />
      </div>
    </figure>
  </div>
</div>
