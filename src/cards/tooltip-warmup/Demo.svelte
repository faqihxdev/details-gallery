<script lang="ts">
  import Toolbar from './Toolbar.svelte';

  let showWarmup = $state(true);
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
        <Toolbar mode="fixed" />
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
          <input type="checkbox" role="switch" bind:checked={showWarmup} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show warmup
        </label>
      </figcaption>
      <div class="pm-window">
        <Toolbar mode="warmup" showState={showWarmup} />
      </div>
    </figure>
  </div>
</div>
