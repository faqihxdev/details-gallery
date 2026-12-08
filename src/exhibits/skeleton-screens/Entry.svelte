<script lang="ts">
  import { POST } from './post';

  interface Props {
    /** Shows every part as a placeholder of the same size, in the same place. */
    loading?: boolean;
    saved?: boolean;
  }

  let { loading = false, saved = $bindable(false) }: Props = $props();

  let bodyEl: HTMLParagraphElement | undefined = $state();
  let bodyHeight = $state(0);

  // Before the first measurement the bars simply fill the paragraph's box and clip.
  const lineCount = $derived.by(() => {
    if (!bodyEl || !bodyHeight) return null;
    const lineHeight = parseFloat(getComputedStyle(bodyEl).lineHeight);
    return lineHeight > 0 ? Math.max(1, Math.round(bodyHeight / lineHeight)) : null;
  });

  const bars = $derived(
    lineCount === null
      ? Array.from({ length: 8 }, () => '100%')
      : Array.from({ length: lineCount }, (_, i) =>
          lineCount > 1 && i === lineCount - 1 ? '58%' : i % 2 ? '94%' : '100%',
        ),
  );
</script>

<div class="entry" class:is-loading={loading} inert={loading}>
  <div class="entry-head">
    <span class="entry-avatar bone-box" aria-hidden="true">{POST.initials}</span>
    <div class="entry-byline">
      <p class="entry-author bone-text">{POST.author}</p>
      <p class="entry-when bone-text">{POST.when}</p>
    </div>
  </div>

  <p class="entry-title bone-text">{POST.title}</p>

  <div class="entry-body-box">
    <p class="entry-body" bind:this={bodyEl} bind:clientHeight={bodyHeight}>{POST.body}</p>
    <span class="entry-lines" aria-hidden="true">
      {#each bars as width}
        <span class="entry-line"><span class="bone" style:width></span></span>
      {/each}
    </span>
  </div>

  <div class="entry-actions">
    <button
      type="button"
      class="key key-small entry-save bone-box"
      aria-pressed={saved}
      onclick={() => (saved = !saved)}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4.5 2.75h7v10.5L8 10.6l-3.5 2.65Z" />
      </svg>
      Save
    </button>
  </div>
</div>

<style>
  .entry {
    --putty: linear-gradient(180deg, #dbe2ec 0%, #e4eaf2 100%);
    display: grid;
    gap: 11px;
    min-width: 0;
    padding: 18px;
  }

  .entry-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .entry-avatar {
    display: grid;
    flex: none;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: linear-gradient(145deg, #b8c1cb, #8f99a6);
    color: #ffffff;
    font-size: 0.8125rem;
    font-weight: 700;
    letter-spacing: 0.02em;
  }

  :global(.specimen-with) .entry-avatar {
    background: linear-gradient(145deg, var(--pm-hi), var(--pm-c));
    box-shadow: 0 4px 10px color-mix(in srgb, var(--pm-c) 32%, transparent);
  }

  .entry-byline {
    min-width: 0;
  }

  .entry-author {
    --bone-w: 92px;
    font-weight: 600;
    line-height: 1.25rem;
    letter-spacing: -0.014em;
  }

  .entry-when {
    --bone-w: 62px;
    --bone-h: 8px;
    color: var(--muted);
    font-size: 0.84rem;
    line-height: 1.125rem;
  }

  .entry-title {
    --bone-w: 68%;
    --bone-h: 11px;
    overflow: hidden;
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: 600;
    line-height: 1.5rem;
    letter-spacing: -0.018em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .entry-body-box {
    position: relative;
  }

  .entry-body {
    color: #33353a;
    font-size: 0.9375rem;
    line-height: 1.5rem;
    letter-spacing: -0.006em;
  }

  .entry-actions {
    display: flex;
    padding-top: 2px;
  }

  .entry-save[aria-pressed='true'] {
    color: var(--dot);
  }

  .entry-save[aria-pressed='true'] svg {
    fill: color-mix(in srgb, var(--dot) 28%, transparent);
  }

  /* Placeholders: each one is drawn over the part it stands in for, so the
     loading and loaded layouts cannot differ. */

  .bone-box,
  .bone-text {
    position: relative;
  }

  .bone-box::after,
  .bone-text::after,
  .bone {
    border-radius: 999px;
    background: var(--putty);
    box-shadow: inset 0 1px 1px hsl(var(--fn-shadow-hue) / 0.07);
  }

  .bone-box::after,
  .bone-text::after {
    content: '';
    position: absolute;
    opacity: 0;
    pointer-events: none;
    transition: opacity 260ms ease;
  }

  .bone-box::after {
    inset: -1px;
    border-radius: inherit;
  }

  .bone-text::after {
    top: 50%;
    left: 0;
    width: var(--bone-w, 60%);
    height: var(--bone-h, 9px);
    margin-top: calc(var(--bone-h, 9px) / -2);
  }

  .bone-text,
  .entry-body {
    transition: color 320ms ease 40ms;
  }

  .entry-lines {
    position: absolute;
    inset: 0;
    display: grid;
    grid-auto-rows: 1.5rem;
    overflow: hidden;
    opacity: 0;
    pointer-events: none;
    transition: opacity 260ms ease;
  }

  .entry-line {
    display: flex;
    align-items: center;
  }

  .bone {
    height: 9px;
  }

  .is-loading .bone-text,
  .is-loading .entry-body {
    color: transparent;
    transition: none;
  }

  .is-loading .bone-box {
    color: transparent;
  }

  .is-loading .bone-box svg {
    visibility: hidden;
  }

  .is-loading .entry-save {
    box-shadow: none;
  }

  .is-loading .bone-box::after,
  .is-loading .bone-text::after,
  .is-loading .entry-lines {
    opacity: 1;
    transition: none;
  }

  .is-loading .bone-box::after,
  .is-loading .bone-text::after,
  .is-loading .bone {
    animation: bone-pulse 1.5s ease-in-out infinite alternate;
  }

  @keyframes bone-pulse {
    from {
      opacity: 1;
    }
    to {
      opacity: 0.5;
    }
  }
</style>
