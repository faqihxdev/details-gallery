<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import {
    CODE,
    ERROR_TEXT,
    HELP_TEXT,
    LABEL,
    LENGTH,
    OK_TEXT,
    SHORT_TEXT,
    count,
    onlyDigits,
    quote,
  } from './code';

  interface Props {
    mode: 'split' | 'single';
    showField?: boolean;
  }

  type Status = 'quiet' | 'short' | 'error' | 'ok';
  type CaretAt = 'mid' | 'start' | 'end';
  type Note =
    | { kind: 'none' }
    | { kind: 'typing' }
    | { kind: 'cut'; pasted: string; landed: string }
    | { kind: 'kept'; pasted: string }
    | { kind: 'stuck-back' }
    | { kind: 'stuck-arrow' };

  const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Fn']);

  let { mode, showField = false }: Props = $props();

  const single = $derived(mode === 'single');
  const fieldId = $derived(`otc-${mode}`);
  const messageId = $derived(`otc-${mode}-message`);

  let inputEl: HTMLInputElement | undefined = $state();
  let value = $state('');
  let selStart = $state(0);
  let selEnd = $state(0);
  let focused = $state(false);

  let boxEls: HTMLInputElement[] = $state([]);
  let cells = $state<string[]>(Array(LENGTH).fill(''));

  let keys = $state(0);
  let pastes = $state(0);
  let status = $state<Status>('quiet');
  let note = $state<Note>({ kind: 'none' });
  let said = $state('');
  let lastWasPaste = $state(false);

  const boxes = $derived(
    Array.from({ length: LENGTH }, (_, i) => {
      const digit = value[i] ?? '';
      const collapsed = selStart === selEnd;
      let caret: CaretAt | null = null;
      if (focused && collapsed) {
        if (i === selStart) caret = digit ? 'start' : 'mid';
        else if (selStart === LENGTH && i === LENGTH - 1) caret = 'end';
      }
      const selected = focused && !collapsed && i >= selStart && i < selEnd;
      return { digit, caret, selected };
    }),
  );

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } => {
    if (status === 'ok') {
      if (!single) return { text: `Accepted, one box at a time, after ${count(keys, 'key')}.` };
      return lastWasPaste
        ? { text: 'Accepted. One paste filled all six boxes.', tone: 'hit' }
        : { text: 'Accepted, typed into one field.', tone: 'hit' };
    }
    if (status === 'error') {
      return single
        ? { text: 'Six digits, but not the code in the message.' }
        : { text: 'Six characters, but not the code in the message.', tone: 'miss' };
    }
    switch (note.kind) {
      case 'cut':
        return note.landed
          ? { text: `Pasted ${quote(note.pasted)}. Only “${note.landed}” went in.`, tone: 'miss' }
          : { text: `Pasted ${quote(note.pasted)}. Nothing went in: the box was full.`, tone: 'miss' };
      case 'kept': {
        const digits = onlyDigits(note.pasted).slice(0, LENGTH);
        return digits
          ? { text: `Pasted ${quote(note.pasted)}. Kept the digits, ${digits}.`, tone: 'hit' }
          : { text: `Pasted ${quote(note.pasted)}. No digits in it, so nothing went in.` };
      }
      case 'stuck-back':
        return { text: 'Backspace in an empty box goes nowhere.', tone: 'miss' };
      case 'stuck-arrow':
        return { text: 'Arrow keys stay inside one box.', tone: 'miss' };
      case 'typing':
        return single
          ? { text: 'One field: Backspace, arrows and selection work as in any other.' }
          : { text: 'Each box takes one character, then moves you on.' };
    }
    return { text: '' };
  });

  function setStatus(next: Status) {
    if (next === status) return;
    status = next;
    said = next === 'ok' ? OK_TEXT : next === 'error' ? ERROR_TEXT : next === 'short' ? SHORT_TEXT : '';
    const target = single ? inputEl : boxEls[0];
    if (!target) return;
    if (next === 'ok') playTactile(target, 'select');
    else if (next !== 'quiet') playTactile(target, 'miss', 0.8);
  }

  function settle() {
    const complete = single ? value.length === LENGTH : cells.every(Boolean);
    const entered = single ? value : cells.join('');
    setStatus(complete ? (entered === CODE ? 'ok' : 'error') : 'quiet');
  }

  function countKey(e: KeyboardEvent) {
    if (!MODIFIERS.has(e.key)) keys += 1;
  }

  /* ---------- One field (With) ---------- */

  function sync() {
    if (!inputEl) return;
    selStart = inputEl.selectionStart ?? value.length;
    selEnd = inputEl.selectionEnd ?? selStart;
  }

  function write(next: string, caret: number) {
    value = next;
    if (!inputEl) return;
    if (inputEl.value !== next) inputEl.value = next;
    if (document.activeElement === inputEl) inputEl.setSelectionRange(caret, caret);
    selStart = selEnd = caret;
  }

  /** Every paste lands here, real or from the tray. */
  function insert(text: string) {
    pastes += 1;
    const digits = onlyDigits(text);
    let next: string;
    let caret: number;
    if (digits.length >= LENGTH) {
      next = digits.slice(0, LENGTH);
      caret = LENGTH;
    } else {
      const start = Math.min(selStart, value.length);
      const end = Math.max(start, Math.min(selEnd, value.length));
      next = (value.slice(0, start) + digits + value.slice(end)).slice(0, LENGTH);
      caret = Math.min(start + digits.length, LENGTH);
    }
    note = { kind: 'kept', pasted: text };
    lastWasPaste = true;
    write(next, caret);
    settle();
  }

  function onPaste(e: ClipboardEvent) {
    e.preventDefault();
    insert(e.clipboardData?.getData('text/plain') ?? '');
  }

  function onInput() {
    if (!inputEl) return;
    const raw = inputEl.value;
    const digits = onlyDigits(raw);
    if (digits.length > LENGTH) {
      write(value, Math.min(selStart, value.length));
      return;
    }
    const caret = onlyDigits(raw.slice(0, inputEl.selectionStart ?? raw.length)).length;
    note = { kind: 'typing' };
    lastWasPaste = false;
    write(digits, caret);
    settle();
  }

  function onKeydown(e: KeyboardEvent) {
    countKey(e);
  }

  function onFocus() {
    focused = true;
    sync();
  }

  function onBlur() {
    focused = false;
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (single && value.length < LENGTH) setStatus('short');
  }

  /* ---------- Six boxes (Without) ---------- */

  function onBoxInput(i: number, e: Event) {
    const el = e.currentTarget as HTMLInputElement;
    cells[i] = el.value;
    if ((e as InputEvent).inputType === 'insertFromPaste') {
      if (note.kind === 'cut') note = { ...note, landed: el.value };
    } else {
      note = { kind: 'typing' };
    }
    if (el.value && i < LENGTH - 1 && document.activeElement === el) boxEls[i + 1]?.focus();
    settle();
  }

  function onBoxPaste(e: ClipboardEvent) {
    pastes += 1;
    note = { kind: 'cut', pasted: e.clipboardData?.getData('text/plain') ?? '', landed: '' };
  }

  function onBoxKeydown(e: KeyboardEvent) {
    countKey(e);
    const el = e.currentTarget as HTMLInputElement;
    if (e.key === 'Backspace' && el.value === '') note = { kind: 'stuck-back' };
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') note = { kind: 'stuck-arrow' };
  }

  /** What the browser does with a paste into an empty box that holds one character. */
  function pasteIntoFirstBox(text: string) {
    pastes += 1;
    const landed = text.replace(/[\r\n]+/g, '').slice(0, 1);
    cells[0] = landed;
    note = { kind: 'cut', pasted: text, landed };
    settle();
  }

  /* ---------- Driven from the tray ---------- */

  function empty() {
    value = '';
    if (inputEl) inputEl.value = '';
    selStart = selEnd = 0;
    cells = Array(LENGTH).fill('');
    status = 'quiet';
    said = '';
  }

  /** Empties the card, then pastes at the start, as if the visitor tapped the field and pasted. */
  export function paste(text: string) {
    empty();
    if (single) insert(text);
    else pasteIntoFirstBox(text);
  }

  export function clear() {
    empty();
    keys = 0;
    pastes = 0;
    note = { kind: 'none' };
    lastWasPaste = false;
  }

  onMount(() => {
    if (!single) return;
    const onSelection = () => {
      if (document.activeElement === inputEl) sync();
    };
    document.addEventListener('selectionchange', onSelection);
    return () => document.removeEventListener('selectionchange', onSelection);
  });
</script>

<form class="bed" novalidate onsubmit={onSubmit}>
  {#if single}
    <label class="ui-label" for={fieldId}>{LABEL}</label>
  {:else}
    <p class="ui-label">{LABEL}</p>
  {/if}

  <div class="row" data-status={status}>
    {#if single}
      <div class="boxes" aria-hidden="true">
        {#each boxes as box, i (i)}
          <span class="box" class:is-filled={box.digit !== ''} class:is-active={box.caret} class:is-selected={box.selected}>
            {box.digit}
            {#if box.caret}<i class="caret" data-at={box.caret}></i>{/if}
          </span>
        {/each}
      </div>
      <!-- No maxlength: the browser would cut a pasted “Your code is 482913” to six characters before the digits are picked out. -->
      <input
        class="real"
        class:is-shown={showField}
        id={fieldId}
        name="code"
        type="text"
        inputmode="numeric"
        autocomplete="one-time-code"
        pattern={'\\d{6}'}
        required
        enterkeyhint="done"
        autocapitalize="off"
        spellcheck="false"
        aria-describedby={messageId}
        aria-invalid={status === 'error' || status === 'short' ? 'true' : undefined}
        bind:this={inputEl}
        oninput={onInput}
        onbeforeinput={sync}
        onpaste={onPaste}
        onkeydown={onKeydown}
        onkeyup={sync}
        onselect={sync}
        onpointerup={sync}
        onfocus={onFocus}
        onblur={onBlur}
      />
      <span class="tag" class:is-on={showField} aria-hidden="true">input</span>
    {:else}
      <div class="boxes">
        {#each cells as cell, i (i)}
          <input
            class="ui-field box box-input"
            type="text"
            maxlength="1"
            aria-label="Digit"
            value={cell}
            bind:this={boxEls[i]}
            oninput={(e) => onBoxInput(i, e)}
            onpaste={onBoxPaste}
            onkeydown={onBoxKeydown}
          />
        {/each}
      </div>
    {/if}
  </div>

  <p
    class="ui-help message"
    class:is-error={status === 'error' || status === 'short'}
    class:is-ok={status === 'ok'}
    id={single ? messageId : undefined}
  >
    {#if status === 'ok'}
      <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.3 5.7 10 11 4.4" /></svg>{OK_TEXT}
    {:else if status === 'error'}
      <span class="message-dot" aria-hidden="true"></span>{ERROR_TEXT}
    {:else if status === 'short'}
      <span class="message-dot" aria-hidden="true"></span>{SHORT_TEXT}
    {:else}
      {HELP_TEXT}
    {/if}
  </p>
  <p class="vh" role="status">{said}</p>
</form>

{#if single}
  <div class="ui-meter" class:is-off={!showField}>
    <span class="ui-meter-dot" class:is-lit={focused}></span>
    <span class="ui-meter-label">One input</span>
    <span class="ui-meter-note meter-value-note">value</span>
    <span class="ui-meter-value">“{value}”</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Keys <span class="ui-count">{keys}</span></span>
  <span class="ui-stat">
    Pastes
    <span
      class="ui-count"
      class:is-error={!single && pastes > 0}
      class:is-ok={single && pastes > 0 && status === 'ok'}
    >
      {pastes}
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Copy the code below, then paste it here.</span>
    <span class="ui-hint-touch">
      {single ? 'Copy the code below, then tap the field and paste.' : 'Copy the code below, then tap the first box and paste.'}
    </span>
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

  /* Each drawn box sits under one character of the real input, so a click lands near the right digit. */
  .row {
    --gap: clamp(4px, 2.4cqi, 8px);
    --cell: calc((100cqi + var(--gap)) / 6);
    position: relative;
    container-type: inline-size;
    width: 100%;
    max-width: 328px;
    margin-top: var(--s-2);
  }

  .boxes {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: var(--gap);
  }

  .box {
    position: relative;
    display: grid;
    place-items: center;
    width: 100%;
    height: 52px;
    padding: 0;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1.5px var(--ui-line);
    color: var(--ui-ink);
    font-family: var(--font-mono);
    font-size: 1.375rem;
    font-weight: 500;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    text-align: center;
    transition:
      box-shadow var(--t-quick) ease,
      background-color var(--t-quick) ease,
      color var(--t-quick) ease;
  }

  .box.is-active {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  .box.is-selected {
    background: var(--ui-accent-strong);
    box-shadow: inset 0 0 0 2px var(--ui-accent);
  }

  .row[data-status='ok'] .box {
    color: var(--ui-ok);
    box-shadow: inset 0 0 0 2px var(--ui-ok);
  }

  .row[data-status='error'] .box,
  .row[data-status='short'] .box {
    box-shadow: inset 0 0 0 2px var(--ui-error);
  }

  .row[data-status='ok'] .box.is-active,
  .row[data-status='error'] .box.is-active,
  .row[data-status='short'] .box.is-active {
    outline: 2px solid var(--ui-accent);
    outline-offset: 2px;
  }

  .caret {
    position: absolute;
    top: 50%;
    width: 2px;
    height: 1.1em;
    margin-top: -0.55em;
    border-radius: 1px;
    background: var(--ui-accent);
    animation: blink 1.06s steps(1) infinite;
  }

  .caret[data-at='mid'] {
    left: calc(50% - 1px);
  }

  .caret[data-at='start'] {
    left: calc(50% - 0.42em);
  }

  .caret[data-at='end'] {
    left: calc(50% + 0.38em);
  }

  .real {
    position: absolute;
    inset-block: 0;
    left: calc(var(--gap) / -2);
    width: calc(100% + var(--gap) + 2px);
    height: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--r-control);
    background: transparent;
    font-family: var(--font-mono);
    font-size: calc(var(--cell) / 0.6);
    letter-spacing: calc(var(--cell) - 1ch);
    color: transparent;
    -webkit-text-fill-color: transparent;
    caret-color: transparent;
    appearance: none;
    cursor: text;
    transition:
      background-color var(--t-quick) ease,
      outline-color var(--t-quick) ease;
  }

  .real::selection {
    background: transparent;
    color: transparent;
  }

  .real:focus-visible {
    outline: none;
  }

  .real.is-shown,
  .real.is-shown:focus-visible {
    outline: 2px dashed var(--ui-accent);
    outline-offset: 2px;
    background: color-mix(in srgb, var(--ui-accent) 7%, transparent);
  }

  .tag {
    position: absolute;
    top: -22px;
    right: calc(var(--gap) / -2);
    padding: 1px 6px;
    border-radius: var(--r-chip);
    background: var(--ui-accent);
    color: #ffffff;
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    line-height: 1.4;
    pointer-events: none;
    visibility: hidden;
    opacity: 0;
    transition:
      opacity 160ms ease,
      visibility 160ms;
  }

  .tag.is-on {
    visibility: visible;
    opacity: 1;
  }

  .row[data-status='ok'] .box-input {
    color: var(--ui-ok);
  }

  .message {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-height: 1.45em;
    margin-top: 6px;
  }

  .message.is-error {
    color: var(--ui-error);
  }

  .message.is-ok {
    color: var(--ui-ok);
  }

  .message-dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
  }

  .message svg {
    flex: none;
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .meter-value-note {
    margin-left: auto;
  }

  @keyframes blink {
    50% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .caret {
      animation: none;
    }

    .box,
    .real,
    .tag {
      transition: none;
    }
  }
</style>
