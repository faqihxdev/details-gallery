<script lang="ts">
  import { onDestroy } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import {
    EMOJI,
    LIMIT,
    SAY_MS,
    START,
    asOneLine,
    characters,
    cutThrough,
    deleteFrom,
    fit,
    measure,
    nameOf,
    shown,
    type Unit,
  } from './characters';

  interface Props {
    unit: Unit;
    showCharacters?: boolean;
  }

  type Outcome = { text: string; tone?: 'hit' | 'miss' };

  let { unit, showCharacters = false }: Props = $props();

  // A card keeps its unit for its whole life.
  // svelte-ignore state_referenced_locally
  const whole = unit === 'characters';
  // svelte-ignore state_referenced_locally
  const uid = `wc-${unit}`;

  let fieldEl: HTMLInputElement | undefined = $state();
  let value = $state(START);
  let last = $state<{ cost: number; tone?: 'ok' | 'error' } | null>(null);
  let cutApart = $state(0);
  let outcome = $state<Outcome | null>(null);
  let said = $state('');

  /** Until the field has had focus the caret counts as being at the end, wherever the browser put it. */
  let placed = false;
  /** Where the character that is already in pieces starts, so deleting the rest of it is not counted again. */
  let brokenAt = -1;
  let pendingPaste = '';
  /** While the card itself edits the field, so its own events are not read as typing. */
  let own = false;
  let composedFrom: { head: string; tail: string } | null = null;
  let sayTimer = 0;
  let settleTimer = 0;

  const used = $derived(measure(value, unit));

  /** Emptied first, so the same words said twice are still read out twice. */
  function say(text: string, wait = 60) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), wait);
  }

  const countText = () => `${used} of ${LIMIT} characters used.`;

  function selection(): [string, string] {
    const el = fieldEl;
    if (!el || !placed) return [value, ''];
    return [value.slice(0, el.selectionStart ?? value.length), value.slice(el.selectionEnd ?? value.length)];
  }

  /**
   * Replaces part of the field, with the caret after it. While the field has focus it goes in as an
   * edit, so Ctrl+Z takes it back: setting the value empties the browser's undo list.
   */
  function write(from: number, to: number, text: string) {
    const el = fieldEl;
    if (!el) return;
    const wanted = value.slice(0, from) + text + value.slice(to);
    if (wanted !== el.value && document.activeElement === el) {
      own = true;
      el.setSelectionRange(from, to);
      document.execCommand(text ? 'insertText' : 'delete', false, text);
      own = false;
    }
    if (wanted !== el.value) el.value = wanted;
    el.setSelectionRange(from + text.length, from + text.length);
    value = wanted;
  }

  function noteCut(text: string, at: number): { start: number; left: string; whole: string } | null {
    const cut = cutThrough(text, at);
    if (!cut) {
      if (at <= brokenAt) brokenAt = -1;
      return null;
    }
    if (cut.start !== brokenAt) cutApart += 1;
    brokenAt = cut.start;
    return { ...cut, left: shown(text.slice(cut.start, at)) };
  }

  /** Bookkeeping after text went in between head and tail, whole or cut to what fits. */
  function inserted(head: string, text: string, kept: string, tail: string, quiet = false) {
    const cost = measure(text, unit);
    const room = LIMIT - measure(head + tail, unit);
    const seen = characters(text).length;
    const one = seen === 1;
    const plain = text.length === 1;
    const spare = (n: number) => (n > 0 ? `with room for ${n}` : 'with no room left');
    last = { cost, tone: cost > seen ? 'error' : whole && kept && text.length > seen ? 'ok' : undefined };
    const cut = kept && kept.length < text.length ? noteCut(head + text + tail, head.length + kept.length) : null;
    if (cut) {
      outcome = one
        ? { text: `Counted ${nameOf(text)} as ${cost} ${spare(room)}, and left ${cut.left}.`, tone: 'miss' }
        : { text: `Cut the text to fit, through ${nameOf(cut.whole)}, and left ${cut.left}.`, tone: 'miss' };
    } else if (kept.length < text.length) {
      if (!one && kept) outcome = { text: 'Cut the text to fit, between two characters.', tone: whole ? 'hit' : undefined };
      else if (!one) outcome = { text: `Full at ${LIMIT}, so the text was left out.` };
      else if (plain || whole) outcome = { text: `Full at ${LIMIT}, so ${nameOf(text)} was left out.` };
      else outcome = { text: `Counted ${nameOf(text)} as ${cost} ${spare(room)}, so it was left out.`, tone: 'miss' };
    } else if (one && !plain) {
      const left = LIMIT - used;
      outcome = {
        text: `Counted ${nameOf(text)} as ${cost}, ${spare(left)}${left > 0 ? ' more' : ''}.`,
        tone: whole ? 'hit' : 'miss',
      };
    } else outcome = null;

    if (fieldEl && (cut || kept.length < text.length)) playTactile(fieldEl, 'miss', 0.7);
    if (quiet) return;
    if (outcome) say(`${outcome.text} ${countText()}`);
    else say(countText(), SAY_MS);
  }

  function put(text: string, quiet = false) {
    const [head, tail] = selection();
    const kept = fit(head, text, tail, unit);
    write(head.length, value.length - tail.length, kept);
    inserted(head, text, kept, tail, quiet);
  }

  /** The delete key of the emoji panel. The one on the keyboard belongs to the browser. */
  export function erase(quiet = false) {
    const el = fieldEl;
    if (!el) return;
    const [head, tail] = selection();
    if (head.length + tail.length < value.length) {
      write(head.length, value.length - tail.length, '');
      outcome = { text: 'Deleted the selected text.' };
    } else if (!head) outcome = { text: 'Nothing left to delete.' };
    else {
      const at = deleteFrom(head, unit);
      const gone = head.slice(at);
      const cut = noteCut(head, at);
      // Told to delete part of a character, Chrome takes all of it, so what is left replaces the whole.
      const start = cut?.start ?? at;
      write(start, head.length, head.slice(start, at));
      if (cut) {
        outcome = gone === '\u200d' || gone === '\ufe0f'
          ? { text: `Took away 1 of the ${cut.whole.length} units in ${cut.left}, and it looks the same.`, tone: 'miss' }
          : { text: `Took away 1 of the ${cut.whole.length} units in ${nameOf(cut.whole)}, and left ${cut.left}.`, tone: 'miss' };
      } else if (whole && gone.length > 1) outcome = { text: `Deleted ${nameOf(gone)} in one press.`, tone: 'hit' };
      else outcome = { text: /\p{Surrogate}/u.test(gone) ? 'Deleted the broken half.' : `Deleted ${nameOf(gone)}.` };
    }
    playTactile(el, 'release', 0.5);
    if (!quiet) say(`${outcome.text} ${countText()}`);
  }

  function onBeforeInput(e: InputEvent) {
    if (own || !e.inputType.startsWith('insert') || e.isComposing || e.inputType === 'insertCompositionText') return;
    const text = asOneLine(e.data ?? e.dataTransfer?.getData('text/plain') ?? pendingPaste);
    pendingPaste = '';
    if (!text) return;
    const [head, tail] = selection();
    if (whole) {
      const kept = fit(head, text, tail, unit);
      if (kept === text) return void settle(() => inserted(head, text, text, tail));
      e.preventDefault();
      // What the letter before this one had to say is out of date.
      clearTimeout(settleTimer);
      write(head.length, value.length - tail.length, kept);
      inserted(head, text, kept, tail);
      return;
    }
    // The browser applies maxlength itself, and fires no input event when nothing fits.
    settle(() => {
      const now = fieldEl?.value ?? '';
      inserted(head, text, now.slice(head.length, Math.max(head.length, now.length - tail.length)), tail);
    });
  }

  function settle(act: () => void) {
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(act, 0);
  }

  function onInput(e: Event) {
    const type = (e as InputEvent).inputType ?? '';
    if (own || type.startsWith('insert')) return;
    outcome = null;
    brokenAt = -1;
    say(countText(), SAY_MS);
  }

  function onCompositionStart() {
    const [head, tail] = selection();
    composedFrom = { head, tail };
  }

  /** What an input method is composing is left alone until it is done. */
  function onCompositionEnd(e: CompositionEvent) {
    const from = composedFrom;
    composedFrom = null;
    settle(() => {
      if (!from || !fieldEl) return;
      const now = fieldEl.value;
      const there = now.slice(from.head.length, Math.max(from.head.length, now.length - from.tail.length));
      // The event has all of what was composed, and the field what maxlength kept of it.
      const text = e.data || there;
      if (!text) return;
      value = now;
      const kept = whole ? fit(from.head, text, from.tail, unit) : there;
      if (kept !== there) write(from.head.length, now.length - from.tail.length, kept);
      inserted(from.head, text, kept, from.tail);
    });
  }

  /** Pressing an emoji keeps the caret where it was, and does not open a phone's keyboard. */
  function keepFocus(e: MouseEvent) {
    if (document.activeElement === fieldEl) e.preventDefault();
  }

  /** From the tray, which reads out both cards at once. */
  export function add(text: string) {
    put(text, true);
  }

  export const report = (): string => outcome?.text ?? '';

  export function clear() {
    clearTimeout(sayTimer);
    clearTimeout(settleTimer);
    placed = false;
    value = START;
    last = null;
    cutApart = 0;
    brokenAt = -1;
    outcome = null;
    said = '';
  }

  onDestroy(() => {
    clearTimeout(sayTimer);
    clearTimeout(settleTimer);
  });
</script>

<div class="wc-person ui-well">
  <span class="wc-face" aria-hidden="true">N</span>
  <div class="wc-who">
    <p class="wc-name">Noor Haddad</p>
    <!-- On one line, as it keeps its spaces. -->
    <p class="wc-status"><span class="vh">{shown(value)}</span><span class:is-shown={whole && showCharacters} aria-hidden="true">{#if whole}{#each characters(value) as character, i (i)}<span class="wc-char">{character}</span>{/each}{:else}{value}{/if}</span></p>
  </div>
</div>

<div class="wc-form">
  <div class="wc-head">
    <label class="ui-label" for={`${uid}-field`}>Status</label>
    <p class="wc-count" id={`${uid}-count`}>
      <span class="vh">{countText()}</span><span aria-hidden="true">{used} / {LIMIT}</span>
    </p>
  </div>
  <input
    class="ui-field"
    id={`${uid}-field`}
    type="text"
    maxlength={whole ? undefined : LIMIT}
    autocomplete="off"
    spellcheck="false"
    aria-describedby={`${uid}-count`}
    bind:this={fieldEl}
    bind:value
    onfocus={() => (placed = true)}
    onpaste={(e) => (pendingPaste = e.clipboardData?.getData('text/plain') ?? '')}
    onbeforeinput={onBeforeInput}
    oninput={onInput}
    oncompositionstart={onCompositionStart}
    oncompositionend={onCompositionEnd}
  />
  <div class="wc-keys" role="group" aria-label="Emoji">
    {#each EMOJI as emoji (emoji.text)}
      <button type="button" class="wc-key" aria-label={`Add ${emoji.name}`} onmousedown={keepFocus} onclick={() => put(emoji.text)}>
        {emoji.text}
      </button>
    {/each}
    <button type="button" class="wc-key" aria-label="Delete" onmousedown={keepFocus} onclick={() => erase()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 5.5h11.4v13H8.6L3.4 12Z M11.8 9.4l5.2 5.2M17 9.4l-5.2 5.2" /></svg>
    </button>
  </div>
</div>

<p class="ui-stats">
  <span class="ui-stat">
    Last one counted as
    <span class="ui-count" class:is-ok={last?.tone === 'ok'} class:is-error={last?.tone === 'error'}>{last?.cost ?? '–'}</span>
  </span>
  <span class="ui-stat">
    Cut apart
    <span class="ui-count" class:is-error={cutApart > 0}>{cutApart}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    <span>{outcome.text}</span>
  {:else}
    <span class="ui-hint-pointer">Add the family, then press the delete key beside the emoji.</span>
    <span class="ui-hint-touch">Tap the family, then the delete key beside the emoji.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .wc-person {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    min-height: 104px;
    padding: var(--s-3) 14px;
  }

  .wc-face {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--ui-accent-strong);
    color: var(--ui-accent-ink);
    font-size: 1.125rem;
    font-weight: 700;
  }

  .wc-who {
    min-width: 0;
  }

  .wc-name {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 600;
    line-height: 1.4;
  }

  /* Room for the marks between two lines. */
  .wc-status {
    min-height: 1.6em;
    font-size: 1.375rem;
    font-weight: 500;
    line-height: 1.6;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  .wc-char {
    position: relative;
  }

  .is-shown .wc-char::after {
    content: '';
    position: absolute;
    left: 1px;
    right: 1px;
    bottom: -4px;
    height: 3px;
    border-radius: var(--r-pill);
    background: var(--ui-accent-vivid);
  }

  .wc-form {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: var(--s-2);
  }

  .wc-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-3);
  }

  .wc-count {
    color: var(--ui-ink);
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  .wc-keys {
    display: flex;
    gap: var(--s-1);
  }

  .wc-key {
    flex: 1 1 0;
    display: grid;
    place-items: center;
    min-width: 0;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: var(--r-control);
    background: var(--ui-sunken);
    color: var(--ui-ink);
    font-size: 1.375rem;
    line-height: 1;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color var(--t-quick) ease,
      transform var(--t-spring) var(--ease-spring);
  }

  .wc-key svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (hover: hover) and (pointer: fine) {
    .wc-key:hover {
      background: var(--ui-line);
    }
  }

  .wc-key:active {
    transform: scale(0.94);
    transition: transform var(--t-press) var(--ease-press);
  }

  @media (prefers-reduced-motion: reduce) {
    .wc-key:active {
      transform: none;
      background: var(--ui-line);
    }
  }
</style>
