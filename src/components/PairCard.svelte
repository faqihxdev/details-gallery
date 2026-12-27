<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { runs } from '../lib/demo-runs.svelte';
  import Autoplay from './Autoplay.svelte';

  interface Props extends HTMLAttributes<HTMLElement> {
    side: 'without' | 'with';
    /** What the switch beside the name shows, such as "Show the triangle". Without it there is no switch. */
    toggle?: string;
    on?: boolean;
    el?: HTMLElement;
  }

  let { side, toggle, on = $bindable(true), el = $bindable(), class: extra, children, ...rest }: Props = $props();
</script>

<!-- One card of a demo's pair: the frame, its name and the window the demo goes in. -->
<figure class={['pm-pair-card', `pm-${side}`, extra]} bind:this={el} {...rest}>
  {#if side === 'without'}
    <i class="pm-card-grain" aria-hidden="true"></i>
  {:else}
    <i class="pm-card-line" aria-hidden="true"></i>
    <i class="pm-foil-base" aria-hidden="true"></i>
    <i class="pm-foil-base" aria-hidden="true"></i>
    <i class="pm-foil-tex" aria-hidden="true"></i>
  {/if}
  <figcaption class="pm-pair-name">
    <span class="pm-pip" aria-hidden="true"></span>
    <span>{side === 'without' ? 'Without' : 'With'}</span>
    {#if toggle}
      <label class="pm-switch">
        <input type="checkbox" role="switch" bind:checked={on} />
        <span class="pm-switch-track" aria-hidden="true"></span>
        {toggle}
      </label>
    {/if}
  </figcaption>
  <div class="pm-window">
    {#key runs.count}
      {@render children?.()}
    {/key}
  </div>
</figure>
{#if side === 'with'}
  <Autoplay />
{/if}
