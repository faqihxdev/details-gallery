<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { LIMIT, SAY_MS, asTyped, characters, count, countText, ending, fitUnits, savedText, splitAt, type Mode } from './bio';

  interface Props {
    mode: Mode;
    showState?: boolean;
  }

  type Tone = 'hit' | 'miss';
  type Cut = { n: number; via: 'paste' | 'type' };

  let { mode, showState = false }: Props = $props();

  const keeps = $derived(mode === 'keep');
  const uid = $derived(`sl-${mode}`);
  /** A zero-width space after the mirror's text, so a final line break still takes a line. */
  const LAST_LINE = String.fromCharCode(0x200b);

  let fieldEl: HTMLTextAreaElement | undefined = $state();
  let scrollEl: HTMLDivElement | undefined = $state();
  let value = $state('');
  let pasted = $state(0);
  let lost = $state(0);
  let lastCut = $state<Cut | null>(null);
  /** Whether the text in the field is missing something the field cut. */
  let cutHere = $state(false);
  let moreAbove = $state(false);
  let moreBelow = $state(false);
  let wasOver = $state(false);
  let invalid = $state(false);
  let outcome = $state<{ text: string; tone?: Tone } | null>(null);
  let said = $state('');

  let sayTimer = 0;
  let pendingPaste = '';

  const length = $derived(count(value));
  const over = $derived(Math.max(0, length - LIMIT));
  const parts = $derived(splitAt(value, LIMIT));
  const within = $derived(parts[0]);
  const beyond = $derived(parts[1]);
  const fill = $derived(Math.min(1, length / LIMIT));

  const hint = $derived.by((): { text: string; tone?: Tone } => {
    if (outcome) return outcome;
    if (!keeps && lastCut) {
      return lastCut.via === 'paste'
        ? { text: `The field cut ${characters(lastCut.n)} off the paste, and said nothing.`, tone: 'miss' }
        : { text: `The field ignored ${characters(lastCut.n)} typed past the limit, and said nothing.`, tone: 'miss' };
    }
    if (keeps && over > 0) return { text: `Kept all ${length} characters, and marked the ${over} over the limit.`, tone: 'hit' };
    if (keeps && wasOver) return { text: 'Back within the limit, and nothing was cut.', tone: 'hit' };
    if (length > 0) return { text: 'Keep going past 100 characters, or paste something long.' };
    return { text: '' };
  });

  /** Read out once typing pauses, so a screen reader is not interrupted on every key. */
  function sayLater(text: () => string) {
    clearTimeout(sayTimer);
    sayTimer = window.setTimeout(() => (said = text()), SAY_MS);
  }

  /** Emptied first, so the same words said twice are still read out twice. */
  function sayNow(text: string) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function recordCut(n: number, via: Cut['via'], quiet = false) {
    lost += n;
    cutHere = true;
    lastCut = lastCut && lastCut.via === 'type' && via === 'type' ? { n: lastCut.n + n, via } : { n, via };
    outcome = null;
    if (fieldEl) playTactile(fieldEl, 'miss', 0.8);
    if (!quiet) sayLater(() => hint.text);
  }

  function readEdges() {
    const el = scrollEl;
    if (!el) return;
    moreAbove = el.scrollTop > 1;
    moreBelow = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
  }

  /** Typing at the end keeps the whole last line and its marks in view, not just the caret. */
  async function followEnd() {
    await tick();
    const el = scrollEl;
    if (el && fieldEl && fieldEl.selectionEnd === fieldEl.value.length) el.scrollTop = el.scrollHeight;
    readEdges();
  }

  /** Bookkeeping after the value changed, by a key, a paste or the tray. */
  function changed(previous: number, quiet = false) {
    outcome = null;
    void followEnd();
    if (length === 0) {
      lastCut = null;
      cutHere = false;
      wasOver = false;
    }
    if (!keeps) return;
    const before = Math.max(0, previous - LIMIT);
    if (over > 0) wasOver = true;
    if (over === 0) invalid = false;
    if (fieldEl && before === 0 && over > 0) playTactile(fieldEl, 'detent', 0.8);
    else if (fieldEl && before > 0 && over === 0) playTactile(fieldEl, 'select', 0.5);
    if (!quiet) sayLater(() => countText(length));
  }

  let lengthBefore = 0;

  function onPaste(e: ClipboardEvent) {
    pendingPaste = e.clipboardData?.getData('text/plain') ?? '';
  }

  function onBeforeInput(e: InputEvent) {
    const el = fieldEl;
    if (!el) return;
    lengthBefore = count(el.value);
    if (!e.inputType.startsWith('insert') || e.isComposing) return;
    const isPaste = e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop';
    const breaks = e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph';
    const text = asTyped(breaks ? '\n' : (e.data ?? e.dataTransfer?.getData('text/plain') ?? (isPaste ? pendingPaste : '')));
    pendingPaste = '';
    if (isPaste) pasted += count(text);
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? start;
    const wanted = el.value.slice(0, start) + text + el.value.slice(end);
    // A hard limit drops what does not fit without an input event, so the cut is read afterwards.
    // It counts string units, so it can keep half of 👩‍💻: a changed character counts as lost.
    window.setTimeout(() => {
      const cut = el.value.length >= wanted.length ? 0 : Math.max(1, count(wanted) - count(el.value));
      if (!keeps && cut > 0) recordCut(cut, isPaste ? 'paste' : 'type');
    }, 0);
  }

  function onInput() {
    changed(lengthBefore);
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    const el = fieldEl;
    if (keeps && over > 0) {
      invalid = true;
      outcome = { text: `Asked you to trim ${characters(over)} before saving, and cut nothing itself.`, tone: 'hit' };
      sayNow(`Not saved. Your bio is ${characters(over)} too long.`);
      if (el) {
        playTactile(el, 'miss', 0.8);
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
      return;
    }
    if (value.trim() === '') {
      outcome = { text: 'Nothing to save yet. Write or paste a bio first.' };
      sayNow(outcome.text);
      return;
    }
    const cut = !keeps && cutHere;
    outcome = cut
      ? { text: `Saved, ending “${ending(value)}”. The rest was cut without a word.`, tone: 'miss' }
      : { text: savedText(length), tone: keeps ? 'hit' : undefined };
    sayNow(outcome.text);
    if (el) playTactile(el, cut ? 'miss' : 'select', cut ? 0.8 : 1);
  }

  /**
   * Pastes over everything, as the browser would: a hard limit keeps only what fits. Quiet,
   * because the tray reads out what happened in both fields at once.
   */
  export function paste(raw: string) {
    const text = asTyped(raw);
    const previous = length;
    const all = count(text);
    pasted += all;
    value = keeps ? text : fitUnits(text, LIMIT);
    changed(previous, true);
    const cut = all - count(value);
    if (!keeps && cut > 0) recordCut(cut, 'paste', true);
  }

  onMount(() => {
    readEdges();
    return () => clearTimeout(sayTimer);
  });
</script>

<form class="bed" novalidate onsubmit={onSubmit}>
  <div class="sl-head">
    <label class="ui-label" for={`${uid}-field`}>Bio</label>
    <span class="ui-help" id={`${uid}-help`}>Up to {LIMIT} characters</span>
  </div>

  <div class="sl-box" class:is-invalid={invalid}>
    <div class="sl-scroll" class:is-above={moreAbove} class:is-below={moreBelow} bind:this={scrollEl} onscroll={readEdges}>
      <div class="sl-inner">
        <div class="sl-mirror" aria-hidden="true">{#if keeps}{within}{#if over > 0}<span class="sl-cut" class:is-shown={showState}></span><mark>{beyond}</mark>{/if}{:else}{value}{/if}{LAST_LINE}</div>
        <textarea
          class="sl-field"
          id={`${uid}-field`}
          rows="4"
          maxlength={keeps ? undefined : LIMIT}
          placeholder="A line or two about you"
          autocomplete="off"
          spellcheck="false"
          aria-describedby={`${uid}-help ${uid}-count`}
          aria-invalid={invalid ? 'true' : undefined}
          bind:this={fieldEl}
          bind:value
          onpaste={onPaste}
          onbeforeinput={onBeforeInput}
          oninput={onInput}
        ></textarea>
      </div>
    </div>
  </div>

  <div class="sl-row">
    {#if keeps}
      <p class="sl-count" class:is-over={over > 0} id={`${uid}-count`}>
        {#if over > 0}<span class="sl-dot" aria-hidden="true"></span>{/if}{countText(length)}
      </p>
    {:else}
      <p class="sl-count sl-tally" id={`${uid}-count`}>
        <span class="vh">{characters(length)} of {LIMIT} used</span><span aria-hidden="true">{length} / {LIMIT}</span>
      </p>
    {/if}
    <button type="submit" class="ui-btn ui-btn-sm ui-btn-primary">Save</button>
  </div>
  <p class="vh" role="status">{said}</p>
</form>

{#if keeps}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot sl-meter-dot" class:is-lit={over > 0}></span>
    <span class="ui-meter-label">{over > 0 ? 'Over the limit' : 'Within the limit'}</span>
    <span class="ui-meter-track" aria-hidden="true">
      <span class="ui-meter-fill sl-fill" class:is-over={over > 0} style={`transform:scaleX(${fill})`}></span>
    </span>
    <span class="ui-meter-value">{length} / {LIMIT}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Pasted <span class="ui-count">{pasted}</span></span>
  <span class="ui-stat">
    Characters lost
    <span class="ui-count" class:is-error={lost > 0} class:is-ok={keeps && wasOver}>{lost}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Paste a bio over 100 characters, or press Paste for me.</span>
    <span class="ui-hint-touch">Paste a bio over 100 characters, or tap Paste for me.</span>
  {/if}
</p>

<style>
  .bed {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: var(--s-2);
    padding: var(--s-3) 0 var(--s-2);
  }

  .sl-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-3);
  }

  .sl-box {
    position: relative;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1.5px var(--ui-line);
    font-size: 1rem;
    transition: box-shadow var(--t-quick) ease;
  }

  /* Nothing has a scrollbar: where there is more to see, the text fades out at that edge. */
  .sl-scroll {
    --sl-fade-top: 0px;
    --sl-fade-bottom: 0px;
    max-height: calc(6 * 1.5em + 24px);
    overflow-y: auto;
    border-radius: inherit;
    scrollbar-width: none;
    -webkit-mask-image: linear-gradient(to bottom, transparent, #000 var(--sl-fade-top), #000 calc(100% - var(--sl-fade-bottom)), transparent);
    mask-image: linear-gradient(to bottom, transparent, #000 var(--sl-fade-top), #000 calc(100% - var(--sl-fade-bottom)), transparent);
  }

  .sl-scroll::-webkit-scrollbar {
    display: none;
  }

  .sl-scroll.is-above {
    --sl-fade-top: 22px;
  }

  .sl-scroll.is-below {
    --sl-fade-bottom: 22px;
  }

  .sl-box:focus-within {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  .sl-box.is-invalid {
    box-shadow:
      inset 0 0 0 2px var(--ui-error),
      0 0 0 4px color-mix(in srgb, var(--ui-error) 14%, transparent);
  }

  .sl-box.is-invalid:focus-within {
    outline: 2px solid var(--ui-accent);
    outline-offset: 3px;
    box-shadow: inset 0 0 0 2px var(--ui-error);
  }

  .sl-inner {
    position: relative;
  }

  /* The mirror and the field share every metric, so the marks fall under the right letters. */
  .sl-mirror,
  .sl-field {
    margin: 0;
    padding: 12px 14px;
    border: 0;
    font: inherit;
    font-size: 1rem;
    line-height: 1.5;
    letter-spacing: normal;
    text-rendering: auto;
    white-space: pre-wrap;
    overflow-wrap: break-word;
    word-break: normal;
    tab-size: 4;
  }

  .sl-mirror {
    min-height: calc(4 * 1.5em + 24px);
    color: transparent;
    pointer-events: none;
    user-select: none;
  }

  .sl-mirror mark {
    border-radius: 3px;
    background: color-mix(in srgb, var(--ui-error) 16%, transparent);
    color: transparent;
    text-decoration: underline wavy var(--ui-error);
    text-decoration-thickness: 1px;
    text-underline-offset: 4px;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
  }

  .sl-cut {
    position: relative;
  }

  .sl-cut.is-shown::before {
    content: '';
    position: absolute;
    left: -1px;
    top: -0.05em;
    width: 2px;
    height: 1.3em;
    border-radius: 1px;
    background: var(--ui-error);
  }

  .sl-field {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    resize: none;
    overflow: hidden;
    background: transparent;
    color: var(--ui-ink);
    caret-color: var(--ui-accent);
  }

  .sl-field::placeholder {
    color: var(--ui-muted);
  }

  .sl-field:focus-visible {
    outline: none;
  }

  .sl-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
  }

  .sl-count {
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
    min-width: 0;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 500;
    line-height: 1.3;
  }

  .sl-count.is-over {
    color: var(--ui-error);
  }

  .sl-tally {
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
  }

  .sl-dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
  }

  .sl-meter-dot.is-lit {
    background: var(--ui-error);
  }

  .sl-fill {
    transition: transform var(--t-quick) ease;
  }

  .sl-fill.is-over {
    background: var(--ui-error);
  }

  @media (prefers-reduced-motion: reduce) {
    .sl-fill {
      transition: none;
    }
  }
</style>
