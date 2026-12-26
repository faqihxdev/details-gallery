<script lang="ts">
  import { ART, type Drawing } from './pictures';

  /** `tone` shows the same place at another time of day. */
  let { picture, tone = picture.tone }: { picture: Drawing; tone?: Drawing['tone'] } = $props();
</script>

<svg
  class={['art', tone]}
  viewBox={`0 0 ${ART.width} ${ART.height}`}
  preserveAspectRatio="xMidYMid slice"
  aria-hidden="true"
>
  <rect class="sky" width={ART.width} height={ART.height} />
  {#each picture.parts as [ink, d], i (i)}
    <path class={ink} {d} />
  {/each}
</svg>

<style>
  .art {
    --sky: color-mix(in srgb, var(--ui-accent-vivid) 20%, #fff);
    --far: color-mix(in srgb, var(--ui-accent-vivid) 52%, #fff);
    --near: var(--ui-accent-ink);
    display: block;
    width: 100%;
    height: 100%;
  }

  .dusk {
    --sky: color-mix(in srgb, var(--ui-accent-vivid) 58%, #fff);
    --far: var(--ui-accent-vivid);
  }

  .night {
    --sky: color-mix(in srgb, var(--ui-accent-ink) 62%, #0b0f14);
    --far: color-mix(in srgb, var(--ui-accent-vivid) 72%, #0b0f14);
    --near: color-mix(in srgb, var(--ui-accent-ink) 26%, #0b0f14);
  }

  .sky {
    fill: var(--sky);
  }

  .far {
    fill: var(--far);
  }

  .near {
    fill: var(--near);
  }

  .light {
    fill: #fff;
  }
</style>
