<!-- The drawn video: a sunny sea with a play sign over it. It fills its box and is cropped to it. -->
<svg class="clip" viewBox="0 0 96 64" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect class="sky" x="-160" width="416" height="64" />
  <circle class="light" cx="73" cy="17" r="8" />
  <path class="sea" d="M-160 36H256V64H-160Z" />
  <path class="deep" d="M-160 52Q-148 47 -136 52T-112 52T-88 52T-64 52T-40 52T-16 52T8 52T32 52T56 52T80 52T104 52T128 52T152 52T176 52T200 52T224 52T256 52V64H-160Z" />
  <circle class="disc" cx="48" cy="32" r="8.2" />
  <path class="play" d="M45.8 28.4V35.6L51.8 32Z" />
</svg>

<style>
  .clip {
    display: block;
    width: 100%;
    height: 100%;
  }

  .sky {
    fill: color-mix(in srgb, var(--ui-accent-vivid) 26%, #fff);
  }

  .sea {
    fill: color-mix(in srgb, var(--ui-accent-vivid) 72%, #fff);
  }

  .deep {
    fill: var(--ui-accent);
  }

  .light,
  .disc {
    fill: #fff;
  }

  .play {
    fill: var(--ui-ink);
    stroke: var(--ui-ink);
    stroke-width: 1.2;
    stroke-linejoin: round;
  }
</style>
