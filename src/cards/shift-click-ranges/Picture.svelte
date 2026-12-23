<script lang="ts">
  import type { Drawing } from './photos';

  let { drawing }: { drawing: Drawing } = $props();
</script>

<svg class="pic" class:is-screen={drawing === 'chat' || drawing === 'list' || drawing === 'chart'} viewBox="0 0 60 60" aria-hidden="true">
  <rect class="back" width="60" height="60" />
  {#if drawing === 'sea'}
    <circle class="light" cx="41" cy="22" r="8" />
    <path class="mid" d="M0 36Q10 31 20 36T40 36T60 36V60H0Z" />
    <path class="dark" d="M0 47Q10 42 20 47T40 47T60 47V60H0Z" />
  {:else if drawing === 'hills'}
    <circle class="light" cx="17" cy="17" r="6" />
    <path class="mid" d="M8 60L36 20L64 60Z" />
    <path class="dark" d="M-8 60L16 33L42 60Z" />
  {:else if drawing === 'sun'}
    <circle class="light" cx="30" cy="34" r="13" />
    <path class="dark" d="M0 40Q30 32 60 40V60H0Z" />
  {:else if drawing === 'house'}
    <path class="mid" d="M0 46Q30 38 60 46V60H0Z" />
    <path class="dark" d="M12 32L30 17L48 32V50H12Z" />
    <path class="light" d="M26 38H34V50H26Z" />
  {:else if drawing === 'chat'}
    <path class="line" d="M23 14H41M12 26H32M12 36H26" />
    <path class="ink" d="M34 47H48" />
  {:else if drawing === 'list'}
    <path class="ink" d="M23 14H37" />
    <path class="line" d="M12 26H48M12 36H48M12 46H36" />
  {:else}
    <path class="ink" d="M23 14H41" />
    <path class="line bars" d="M16 46V36M30 46V27M44 46V32" />
  {/if}
</svg>

<style>
  .pic {
    display: block;
    width: 100%;
    height: 100%;
  }

  .back {
    fill: color-mix(in srgb, var(--ui-accent-vivid) 24%, #fff);
  }

  .mid {
    fill: color-mix(in srgb, var(--ui-accent-vivid) 56%, #fff);
  }

  .dark {
    fill: var(--ui-accent-ink);
  }

  .light {
    fill: #fff;
  }

  .is-screen .back {
    fill: #fff;
  }

  .line,
  .ink {
    fill: none;
    stroke: #c3ccd7;
    stroke-width: 4;
    stroke-linecap: round;
  }

  .ink {
    stroke: #7d8896;
  }

  .bars {
    stroke-width: 7;
  }
</style>
