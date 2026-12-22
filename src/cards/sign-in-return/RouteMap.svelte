<script lang="ts">
  interface Props {
    route: string;
    from: [number, number];
    to: [number, number];
  }

  let { route, from, to }: Props = $props();
</script>

<svg class="sir-map" viewBox="0 0 240 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect class="land" width="240" height="72" />
  <path class="hill" d="M-10 62Q40 30 96 60T250 44M-10 40Q50 6 110 34T250 18M70 78Q120 58 180 76" />
  <path class="route" d={route} />
  <circle class="from" cx={from[0]} cy={from[1]} r="4" />
  <circle class="to" cx={to[0]} cy={to[1]} r="4" />
</svg>

<style>
  .sir-map {
    display: block;
    width: 100%;
    height: 100%;
  }

  .land {
    fill: color-mix(in srgb, var(--ui-accent-vivid) 16%, var(--ui-surface));
  }

  .hill {
    fill: none;
    stroke: color-mix(in srgb, var(--ui-accent-vivid) 40%, var(--ui-surface));
    stroke-width: 1.4;
  }

  .route {
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .from,
  .to {
    stroke: var(--ui-accent);
    stroke-width: 2.4;
  }

  .from {
    fill: var(--ui-surface);
  }

  .to {
    fill: var(--ui-accent);
  }
</style>
