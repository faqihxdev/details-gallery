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

<style>
  .switch {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-left: auto;
    font-weight: 400;
    font-size: 0.875rem;
    cursor: pointer;
  }

  .switch input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
  }

  .switch-track {
    position: relative;
    width: 32px;
    height: 18px;
    border-radius: 9px;
    background: var(--line);
  }

  .switch-track::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--surface);
  }
</style>
