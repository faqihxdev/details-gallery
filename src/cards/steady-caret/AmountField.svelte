<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { START, digitsBefore, digitsOf, reformat, stepOver, type Effect, type Mode, type Result } from './amount';

  interface Props {
    mode: Mode;
    showState?: boolean;
    /** Called when the visitor steps into the field while the tray is typing into it. */
    ontakeover?: () => void;
  }

  let { mode, showState = false, ontakeover }: Props = $props();

  const steady = $derived(mode === 'steady');
  const fieldId = $derived(`sc-${mode}`);
  const helpId = $derived(`sc-${mode}-help`);

  let inputEl: HTMLInputElement | undefined = $state();
  let value = $state(START);
  let caret = $state(START.length);
  let focused = $state(false);
  let driven = $state(false);
  let keys = $state(0);
  let jumps = $state(0);
  let ignored = $state(0);
  let last = $state<Effect | null>(null);
  let outcome = $state<{ text: string; hit: boolean } | null>(null);
  let said = $state('');
  let sayTimer = 0;

  /** The real caret only shows in a focused field, so a run draws one, and leaves it where it ended. */
  const drawn = $derived(driven || (outcome !== null && !focused));
  const digitCount = $derived(digitsOf(value).length);
  const caretDigits = $derived(digitsBefore(value, caret));
  const times = (n: number) => `${n} ${n === 1 ? 'time' : 'times'}`;

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } => {
    if (outcome) return { text: outcome.text, tone: outcome.hit ? 'hit' : 'miss' };
    if (keys === 0) return { text: '' };
    if (!steady) {
      if (last === 'ignored') return { text: 'Backspace took only the comma, which came straight back.', tone: 'miss' };
      if (last === 'jumped') return { text: 'The commas moved and the caret jumped to the end.', tone: 'miss' };
      if (jumps > 0) return { text: `The caret has jumped to the end ${times(jumps)}.`, tone: 'miss' };
      return { text: 'Nothing moved. Try just after a digit in the middle.' };
    }
    if (last === 'stepped') return { text: 'Backspace stepped over the comma and took the digit before it.', tone: 'hit' };
    if (last === 'moved') return { text: 'The commas moved and the caret stayed by your digit.', tone: 'hit' };
    if (last === 'full') return { text: 'Nine digits is the most it takes.' };
    return { text: 'Nothing moved. Try just after a digit in the middle.' };
  });

  /** Read out once typing pauses, so a screen reader is not interrupted on every key. */
  function announce() {
    clearTimeout(sayTimer);
    sayTimer = window.setTimeout(() => (said = hint.text), 900);
  }

  function apply(result: Result) {
    keys += 1;
    outcome = null;
    last = result.effect;
    value = result.value;
    caret = result.caret;
    if (inputEl && inputEl.value !== result.value) inputEl.value = result.value;
    if (steady) inputEl?.setSelectionRange(caret, caret);
    if (result.jumped) jumps += 1;
    if (result.effect === 'ignored') ignored += 1;
    if (inputEl && (result.jumped || result.effect === 'ignored')) playTactile(inputEl, 'miss', 0.6);
    else if (inputEl && result.effect === 'stepped') playTactile(inputEl, 'detent', 0.7);
    if (!driven) announce();
  }

  function onBeforeInput(e: InputEvent) {
    if (!steady || !inputEl) return;
    const start = inputEl.selectionStart ?? 0;
    if (start !== inputEl.selectionEnd) return;
    const forward = e.inputType === 'deleteContentForward';
    if (!forward && e.inputType !== 'deleteContentBackward') return;
    const step = stepOver(inputEl.value, start, forward);
    if (!step) return;
    e.preventDefault();
    apply(step);
  }

  function onInput(e: Event) {
    if (!inputEl) return;
    const deleting = e instanceof InputEvent && e.inputType.startsWith('delete');
    const at = inputEl.selectionStart ?? inputEl.value.length;
    apply(reformat(mode, value, inputEl.value, at, deleting));
  }

  function track() {
    if (inputEl && document.activeElement === inputEl) caret = inputEl.selectionStart ?? caret;
  }

  function onFocus() {
    focused = true;
    if (driven) ontakeover?.();
    track();
  }

  onMount(() => {
    document.addEventListener('selectionchange', track);
    return () => {
      document.removeEventListener('selectionchange', track);
      clearTimeout(sayTimer);
    };
  });

  export function place(at: number) {
    driven = true;
    caret = at;
  }

  /** Does what a key does in the browser, then lets the field reformat as it would. */
  export function press(key: string) {
    driven = true;
    if (key === 'Backspace') {
      const step = steady ? stepOver(value, caret, false) : null;
      if (step) return apply(step);
      if (caret === 0) return;
      const raw = value.slice(0, caret - 1) + value.slice(caret);
      apply(reformat(mode, value, raw, caret - 1, true));
      return;
    }
    const raw = value.slice(0, caret) + key + value.slice(caret);
    apply(reformat(mode, value, raw, caret + 1, false));
  }

  export function finish(goal: string, done: string) {
    driven = false;
    const hit = value === goal;
    outcome = { text: hit ? `${done} and got ${value}.` : `${done} and got ${value}, not ${goal}.`, hit };
    said = outcome.text;
  }

  export function release() {
    driven = false;
  }

  export function reset() {
    driven = false;
    value = START;
    caret = START.length;
    if (inputEl) inputEl.value = START;
    keys = 0;
    jumps = 0;
    ignored = 0;
    last = null;
    outcome = null;
    said = '';
    clearTimeout(sayTimer);
  }
</script>

<div class="bed">
  <label class="ui-label" for={fieldId}>Amount</label>
  <div class="wrap">
    <input
      class="ui-field field"
      class:is-driven={driven}
      id={fieldId}
      type="text"
      inputmode="numeric"
      autocomplete="off"
      spellcheck="false"
      enterkeyhint="done"
      aria-describedby={helpId}
      {value}
      bind:this={inputEl}
      onbeforeinput={onBeforeInput}
      oninput={onInput}
      onfocus={onFocus}
      onblur={() => (focused = false)}
    />
    <span class="mirror" aria-hidden="true">
      <span class="before">{value.slice(0, caret)}</span><i
        class="mark"
        class:is-ghost={drawn}
        class:is-tag={steady && showState && (focused || drawn)}
      ></i>
    </span>
  </div>
  <p class="ui-help help" id={helpId}>Commas go in as you type.</p>
  <p class="vh" role="status">{said}</p>
</div>

{#if steady}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={focused || driven}></span>
    <span class="ui-meter-label">Caret after</span>
    <span class="ui-meter-value">{caretDigits} of {digitCount} {digitCount === 1 ? 'digit' : 'digits'}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">
    Caret jumps
    <span class="ui-count" class:is-error={jumps > 0} class:is-ok={keys > 0 && jumps === 0}>{jumps}</span>
  </span>
  <span class="ui-stat">
    Ignored keys
    <span class="ui-count" class:is-error={ignored > 0} class:is-ok={keys > 0 && ignored === 0}>{ignored}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Click just after the 5, press Backspace and type 7.</span>
    <span class="ui-hint-touch">Tap just after the 5, delete it and type 7, or tap Fix the 5.</span>
  {/if}
</p>

<style>
  .bed {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: var(--s-4) 0 var(--s-2);
  }

  .wrap {
    position: relative;
    margin-top: var(--s-2);
  }

  .field.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  /* Holds the text up to the caret, invisibly, so a mark can sit where the caret is. */
  .mirror {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    padding: 0 14px;
    overflow: hidden;
    font-size: 1rem;
    font-variant-numeric: tabular-nums;
    letter-spacing: normal;
    white-space: pre;
    pointer-events: none;
  }

  .before {
    visibility: hidden;
  }

  .mark {
    position: relative;
    align-self: stretch;
    width: 0;
  }

  .mark.is-ghost::before {
    content: '';
    position: absolute;
    top: 13px;
    bottom: 13px;
    left: -1px;
    width: 2px;
    border-radius: 1px;
    background: var(--ui-accent);
  }

  .mark.is-tag::after {
    content: '';
    position: absolute;
    bottom: 4px;
    left: -5px;
    width: 10px;
    height: 5px;
    background: var(--ui-accent-vivid);
    clip-path: polygon(50% 0, 100% 100%, 0 100%);
  }

  .help {
    margin-top: 6px;
  }

  .ui-meter-value {
    margin-left: auto;
  }
</style>
