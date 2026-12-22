<script lang="ts">
  import { YOU, brokenLines, type Mode, type Reading } from './strings';

  interface Props {
    name: string;
    text: string;
    mode: Mode;
    /** Marks each line that ends in the middle of a string. */
    showBreaks: boolean;
    reading?: Reading;
  }

  let { name, text, mode, showBreaks, reading = $bindable() }: Props = $props();

  let bubbleEl: HTMLDivElement | undefined = $state();
  let textEl: HTMLParagraphElement | undefined = $state();

  function read() {
    if (!bubbleEl || !textEl) return;
    const chat = bubbleEl.offsetParent;
    const { paddingLeft, paddingRight } = getComputedStyle(bubbleEl);
    // Text written right to left runs out on the left.
    const rtl = getComputedStyle(textEl).direction === 'rtl';
    const pad = Number.parseFloat(rtl ? paddingLeft : paddingRight);
    const right = chat ? chat.clientWidth - bubbleEl.offsetLeft - bubbleEl.offsetWidth : 0;
    const beyond = textEl.scrollWidth - textEl.clientWidth;
    reading = {
      over: Math.max(0, Math.round(beyond - pad)),
      tight: beyond > 0,
      room: rtl ? bubbleEl.offsetLeft : right,
      neighbour: rtl ? 'over the initial' : 'under Like',
      broken: mode === 'wrapped' ? brokenLines(textEl) : [],
    };
  }

  $effect(() => {
    if (!textEl) return;
    read();
    const watch = new ResizeObserver(read);
    watch.observe(textEl);
    void document.fonts.ready.then(read);
    return () => watch.disconnect();
  });
</script>

<div class="wl-bubble" class:is-own={name === YOU} class:is-wrapped={mode === 'wrapped'} bind:this={bubbleEl}>
  <b class="wl-name">{name}</b>
  <div class="wl-body" dir="auto">
    <p class="wl-text" bind:this={textEl}>{text}</p>
    {#if showBreaks}
      {#each reading?.broken ?? [] as line (line)}
        <svg class="wl-break" viewBox="0 0 10 10" style={`--line:${line};`} aria-hidden="true">
          <path d="M8 1.5v4.2H2.2M4.2 3.6 2.1 5.7l2.1 2.1" />
        </svg>
      {/each}
    {/if}
  </div>
</div>

<style>
  .wl-bubble {
    flex: 0 1 auto;
    max-width: 70%;
    padding: 6px 14px 7px;
    border-radius: 5px 14px 14px 14px;
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  .wl-bubble.is-own {
    background: color-mix(in srgb, var(--ui-accent-vivid) 14%, var(--ui-surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 30%, transparent);
  }

  /* The detail. */
  .wl-bubble.is-wrapped {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .wl-name {
    display: block;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-weight: 600;
    line-height: 1rem;
  }

  .wl-body {
    position: relative;
  }

  .wl-text {
    margin: 0;
    font-size: var(--fs-small);
    line-height: 1.25rem;
  }

  .wl-break {
    position: absolute;
    top: calc(var(--line) * 1.25rem + 0.3125rem);
    inset-inline-end: -12px;
    width: 10px;
    height: 10px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .wl-break:dir(rtl) {
    transform: scaleX(-1);
  }
</style>
