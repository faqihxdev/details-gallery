<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { AFTER_COMPOSITION_MS, candidatesFor, count, isImeKey, settle, toKana } from './ime';

  interface Props {
    mode: 'eager' | 'guarded';
    /** The card's own Japanese input is on. */
    simulated: boolean;
    showState?: boolean;
    /** Called when the visitor steps into the field while the tray is typing into it. */
    ontakeover?: () => void;
  }

  /** A word being written with the card's own IME: the kana so far, and the kanji on offer once Space is pressed. */
  interface Composition {
    before: string;
    after: string;
    kana: string;
    rest: string;
    candidates: string[];
    index: number;
  }

  interface Message {
    id: number;
    text: string;
    early: boolean;
  }

  type Last = { kind: 'confirmed' | 'sent' | 'early'; text: string } | null;

  const SLOTS = 4;
  const JAPANESE = /[぀-ヿ一-鿿]/;

  let { mode, simulated, showState = false, ontakeover }: Props = $props();

  let inputEl: HTMLInputElement | undefined = $state();
  let mirrorEl: HTMLDivElement | undefined = $state();
  let threadEl: HTMLUListElement | undefined = $state();
  let value = $state('');
  let comp = $state<Composition | null>(null);
  let realComposing = $state(false);
  let messages = $state<Message[]>([]);
  let enters = $state(0);
  let kept = $state(0);
  let last = $state<Last>(null);
  let driven = $state(false);
  let said = $state('');

  let realWord = '';
  let endedAt = -Infinity;

  const guarded = $derived(mode === 'guarded');
  const fieldId = $derived(`ime-${mode}`);
  const helpId = $derived(`ime-${mode}-help`);
  const early = $derived(messages.filter((m) => m.early).length);
  const shown = $derived(comp ? (comp.candidates.length ? comp.candidates[comp.index] : comp.kana + comp.rest) : '');
  const composing = $derived(comp !== null || realComposing);
  const choosing = $derived(Boolean(comp?.candidates.length));
  const visible = $derived(messages.slice(-SLOTS));

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } => {
    if (!last) return { text: '' };
    if (!guarded) {
      if (early > 1) return { text: `Sent ${count(early, 'message')} too early, a word at a time.`, tone: 'miss' };
      if (early === 1) return { text: `The Enter that confirmed “${messages.find((m) => m.early)?.text}” sent it too.`, tone: 'miss' };
      return { text: `Sent “${last.text}”.` };
    }
    if (last.kind === 'confirmed') return { text: `Enter confirmed “${last.text}”. Press Enter again to send.` };
    if (kept > 0) return { text: `Sent “${last.text}” in one piece. Enter confirmed ${count(kept, 'word')} first.`, tone: 'hit' };
    return { text: `Sent “${last.text}”.` };
  });

  /** Writes the field by hand, so the caret is in place before the key that caused it does anything else. */
  function write(next: string, caret: number) {
    value = next;
    if (!inputEl) return;
    inputEl.value = next;
    inputEl.setSelectionRange(caret, caret);
    void tick().then(() => {
      if (mirrorEl && inputEl) mirrorEl.scrollLeft = inputEl.scrollLeft;
    });
  }

  function render() {
    if (!comp) return;
    write(comp.before + shown + comp.after, comp.before.length + shown.length);
  }

  /** Ends the word in the field as it stands, as a real IME does on Enter, a click or leaving the field. */
  function finish(): string {
    if (!comp) return '';
    const word = comp.candidates.length ? comp.candidates[comp.index] : comp.kana + settle(comp.rest);
    const { before, after } = comp;
    comp = null;
    write(before + word + after, before.length + word.length);
    return word;
  }

  function letter(char: string) {
    if (!comp) {
      const start = inputEl?.selectionStart ?? value.length;
      const end = inputEl?.selectionEnd ?? start;
      comp = { before: value.slice(0, start), after: value.slice(end), kana: '', rest: '', candidates: [], index: 0 };
    } else if (comp.candidates.length) {
      comp.before += comp.candidates[comp.index];
      comp.kana = '';
      comp.rest = '';
      comp.candidates = [];
    }
    const read = toKana(comp.rest + char);
    comp.kana += read.kana;
    comp.rest = read.rest;
    render();
  }

  function convert() {
    if (!comp) return;
    if (comp.candidates.length) return cycle(1);
    comp.kana += settle(comp.rest);
    comp.rest = '';
    if (!comp.kana) return;
    comp.candidates = candidatesFor(comp.kana);
    comp.index = 0;
    render();
    if (inputEl) playTactile(inputEl, 'detent', 0.6);
  }

  function cycle(step: number) {
    if (!comp?.candidates.length) return;
    const n = comp.candidates.length;
    comp.index = (comp.index + step + n) % n;
    render();
    if (inputEl) playTactile(inputEl, 'detent', 0.6);
  }

  function back() {
    if (!comp) return;
    if (comp.candidates.length) comp.candidates = [];
    else if (comp.rest) comp.rest = comp.rest.slice(0, -1);
    else comp.kana = [...comp.kana].slice(0, -1).join('');
    if (comp.kana || comp.rest || comp.candidates.length) return render();
    cancel();
  }

  function cancel() {
    if (!comp) return;
    const { before, after } = comp;
    comp = null;
    write(before + after, before.length);
  }

  function send(early: boolean) {
    const text = value.trim();
    if (!text) return;
    messages.push({ id: messages.length + 1, text, early });
    last = { kind: early ? 'early' : 'sent', text };
    said = early ? `Sent “${text}” too early.` : `Sent “${text}”.`;
    write('', 0);
    if (threadEl) playTactile(threadEl, 'drop', 0.6);
  }

  /**
   * The detail. An Enter that ends a word reaches the page as a keydown with isComposing set,
   * or keyCode 229 in older engines. Safari ends the composition first and sends the Enter
   * just after, so an Enter that close behind compositionend counts as part of it too.
   */
  function enter(ime: boolean) {
    enters += 1;
    const word = comp ? finish() : realWord;
    if (!guarded) {
      send(ime);
      return;
    }
    if (ime) {
      kept += 1;
      if (word) {
        last = { kind: 'confirmed', text: word };
        said = `Confirmed “${word}”.`;
      }
      if (inputEl) playTactile(inputEl, 'select');
      return;
    }
    send(false);
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) {
      finish();
      return;
    }
    const realIme = e.isComposing || e.keyCode === 229;
    if (e.key === 'Enter') {
      if (!realIme) e.preventDefault();
      const justEnded = performance.now() - endedAt < AFTER_COMPOSITION_MS;
      enter(comp !== null || realIme || justEnded);
      return;
    }
    if (realIme || !simulated) return;
    if (comp) {
      if (e.key === ' ') {
        e.preventDefault();
        return convert();
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        return back();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (comp.candidates.length) {
          comp.candidates = [];
          return render();
        }
        return cancel();
      }
      if (comp.candidates.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault();
        return cycle(e.key === 'ArrowDown' ? 1 : -1);
      }
    }
    if (isImeKey(e.key)) {
      e.preventDefault();
      letter(e.key.toLowerCase());
      return;
    }
    if (comp && e.key !== 'Shift') finish();
  }

  function onInput() {
    comp = null;
    value = inputEl?.value ?? '';
  }

  function onFocus() {
    if (driven) ontakeover?.();
  }

  function onCompositionStart() {
    finish();
    realComposing = true;
    realWord = '';
  }

  function onCompositionUpdate(e: CompositionEvent) {
    realWord = e.data;
  }

  function onCompositionEnd(e: CompositionEvent) {
    realComposing = false;
    realWord = e.data;
    endedAt = performance.now();
  }

  function onSend() {
    finish();
    send(false);
    inputEl?.focus();
  }

  /** One key from the tray, typed with the card's own IME whether or not the visitor has it on. */
  export function press(key: string) {
    driven = true;
    if (key === 'Enter') enter(comp !== null);
    else if (key === ' ' && comp) convert();
    else letter(key);
  }

  export function release() {
    driven = false;
  }

  export function clear() {
    driven = false;
    comp = null;
    realComposing = false;
    messages = [];
    enters = 0;
    kept = 0;
    last = null;
    said = '';
    write('', 0);
  }
</script>

<div class="chat">
  <ul class="thread ui-well" style:--rows={SLOTS} aria-label="Sent messages" bind:this={threadEl}>
    {#each visible as message (message.id)}
      <li class="message">
        {#if message.early}
          <span class="message-tag">Too early</span>
        {/if}
        <span class="bubble" lang={JAPANESE.test(message.text) ? 'ja' : undefined}>{message.text}</span>
      </li>
    {:else}
      <li class="message is-empty">No messages yet.</li>
    {/each}
  </ul>

  <div class="compose">
    <div class="box">
      <label class="vh" for={fieldId}>Message</label>
      <input
        class="ui-field field"
        class:is-composing={comp !== null}
        class:is-driven={driven}
        id={fieldId}
        type="text"
        placeholder="Message"
        autocomplete="off"
        autocapitalize="none"
        spellcheck="false"
        enterkeyhint="send"
        aria-describedby={helpId}
        bind:this={inputEl}
        onkeydown={onKeydown}
        oninput={onInput}
        onfocus={onFocus}
        onblur={() => finish()}
        onpointerdown={() => finish()}
        oncompositionstart={onCompositionStart}
        oncompositionupdate={onCompositionUpdate}
        oncompositionend={onCompositionEnd}
      />
      {#if comp}
        <div class="mirror" aria-hidden="true" bind:this={mirrorEl}>
          <span>{comp.before}</span><span class="word" class:is-choosing={choosing} lang="ja">{shown}</span><span>{comp.after}</span>
        </div>
      {/if}
    </div>
    <button type="button" class="ui-btn ui-btn-primary send" aria-label="Send" onclick={onSend}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3.5M3.8 7.6 8 3.4l4.2 4.2" /></svg>
    </button>
  </div>
  <p class="ui-help help" id={helpId}>
    {#if simulated}
      Letters become kana. Space picks a word, Enter confirms it.
    {:else}
      Your own keyboard, with its own input method.
    {/if}
  </p>
</div>

{#if guarded}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={composing}></span>
    <span class="ui-meter-label">{choosing ? 'Choosing a word' : composing ? 'Composing' : 'Not composing'}</span>
    <span class="spacer"></span>
    <span class="ui-meter-note">Enter</span>
    <span class="ui-meter-value">{composing ? 'confirms' : 'sends'}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Enters <span class="ui-count">{enters}</span></span>
  <span class="ui-stat">
    Sent
    <span
      class="ui-count"
      class:is-error={!guarded && early > 0}
      class:is-ok={guarded && kept > 0 && messages.length > 0}
    >
      {messages.length}
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else if simulated}
    <span class="ui-hint-pointer">Type nihongo, press Space, then Enter.</span>
    <span class="ui-hint-touch">Tap Type it for me.</span>
  {:else}
    <span class="ui-hint-pointer">Write a word with your own IME, then press Enter.</span>
    <span class="ui-hint-touch">Tap Type it for me.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .chat {
    flex: none;
    display: grid;
    gap: 10px;
  }

  /* A fixed number of slots, so the window is the same height however many messages arrive. */
  .thread {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    height: calc(var(--rows) * 34px + 8px);
    padding: 4px 0;
    overflow: hidden;
  }

  .message {
    flex: none;
    height: 34px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--s-2);
    min-width: 0;
    padding: 0 var(--s-2);
    animation: message-in var(--t-settle) var(--ease-settle) both;
  }

  .message.is-empty {
    flex: 1;
    justify-content: center;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    animation: none;
  }

  .bubble {
    min-width: 0;
    padding: 3px 11px;
    border-radius: 14px 14px 4px 14px;
    background: var(--ui-accent-strong);
    color: var(--ui-ink);
    font-size: var(--fs-small);
    font-weight: 500;
    line-height: 1.5;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .message-tag {
    flex: none;
    padding: 2px 6px;
    line-height: 1.3;
    border-radius: var(--r-chip);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-error) 45%, transparent);
    color: var(--ui-error);
    font-size: var(--fs-micro);
    font-weight: 600;
  }

  .compose {
    display: flex;
    gap: var(--s-2);
  }

  .box {
    position: relative;
    flex: 1;
    min-width: 0;
  }

  .field.is-composing {
    color: transparent;
  }

  .field.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  /* Draws the field's text while a word is being written, so the word can carry an IME's underline. */
  .mirror {
    position: absolute;
    inset: 0;
    padding: 0 14px;
    overflow: hidden;
    color: var(--ui-ink);
    font-size: 1rem;
    line-height: 48px;
    white-space: pre;
    pointer-events: none;
  }

  .word {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 5px;
  }

  .word.is-choosing {
    border-radius: 3px;
    background: var(--ui-accent-soft);
    text-decoration-thickness: 2.5px;
  }

  .send {
    flex: none;
    width: 48px;
    min-height: 48px;
    padding: 0;
  }

  .help {
    min-height: 1.45em;
  }

  .spacer {
    flex: 1;
  }

  .ui-meter-value {
    min-width: 4.4em;
    font-family: inherit;
    font-size: var(--fs-small);
    font-weight: 600;
  }

  @keyframes message-in {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .message {
      animation: none;
    }
  }
</style>
