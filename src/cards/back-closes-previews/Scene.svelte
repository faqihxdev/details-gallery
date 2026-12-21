<script lang="ts">
  import type { SceneKind } from './albums';

  let { kind }: { kind: SceneKind } = $props();
</script>

<svg class="bcp-scene" viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect class="sky" width="120" height="90" />
  {#if kind === 'gate'}
    <circle class="sun" cx="88" cy="26" r="11" />
    <path class="far" d="M0 66Q30 48 60 60T120 56V90H0Z" />
    <path class="near" d="M24 30Q60 24 96 30L94 36Q60 31 26 36ZM30 42H90V47H30ZM36 34H44V90H36ZM76 34H84V90H76Z" />
  {:else if kind === 'bamboo'}
    <path class="far" d="M8 0H14V90H8ZM50 0H55V90H50ZM98 0H104V90H98Z" />
    <path class="near" d="M24 0H32V90H24ZM70 0H79V90H70ZM112 0H120V90H112Z" />
    <path class="sun" d="M42 90Q52 60 60 52Q68 60 78 90Z" />
  {:else if kind === 'river'}
    <circle class="sun" cx="60" cy="50" r="14" />
    <path class="far" d="M0 50Q20 40 40 48T80 46T120 44V58H0Z" />
    <path class="near" d="M0 58H120V90H0Z" />
    <path class="sun" d="M40 62H80V65H40ZM50 69H70V72H50Z" />
  {:else if kind === 'house'}
    <circle class="sun" cx="26" cy="22" r="9" />
    <path class="far" d="M0 70Q60 56 120 68V90H0Z" />
    <path class="near" d="M22 52L60 30L98 52L92 54H28ZM34 54H86V80H34Z" />
    <path class="sun" d="M54 62H66V80H54Z" />
  {:else if kind === 'hill'}
    <circle class="sun" cx="94" cy="20" r="9" />
    <path class="far" d="M0 62Q50 26 120 60V90H0Z" />
    <circle class="near" cx="44" cy="42" r="12" />
    <circle class="near" cx="64" cy="38" r="9" />
    <path class="near" d="M0 74Q60 56 120 76V90H0Z" />
  {:else}
    <path class="near" d="M0 70H120V90H0Z" />
    <path class="far" d="M0 22Q60 34 120 22V24Q60 36 0 24Z" />
    <circle class="sun" cx="22" cy="34" r="8" />
    <circle class="sun" cx="48" cy="40" r="9" />
    <circle class="sun" cx="76" cy="40" r="9" />
    <circle class="sun" cx="100" cy="34" r="8" />
    <path class="far" d="M10 82H30V70H10ZM46 82H74V66H46ZM90 82H110V70H90Z" />
  {/if}
</svg>

<style>
  .bcp-scene {
    display: block;
    width: 100%;
    height: 100%;
  }

  .sky {
    fill: color-mix(in srgb, var(--ui-accent-vivid) 16%, #fff);
  }

  .far {
    fill: color-mix(in srgb, var(--ui-accent-vivid) 46%, #fff);
  }

  .near {
    fill: var(--ui-accent-ink);
  }

  .sun {
    fill: #fff;
  }
</style>
