<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import OrderKeys from './OrderKeys.svelte';
  import { FIELDS, SYMBOLS, SYMBOL_NAMES, dishes, type Face, type Look, type Mode } from './order';

  interface Props {
    mode: Mode;
    look: Look;
    showAttributes?: boolean;
    /** Called when the visitor takes over while the tray is pressing. */
    ontakeover?: () => void;
  }

  type Tone = 'hit' | 'miss';

  let { mode, look, showAttributes = false, ontakeover }: Props = $props();

  const hinted = $derived(mode === 'hinted');
  const words = $derived(look === 'words');

  const inputs: HTMLInputElement[] = $state([]);
  let values = $state(FIELDS.map((field) => field.sample));
  /** What an act left beside its field, such as 3 found. */
  let notes = $state(FIELDS.map(() => ''));
  /** The field the drawn keyboard types into, focused or not. */
  let active = $state(0);
  let closed = $state(false);
  let focused = $state(false);
  let lit = $state('');
  let presses = $state(0);
  let named = $state(0);
  let result = $state<{ text: string; tone?: Tone } | null>(null);
  let driven = $state(false);
  /** A phone's own keyboard types in the fields. */
  let touch = $state(false);
  let said = $state('');

  let litTimer = 0;
  let sayTimer = 0;

  /** The detail: what the Enter key says in this field. */
  const face = $derived<Face>(hinted ? FIELDS[active].act : 'return');

  /** Quiet while the tray presses: the tray reads out both cards at once. */
  function say(text: string) {
    clearTimeout(sayTimer);
    if (driven) return;
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function light(key: string) {
    clearTimeout(litTimer);
    lit = key;
    litTimer = window.setTimeout(() => (lit = ''), 180);
  }

  function show(i: number) {
    active = i;
    closed = false;
  }

  function write(i: number, next: string) {
    values[i] = next;
    notes[i] = '';
  }

  function search(): string {
    const found = dishes(values[0]);
    notes[0] = `${found} found`;
    return `Found ${found} ${found === 1 ? 'dish' : 'dishes'}`;
  }

  function next(): string {
    const to = active + 1;
    if (focused) inputs[to].focus();
    else show(to);
    return `Moved to ${FIELDS[to].name}`;
  }

  /** On a phone the real keyboard closes with the field. A desk keyboard keeps its place in the form. */
  function done(): string {
    if (focused && touch) inputs[active].blur();
    closed = true;
    return 'Closed the keyboard';
  }

  function send(): string {
    write(3, '');
    notes[3] = 'Sent';
    return 'Sent the message';
  }

  const ACTS = { search, next, done, send };

  /** Enter does the same in both cards. Only what the key said beforehand differs. */
  function enter() {
    if (closed) {
      show(active);
      result = { text: 'Opened the keyboard again.' };
      say(`${result.text} ${keySays()}`);
      return;
    }
    const { act } = FIELDS[active];
    light('enter');
    if ((act === 'search' || act === 'send') && values[active].trim() === '') {
      result = { text: `Nothing to ${act} yet. Type a ${act === 'search' ? 'dish' : 'message'} first.` };
      say(result.text);
      return;
    }
    const input = inputs[active];
    const did = ACTS[act]();
    presses += 1;
    if (hinted) {
      named += 1;
      result = { text: `${did}, as the key ${words ? 'said' : 'showed'}.`, tone: 'hit' };
    } else if (act === 'send') {
      result = { text: `${did}. The key ${words ? 'said return' : 'showed a bent arrow'}, as if for a new line.`, tone: 'miss' };
    } else {
      result = { text: `${did}. The key only ${words ? 'said return' : 'showed a bent arrow'}.` };
    }
    say(act === 'next' && !touch ? `${result.text} ${keySays()}` : result.text);
    playTactile(input, result.tone === 'miss' ? 'miss' : 'select', 0.8);
  }

  const keySays = () => `Here the Enter key ${words ? `says ${face}` : `shows ${SYMBOL_NAMES[face]}`}.`;

  /** Types into the active field: at the caret when it has focus, otherwise at its end. */
  function edit(command: 'insertText' | 'delete', text = '') {
    if (document.activeElement === inputs[active]) {
      document.execCommand(command, false, text);
      return;
    }
    const value = values[active];
    write(active, command === 'delete' ? value.slice(0, -1) : value + text);
  }

  function onDrawnKey(key: string) {
    if (driven) ontakeover?.();
    if (key === 'enter') return enter();
    light(key);
    if (key === 'back') edit('delete');
    else edit('insertText', key);
  }

  function onReturn() {
    if (driven) ontakeover?.();
    if (touch && focused) inputs[active].blur();
    else show(active);
  }

  function onKeydown(e: KeyboardEvent) {
    // An Enter that picks a word in an input method is not a press of the Enter key.
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    if (e.repeat) return;
    if (driven) ontakeover?.();
    enter();
  }

  function onBeforeInput(e: InputEvent) {
    if (driven) ontakeover?.();
    closed = false;
    if (!touch && e.inputType === 'insertText' && e.data) light(e.data.toLowerCase());
    else if (!touch && e.inputType === 'deleteContentBackward') light('back');
  }

  function onFocus(i: number) {
    if (driven) ontakeover?.();
    focused = true;
    show(i);
    if (!touch) say(keySays());
  }

  function onSendButton(e: SubmitEvent) {
    e.preventDefault();
    if (driven) ontakeover?.();
    show(3);
    if (values[3].trim() === '') result = { text: 'Nothing to send yet. Type a message first.' };
    else result = { text: `${send()} with its button.` };
    say(result.text);
  }

  /** The tray takes the keys, until it ends or the visitor steps in. */
  export function hold() {
    driven = true;
  }

  /** One step from the tray: opens a field, or presses Enter in the open one. */
  export function step(to: number | 'enter') {
    if (to === 'enter') enter();
    else show(to);
  }

  export function release() {
    driven = false;
  }

  export function clear() {
    clearTimeout(litTimer);
    clearTimeout(sayTimer);
    if (focused) inputs[active].blur();
    values = FIELDS.map((field) => field.sample);
    notes = FIELDS.map(() => '');
    lit = '';
    said = '';
    presses = 0;
    named = 0;
    result = null;
    driven = false;
    show(0);
  }

  onMount(() => {
    touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    return () => {
      clearTimeout(litTimer);
      clearTimeout(sayTimer);
    };
  });
</script>

{#snippet entry(i: number)}
  <input
    type="text"
    placeholder={FIELDS[i].placeholder}
    autocomplete="off"
    autocapitalize="none"
    autocorrect="off"
    spellcheck="false"
    enterkeyhint={hinted ? FIELDS[i].act : undefined}
    value={values[i]}
    bind:this={inputs[i]}
    onbeforeinput={onBeforeInput}
    oninput={(e) => write(i, e.currentTarget.value)}
    onkeydown={onKeydown}
    onfocus={() => onFocus(i)}
    onclick={() => show(i)}
    onblur={() => (focused = false)}
  />
  {#if notes[i]}
    <span class="note" aria-hidden="true">{notes[i]}</span>
  {/if}
  {#if hinted}
    <code class="attribute" class:is-off={!showAttributes} aria-hidden="true"
      ><span>enterkeyhint=</span>"{FIELDS[i].act}"</code
    >
  {/if}
{/snippet}

<div class="screen">
  <form role="search" aria-label="Menu" onsubmit={(e) => e.preventDefault()}>
    <label class="field" class:is-active={active === 0 && !closed} class:is-driven={driven && active === 0}>
      <svg class="lens" viewBox="0 0 16 16" aria-hidden="true"><path d={SYMBOLS.search} /></svg>
      <span class="vh">{FIELDS[0].name}</span>
      {@render entry(0)}
    </label>
  </form>

  <form aria-label="Your order" onsubmit={(e) => e.preventDefault()}>
    {#each [1, 2] as i (i)}
      <label class="field" class:is-active={active === i && !closed} class:is-driven={driven && active === i && !closed}>
        <span class="name">{FIELDS[i].name}</span>
        {@render entry(i)}
      </label>
    {/each}
  </form>

  <form class="chat" aria-label="Kitchen" onsubmit={onSendButton}>
    <label class="field" class:is-active={active === 3 && !closed} class:is-driven={driven && active === 3}>
      <span class="vh">{FIELDS[3].name}</span>
      {@render entry(3)}
    </label>
    <button type="submit" class="ui-btn ui-btn-icon" aria-label="Send">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3.5M3.8 7.6 8 3.4l4.2 4.2" /></svg>
    </button>
  </form>

  <OrderKeys {face} {look} {lit} {closed} aside={touch && focused} onkey={onDrawnKey} onreturn={onReturn} />
</div>

<p class="ui-stats">
  <span class="ui-stat">Enter presses <span class="ui-count">{presses}</span></span>
  <span class="ui-stat">
    Named on the key
    <span class="ui-count" class:is-error={named < presses} class:is-ok={named > 0}>{named}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={result?.tone === 'hit'} class:is-miss={result?.tone === 'miss'}>
  {#if result}
    {result.text}
  {:else}
    <span class="ui-hint-pointer">Choose a field, read the big key, then press it or Enter.</span>
    <span class="ui-hint-touch">Press the big key. Tap a field to see your own phone’s.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .screen {
    container-type: inline-size;
    flex: none;
    border-radius: var(--r-well);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  form + form {
    border-top: 5px solid var(--ui-sunken);
  }

  .field {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    height: 44px;
    padding: 0 12px;
    cursor: text;
  }

  .field + .field {
    border-top: 1px solid var(--ui-line);
  }

  form:first-child .field {
    border-radius: var(--r-well) var(--r-well) 0 0;
  }

  .chat {
    display: flex;
    align-items: center;
    padding-right: 8px;
  }

  .chat .field {
    flex: 1;
    min-width: 0;
  }

  .chat .ui-btn {
    flex: none;
    margin-left: 8px;
    color: var(--ui-accent);
  }

  .lens {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: var(--ui-muted);
    stroke-width: 1.65;
    stroke-linecap: round;
  }

  .name {
    flex: none;
    width: 46px;
    font-size: var(--fs-small);
    font-weight: 600;
  }

  input {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0;
    border: 0;
    background: none;
    font-size: 1rem;
    text-overflow: ellipsis;
    caret-color: var(--ui-accent);
  }

  input::placeholder {
    color: var(--ui-muted);
    opacity: 1;
  }

  .field.is-active {
    background: var(--ui-accent-soft);
  }

  .field:focus-within,
  .field.is-driven {
    box-shadow: inset 0 0 0 2px var(--ui-accent);
  }

  .field input:focus-visible {
    outline: none;
  }

  .note {
    flex: none;
    font-size: var(--fs-small);
    font-weight: 600;
  }

  .attribute {
    flex: none;
    color: var(--ui-accent-ink);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    transition: opacity var(--t-quick) ease;
    pointer-events: none;
  }

  .attribute.is-off {
    opacity: 0;
  }

  /* In the narrowest cards only the value fits beside what was typed. */
  @container (max-width: 330px) {
    .attribute span {
      display: none;
    }
  }
</style>
