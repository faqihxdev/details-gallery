<script lang="ts">
  import { outOfPlace, segment, writtenRtl, type Segment, type Spot } from './thread';

  interface Props {
    text: string;
    /** A name set before the text, as in a message's name line. With isolates it in <bdi>. */
    head?: string;
    /** With: the line follows its own direction. Without: it takes the page's, left to right. */
    fix: boolean;
    /** How the tokens a left-to-right page puts out of place are marked. */
    marks: 'out' | 'kept' | 'none';
    lang?: string;
    class?: string;
    /** The tokens a left-to-right page puts out of place, in the order they were typed. */
    moved?: string[];
  }

  let { text, head, fix, marks, lang, class: cls = '', moved = $bindable([]) }: Props = $props();

  let plainEl: HTMLSpanElement | undefined = $state();
  let fixedEl: HTMLSpanElement | undefined = $state();
  let hits = $state<Set<number>>(new Set());

  const headSegs = $derived(head ? segment(head) : []);
  const headCount = $derived(headSegs.filter((s) => s.token !== undefined).length);
  const bodySegs = $derived(
    segment(text).map((s): Segment => (s.token === undefined ? s : { ...s, token: s.token + headCount })),
  );
  const all = $derived([...headSegs, ...(head ? [{ text: ' ' }] : []), ...bodySegs]);
  // A name line reads in the page's direction; a message, in the direction it was written in.
  const rtl = $derived(head ? false : writtenRtl(text));

  function read(el: HTMLElement): Spot[] {
    return [...el.querySelectorAll<HTMLElement>('[data-t]')].map((span) => {
      const box = span.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top };
    });
  }

  /**
   * Lays the line out twice, out of sight: left to right, as Without shows it, and in its own
   * direction, as With shows it. A token is marked when only the first puts it out of place,
   * so a mark is always something the fix moves.
   */
  $effect(() => {
    void all;
    if (!plainEl || !fixedEl) return;
    const kinds = all.filter((s) => s.token !== undefined).map((s) => s.kind!);
    const plain = outOfPlace(read(plainEl), kinds, rtl);
    const fixed = outOfPlace(read(fixedEl), kinds, rtl);
    const out = new Set([...plain].filter((i) => !fixed.has(i)));
    hits = out;
    moved = all.filter((s) => s.token !== undefined && out.has(s.token)).map((s) => s.text);
  });
</script>

{#snippet run(segs: Segment[])}{#each segs as s}{#if s.token === undefined}{s.text}{:else if marks !== 'none' && hits.has(s.token)}<mark class={`md-${marks}`}>{s.text}</mark>{:else}{s.text}{/if}{/each}{/snippet}

{#snippet spans(segs: Segment[])}{#each segs as s}{#if s.token === undefined}{s.text}{:else}<span data-t={s.token}>{s.text}</span>{/if}{/each}{/snippet}

<p class={`md-line ${cls}`} dir={fix && !head ? 'auto' : undefined} {lang}>{#if head}{#if fix}<bdi class="md-name">{@render run(headSegs)}</bdi>{:else}<span class="md-name">{@render run(headSegs)}</span>{/if}{' '}{/if}{@render run(bodySegs)}</p>
<span class="md-probe" aria-hidden="true"
  ><span dir="ltr" bind:this={plainEl}>{@render spans(all)}</span
  ><span dir={head ? 'ltr' : 'auto'} bind:this={fixedEl}
    >{#if head}<bdi>{@render spans(headSegs)}</bdi>{' '}{/if}{@render spans(bodySegs)}</span
  ></span
>

<style>
  .md-line {
    margin: 0;
    overflow-wrap: anywhere;
    /* Shift+Enter in the reply box starts a new line, and the message keeps it. */
    white-space: pre-line;
  }

  /* A left-to-right copy of the line, out of sight, for reading where each token lands. */
  .md-probe {
    position: absolute;
    inset: 0;
    overflow: hidden;
    visibility: hidden;
    pointer-events: none;
  }

  .md-probe > span {
    position: absolute;
    left: 0;
    top: 0;
    width: max-content;
    white-space: pre;
  }

  mark {
    border-radius: 3px;
    color: var(--ui-ink);
    text-decoration-line: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 3px;
  }

  /* Out of place: red, with a wavy line, so the mark does not rest on colour alone. */
  .md-out {
    background: color-mix(in srgb, var(--ui-error) 14%, transparent);
    text-decoration-style: wavy;
    text-decoration-color: var(--ui-error);
  }

  .md-kept {
    background: var(--ui-accent-strong);
    text-decoration-color: var(--ui-accent);
  }
</style>
