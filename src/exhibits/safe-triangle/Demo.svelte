<script lang="ts">
  import MenuStage from './MenuStage.svelte';
  import { meta } from './meta';

  let showAim = $state(false);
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
    transition: background-color 150ms ease;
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
    transition: transform 150ms ease;
  }

  .switch input:checked + .switch-track {
    background: var(--aim);
  }

  .switch input:checked + .switch-track::after {
    transform: translateX(14px);
  }

  .switch input:focus-visible + .switch-track {
    outline: 2px solid var(--aim);
    outline-offset: 2px;
  }
</style>
