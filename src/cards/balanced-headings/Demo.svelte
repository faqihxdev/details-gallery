<script lang="ts">
  import { flushSync, onDestroy, tick } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import StoryPage from './StoryPage.svelte';
  import { STORIES } from './stories';

  /** How long trying every width takes. */
  const SWEEP = 2600;

  let width = $state(1);
  let px = $state(0);
  let index = $state(0);
  let showLines = $state(true);
  let tried = $state(false);
  let trying = $state(false);
  let tallies = $state.raw<{ filled: number; balanced: number; widths: number }>();
  let trayNote = $state('');
  let filled: StoryPage | undefined = $state();
  let balanced: StoryPage | undefined = $state();

  let frame = 0;
  /** The width to go back to once every width has been tried. */
  let home = 0;

  const story = $derived(STORIES[index]);

  /** Emptied first, so the same words said twice are read out twice. */
  async function say() {
    trayNote = '';
    await tick();
    filled?.measure();
    balanced?.measure();
    trayNote = `Without: ${filled?.result()} With: ${balanced?.result()}`;
  }

  /** Stops a run that is still going, where it is. */
  function stop() {
    cancelAnimationFrame(frame);
    trying = false;
    tallies = undefined;
    tried = true;
  }

  /** What was counted is about widths that are no longer the ones there are. */
  function onResized() {
    if (trying) width = home;
    if (trying || tallies) stop();
  }

  function nextStory() {
    if (trying) width = home;
    stop();
    index = (index + 1) % STORIES.length;
    void say();
  }

  function tryAll() {
    if (!filled || !balanced) return;
    if (!trying) home = width;
    stop();
    trayNote = '';
    trying = true;

    const steps = filled.room();
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = { filled: 0, balanced: 0, widths: steps + 1 };
    const startedAt = performance.now();
    let step = 0;

    const run = () => {
      const until = calm ? steps : Math.min(steps, Math.floor(((performance.now() - startedAt) / SWEEP) * steps));
      for (; step <= until; step += 1) {
        width = steps ? step / steps : 1;
        flushSync();
        if (filled?.measure()) count.filled += 1;
        if (balanced?.measure()) count.balanced += 1;
      }
      if (step <= steps) {
        frame = requestAnimationFrame(run);
        return;
      }
      width = home;
      trying = false;
      tallies = count;
      void say();
    };
    run();
  }

  onDestroy(() => {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
  });
</script>

<div class="pm-set">
  <div class="pm-pair">
    <PairCard side="without">
      <StoryPage
        mode="filled"
        {story}
        {width}
        {tried}
        {trying}
        tally={tallies && { alone: tallies.filled, widths: tallies.widths }}
        onresized={onResized}
        bind:px
        bind:this={filled}
      />
    </PairCard>
    <PairCard side="with" toggle="Show the lines" bind:on={showLines}>
      <StoryPage
        mode="balanced"
        {story}
        {width}
        {tried}
        {trying}
        tally={tallies && { alone: tallies.balanced, widths: tallies.widths }}
        {showLines}
        bind:this={balanced}
      />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both pages">
    <label class="pm-tray-field" for="bh-width">
      Page width
      <input
        type="range"
        id="bh-width"
        min="0"
        max="1"
        step="0.01"
        bind:value={width}
        style={`--p:${width};`}
        aria-valuetext={`${px} px`}
        oninput={stop}
        onchange={say}
      />
      <output for="bh-width" aria-hidden="true">{px} px</output>
    </label>
    <button type="button" class="pm-chip" onclick={tryAll}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 8h11M5 5.5 2.5 8 5 10.5M11 5.5 13.5 8 11 10.5" />
      </svg>
      Try every width
    </button>
    <button type="button" class="pm-chip" onclick={nextStory}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 8h10M9 4l4 4-4 4" />
      </svg>
      Next story
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>
