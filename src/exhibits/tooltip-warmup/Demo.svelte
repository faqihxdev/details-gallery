<script lang="ts">
  import Toolbar from './Toolbar.svelte';

  let showWarmup = $state(true);
</script>

<div class="exhibit-plinth">
  <div class="exhibit-pair">
    <figure class="specimen specimen-without">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="specimen-art">
        <Toolbar mode="fixed" />
      </div>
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
      <div class="specimen-art">
        <Toolbar mode="warmup" showState={showWarmup} />
      </div>
    </figure>
  </div>
</div>
