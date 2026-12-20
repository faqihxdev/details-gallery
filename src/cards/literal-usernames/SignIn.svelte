<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import PhoneKeys from './PhoneKeys.svelte';
  import { ACCOUNT, guesses, startsSentence, wordBefore, type Mode } from './keyboard';

  interface Props {
    mode: Mode;
    showState?: boolean;
    /** Called when the visitor types while the tray is typing. */
    ontakeover?: () => void;
  }

  type Tone = 'hit' | 'miss';

  let { mode, showState = false, ontakeover }: Props = $props();

  const literal = $derived(mode === 'literal');
  const fieldId = $derived(`lu-${mode}`);

  let inputEl: HTMLInputElement | undefined = $state();
  let buttonEl: HTMLButtonElement | undefined = $state();
  let value = $state('');
  let caret = $state(0);
  /** Shift pressed by hand for one letter, or pressed to cancel the capital the keyboard was about to add. */
  let shiftOnce = $state(false);
  let shiftCancelled = $state(false);
  let lit = $state('');
  let tries = $state(0);
  let changed = $state(0);
  /** The words the keyboard put in since the field was last empty. */
  let fixes: string[] = [];
  let capitalised = false;
  /** The last word came from the phone's own keyboard or a paste, which the card does not correct again. */
  let ownWord = false;
  let outcome = $state<{ text: string; tone?: Tone } | null>(null);
  let driven = $state(false);
  let said = $state('');

  /** Words the keyboard already corrected once; put back by hand, they stay. */
  let refused = new Set<string>();
  let litTimer = 0;
  let sayTimer = 0;
  /** A phone's own keyboard types here, so the card steps aside and lets it do what it does. */
  let touch = false;

  const before = $derived(value.slice(0, caret));
  const autoShift = $derived(!literal && startsSentence(before) && !shiftCancelled);
  const shift = $derived(autoShift || shiftOnce);
  const word = $derived(wordBefore(before));
  const offered = $derived(literal || refused.has(word.toLowerCase()) ? [] : guesses(word));

  const hint = $derived.by((): { text: string; tone?: Tone } => {
    if (outcome) return outcome;
    if (value !== '') return { text: 'Press Sign in.' };
    return { text: '' };
  });

  /** Quiet while the tray types: the tray reads out both cards at once. */
  function sayNow(text: string) {
    if (driven) return;
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function light(key: string) {
    clearTimeout(litTimer);
    lit = key;
    litTimer = window.setTimeout(() => (lit = ''), 150);
  }

  function selection(): [number, number] {
    if (!inputEl || document.activeElement !== inputEl) return [value.length, value.length];
    return [inputEl.selectionStart ?? value.length, inputEl.selectionEnd ?? value.length];
  }

  function write(next: string, at: number) {
    value = next;
    caret = at;
    if (next === '') {
      fixes = [];
      capitalised = false;
      ownWord = false;
      refused = new Set();
    }
    if (!inputEl) return;
    inputEl.value = next;
    if (document.activeElement === inputEl) inputEl.setSelectionRange(at, at);
  }

  function edited() {
    outcome = null;
  }

  /**
   * The detail, by its absence: the keyboard swaps a word it does not know for one it does.
   * Returns the text and what was said about it, or an empty note when nothing changed.
   */
  function autocorrect(text: string): { text: string; note: string } {
    const typed = wordBefore(text);
    if (literal || ownWord || refused.has(typed.toLowerCase())) return { text, note: '' };
    const best = guesses(typed)[0];
    if (!best) return { text, note: '' };
    refused.add(typed.toLowerCase());
    refused.add(best.toLowerCase());
    fixes.push(best);
    changed += 1;
    return { text: text.slice(0, text.length - typed.length) + best, note: `Corrected ${typed} to ${best}.` };
  }

  function insert(text: string) {
    let [start, end] = selection();
    let head = value.slice(0, start);
    const tail = value.slice(end);
    if (text === ' ') {
      const fixed = autocorrect(head);
      head = fixed.text;
      if (fixed.note) sayNow(fixed.note);
    } else if (/^[a-z]$/.test(text)) {
      const auto = !literal && startsSentence(head) && !shiftCancelled;
      if (auto || shiftOnce) text = text.toUpperCase();
      if (auto && !shiftOnce) {
        capitalised = true;
        changed += 1;
      }
    }
    ownWord = false;
    shiftOnce = false;
    shiftCancelled = false;
    start = head.length + text.length;
    write(head + text + tail, start);
    edited();
  }

  function erase() {
    const [start, end] = selection();
    if (start === end && start === 0) return;
    const from = start === end ? start - 1 : start;
    write(value.slice(0, from) + value.slice(end), from);
    edited();
  }

  function toggleShift() {
    if (shift) {
      if (autoShift) shiftCancelled = true;
      shiftOnce = false;
    } else shiftOnce = true;
  }

  function signIn() {
    tries += 1;
    const [start, end] = selection();
    const at = start === end ? start : value.length;
    const fixed = autocorrect(value.slice(0, at));
    if (fixed.note) write(fixed.text + value.slice(at), fixed.text.length);
    const sent = value.trim();
    if (sent === '') {
      outcome = { text: 'Asked for a username, since the field was empty.' };
      sayNow('Not signed in. Enter a username.');
      if (inputEl) {
        playTactile(inputEl, 'miss', 0.8);
        inputEl.focus();
      }
      return;
    }
    if (sent === ACCOUNT) {
      outcome = { text: `Signed in as ${sent}, as typed.`, tone: 'hit' };
      sayNow(`Signed in as ${sent}.`);
      if (buttonEl) playTactile(buttonEl, 'select');
      return;
    }
    const capital = capitalised && /\p{Lu}/u.test(sent);
    const corrected = fixes.some((w) => new RegExp(`\\b${w}\\b`).test(sent));
    const how = capital && corrected ? 'capitalised and corrected' : capital ? 'capitalised' : corrected ? 'corrected' : '';
    outcome = how
      ? { text: `Sent “${sent}”, ${how} by the keyboard. No account has that name.`, tone: 'miss' }
      : { text: `No account is called “${sent}”. Try ${ACCOUNT}.` };
    sayNow(`${fixed.note ? `${fixed.note} ` : ''}Not signed in. No account is called ${sent}.`);
    if (buttonEl) playTactile(buttonEl, 'miss', 0.8);
  }

  function key(k: string) {
    light(k);
    if (k === 'shift') return toggleShift();
    if (k === 'back') return erase();
    if (k === 'go') return signIn();
    insert(k);
  }

  function onDrawnKey(k: string) {
    if (driven) ontakeover?.();
    key(k);
  }

  function onBeforeInput(e: InputEvent) {
    if (driven) ontakeover?.();
    if (touch || e.isComposing || e.inputType !== 'insertText' || !e.data || !e.cancelable) return;
    e.preventDefault();
    for (const ch of e.data) {
      light(ch.toLowerCase());
      insert(ch);
    }
  }

  function onInput(e: Event) {
    value = inputEl?.value ?? '';
    caret = inputEl?.selectionStart ?? value.length;
    if (e instanceof InputEvent && e.inputType.startsWith('insert')) ownWord = true;
    if (value === '') write('', 0);
    edited();
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Backspace') light('back');
    else if (e.key === 'Enter') light('go');
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (driven) ontakeover?.();
    signIn();
  }

  const syncCaret = () => {
    if (inputEl) caret = inputEl.selectionStart ?? value.length;
  };

  /** One key from the tray. */
  export function press(k: string) {
    driven = true;
    key(k);
  }

  export function release() {
    driven = false;
  }

  export function clear() {
    clearTimeout(sayTimer);
    clearTimeout(litTimer);
    lit = '';
    driven = false;
    shiftOnce = false;
    shiftCancelled = false;
    tries = 0;
    changed = 0;
    outcome = null;
    said = '';
    write('', 0);
  }

  onMount(() => {
    touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    return () => {
      clearTimeout(litTimer);
      clearTimeout(sayTimer);
    };
  });
</script>

<form class="bed" novalidate onsubmit={onSubmit}>
  <label class="ui-label" for={fieldId}>Username</label>
  <div class="line">
    <input
      class="ui-field"
      class:is-driven={driven}
      id={fieldId}
      type="text"
      autocomplete="username"
      autocapitalize={literal ? 'none' : undefined}
      autocorrect={literal ? 'off' : undefined}
      spellcheck={literal ? 'false' : undefined}
      enterkeyhint="go"
      bind:this={inputEl}
      onbeforeinput={onBeforeInput}
      oninput={onInput}
      onkeydown={onKeydown}
      onkeyup={syncCaret}
      onclick={syncCaret}
      onselect={syncCaret}
      onfocus={() => driven && ontakeover?.()}
      onblur={() => (caret = value.length)}
    />
    <button type="submit" class="ui-btn ui-btn-primary go" bind:this={buttonEl}>Sign in</button>
  </div>
</form>

<PhoneKeys {shift} typed={word} guesses={offered} picks={offered.length > 0} {lit} onkey={onDrawnKey} />

{#if literal}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={value !== ''}></span>
    <span class="ui-meter-label">Capitals and corrections</span>
    <span class="ui-meter-value">Off</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Tries <span class="ui-count">{tries}</span></span>
  <span class="ui-stat">
    Changed by keyboard
    <span class="ui-count" class:is-error={changed > 0} class:is-ok={literal && outcome?.tone === 'hit'}>{changed}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Type {ACCOUNT} and press Sign in.</span>
    <span class="ui-hint-touch">Type {ACCOUNT}, or tap Type {ACCOUNT} for me below.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .bed {
    flex: none;
    display: grid;
    gap: var(--s-2);
  }

  .line {
    display: flex;
    gap: var(--s-2);
  }

  .line .ui-field {
    flex: 1;
    min-width: 0;
  }

  .ui-field.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  .go {
    flex: none;
    min-height: 48px;
  }

  .ui-meter-value {
    margin-left: auto;
    font-family: inherit;
    font-size: var(--fs-small);
    font-weight: 600;
  }
</style>
