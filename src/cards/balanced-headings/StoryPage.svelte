<script lang="ts">
  import type { STORIES } from './stories';

  interface Props {
    /** filled: each line takes all it can hold. balanced: the lines are about as long as each other. */
    mode: 'filled' | 'balanced';
    story: (typeof STORIES)[number];
    /** The page's width, from 0, its narrowest, to 1, all of the window. */
    width: number;
    /** The same in pixels, measured. */
    px?: number;
    /** The width or the story has been changed, so the hint says what came of it. */
    tried: boolean;
    trying: boolean;
    /** At how many widths a word was left alone, once every width has been tried. */
    tally?: { alone: number; widths: number };
    showLines?: boolean;
    /** The window has changed size, so there are other widths to try. */
    onresized?: () => void;
  }

  interface Line {
    words: string[];
    left: number;
    top: number;
    width: number;
    height: number;
  }

  let { mode, story, width, px = $bindable(0), tried, trying, tally, showLines = false, onresized }: Props = $props();

  /** The narrowest page. */
  const LEAST = 208;

  let stageEl: HTMLElement | undefined = $state();
  let headingEl: HTMLElement | undefined = $state();
  let lines = $state.raw<Line[]>([]);

  const last = $derived(lines.at(-1));
  const longest = $derived(Math.max(0, ...lines.map((line) => line.width)));
  const share = $derived(last && longest ? last.width / longest : 1);
  const alone = $derived(lines.length > 1 && last?.words.length === 1);
  const even = $derived(lines.length > 1 && share >= 0.75);

  const outcome = $derived.by((): { text: string; tone?: 'hit' | 'miss' } | undefined => {
    if (trying) return { text: 'Trying every width.' };
    if (tally) {
      return tally.alone
        ? { text: `A word was left alone at ${tally.alone} of ${tally.widths} widths.`, tone: 'miss' }
        : { text: `No word was left alone at any of ${tally.widths} widths.`, tone: 'hit' };
    }
    if (!tried) return;
    if (lines.length < 2) return { text: 'The heading fits on one line, so there is nothing to balance.' };
    const length = `${Math.round(share * 100)}% as long as the longest`;
    if (alone) return { text: `“${last?.words[0]}” was left alone on the last line, ${length}.`, tone: 'miss' };
    if (even) return { text: `The lines came out about even. The last is ${length}.`, tone: 'hit' };
    return { text: `The last line is ${length}.` };
  });

  /** Reads the lines off the screen, and says whether the last word is alone. */
  export function measure(): boolean {
    const found: Line[] = [];
    // Offsets, unlike a range's rectangles, are the same while the card is still being dealt.
    for (const { textContent, offsetLeft, offsetTop, offsetWidth, offsetHeight } of headingEl?.querySelectorAll('span') ?? []) {
      const line = found.at(-1);
      if (line?.top === offsetTop) {
        line.words.push(textContent);
        line.width = offsetLeft + offsetWidth - line.left;
      } else {
        found.push({ words: [textContent], left: offsetLeft, top: offsetTop, width: offsetWidth, height: offsetHeight });
      }
    }
    lines = found;
    return alone;
  }

  /** How many pixels the page can grow by. */
  export function room(): number {
    return stageEl ? Math.max(0, stageEl.clientWidth - LEAST) : 0;
  }

  export function result(): string {
    return outcome?.text ?? '';
  }

  $effect(() => {
    if (!stageEl) return;
    let before = stageEl.clientWidth;
    const watch = new ResizeObserver(([{ target }]) => {
      if (target.clientWidth === before) return;
      before = target.clientWidth;
      onresized?.();
    });
    watch.observe(stageEl);
    return () => watch.disconnect();
  });

  $effect(() => {
    if (!headingEl) return;
    const watch = new ResizeObserver(() => measure());
    watch.observe(headingEl);
    void document.fonts.ready.then(measure);
    return () => watch.disconnect();
  });
</script>

<div class="stage" bind:this={stageEl}>
  <article class="page" style:--bh-width={width} style:--bh-least={`${LEAST}px`} bind:offsetWidth={px}>
    <p class="section">{story.section} <span class="minutes">{story.minutes} min read</span></p>
    <h2 class="heading" class:is-balanced={mode === 'balanced'} bind:this={headingEl}>
      {#each story.heading.split(' ') as word, i (i)}<span>{word}</span>{' '}{/each}
      {#if showLines}
        {#each lines as line, i (i)}
          <i class="line" style={`left:${line.left}px;top:${line.top}px;width:${line.width}px;height:${line.height}px;`} aria-hidden="true"></i>
        {/each}
      {/if}
    </h2>
    <svg class="picture" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {#each story.shapes as [tone, d] (d)}
        <path class={tone} {d} />
      {/each}
    </svg>
  </article>
</div>

<p class="ui-stats">
  <span class="ui-stat">Longest line <span class="ui-count px">{longest} px</span></span>
  <span class="ui-stat">
    Last line
    <span class="ui-count px" class:is-error={alone} class:is-ok={even}>{last?.width ?? 0} px</span>
  </span>
</p>

<p class={['ui-hint', outcome?.tone && `is-${outcome.tone}`]}>
  <span>{outcome?.text ?? 'Change the page width and watch the last line of the heading.'}</span>
</p>

<style>
  .stage {
    container-type: inline-size;
    flex: 1 0 auto;
    display: flex;
    min-height: 304px;
  }

  .page {
    --least: min(var(--bh-least), 100%);
    display: flex;
    flex-direction: column;
    width: calc(var(--least) + (100% - var(--least)) * var(--bh-width));
    padding: var(--s-4);
    border-radius: var(--r-well);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    /* Under reduced motion base.css gives everything a very short transition, and a width read
       straight after it is set would still be the old one. */
    transition: none;
  }

  .section {
    display: flex;
    justify-content: space-between;
    gap: var(--s-3);
    color: var(--ui-accent);
    font-size: var(--fs-small);
    font-weight: 600;
  }

  .minutes {
    color: var(--ui-muted);
    font-weight: 400;
  }

  .heading {
    position: relative;
    margin-top: var(--s-2);
    /* Smaller in a narrow window, so the widest page wraps the heading in the same place in all of them. */
    font-size: min(1.625rem, calc((100cqi - 2 * var(--s-4)) / 12.1));
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: var(--tracking-tight);
  }

  /* The detail. */
  .is-balanced {
    text-wrap: balance;
  }

  .line {
    position: absolute;
    box-sizing: content-box;
    margin-left: -5px;
    padding-inline: 5px;
    border-radius: 4px;
    outline: 1px dashed color-mix(in srgb, var(--ui-accent-vivid) 80%, var(--ui-ink));
    outline-offset: -2px;
    pointer-events: none;
  }

  /* Takes what the heading leaves, so the page keeps its height at every width. */
  .picture {
    flex: 1 1 0;
    width: 100%;
    min-height: 0;
    margin-top: 14px;
    border-radius: var(--r-chip);
    background: var(--ui-accent-soft);
  }

  .pale {
    fill: var(--ui-accent-strong);
  }

  .mid {
    fill: color-mix(in srgb, var(--ui-accent-vivid) 62%, var(--ui-surface));
  }

  .dark {
    fill: var(--ui-accent);
  }

  .paper {
    fill: var(--ui-surface);
  }

  /* Room for three digits, so a changing length does not push the next one along. */
  .px {
    min-width: 4.8em;
  }
</style>
