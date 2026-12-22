<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import FieldKeys from './FieldKeys.svelte';
  import { FIELDS, isPage, route, type Mode, type Page } from './keyboard';

  interface Props {
    mode: Mode;
    showAttributes?: boolean;
    /** Called when the visitor takes over while the tray is typing. */
    ontakeover?: () => void;
  }

  type Tone = 'hit' | 'miss';

  let { mode, showAttributes = false, ontakeover }: Props = $props();

  const matched = $derived(mode === 'matched');
  const LAST = FIELDS.length - 1;

  const inputs: HTMLInputElement[] = $state([]);
  let values = $state(FIELDS.map(() => ''));
  /** The field the drawn keyboard types into, focused or not. */
  let active = $state(0);
  let focused = $state(false);
  /** The page a switch key turned to, until the next field opens. */
  let turned = $state<Page | null>(null);
  let lit = $state('');
  let taps = $state(0);
  let switches = $state(0);
  let driven = $state(false);
  /** A phone's own keyboard types in the fields, and the card cannot see its keys. */
  let touch = $state(false);
  let ownTyped = $state(false);
  let said = $state('');

  /** A drawn key is writing into a focused field, so the field's own events are not a second tap. */
  let drawing = false;
  let litTimer = 0;
  let sayTimer = 0;

  /** The detail: which keyboard a field opens. */
  const page = $derived(turned ?? (matched ? FIELDS[active].opens : 'letters'));

  /** Part of the way through the sample, such as jo@example.co, is not done, though it could pass. */
  const isDone = (i: number) => {
    const { sample, done } = FIELDS[i];
    const value = values[i].trim();
    return value === sample || (done.test(value) && !sample.startsWith(value));
  };
  const complete = $derived(FIELDS.every((_, i) => isDone(i)));

  const hint = $derived.by((): { text: string; tone?: Tone } => {
    if (complete) {
      if (ownTyped) return { text: 'Filled in on your phone’s keyboard, whose taps the card cannot count.' };
      if (switches > 0) return { text: `Filled in with ${taps} taps, ${switches} of them to switch keys.`, tone: 'miss' };
      return taps > 0 ? { text: `Filled in with ${taps} taps, and no switching.`, tone: 'hit' } : { text: 'Filled in.' };
    }
    if (values.every((v) => v === '')) return { text: '' };
    const next = !isDone(active) ? active : FIELDS.findIndex((_, i) => !isDone(i));
    return { text: `Type ${FIELDS[next].sample} into ${FIELDS[next].label}.` };
  });

  /** Quiet while the tray types: the tray reads out both cards at once. */
  function say(text: string, wait = 60) {
    clearTimeout(sayTimer);
    if (driven) return;
    said = '';
    sayTimer = window.setTimeout(() => (said = text), wait);
  }

  function light(key: string) {
    clearTimeout(litTimer);
    lit = key;
    litTimer = window.setTimeout(() => (lit = ''), 150);
  }

  function open(i: number) {
    active = i;
    turned = null;
  }

  function turnTo(to: Page) {
    turned = to;
    taps += 1;
    switches += 1;
  }

  function write(i: number, next: string) {
    const was = complete;
    values[i] = next;
    if (values.every((v) => v === '')) ownTyped = false;
    if (!complete) clearTimeout(sayTimer);
    else {
      say(hint.text, 700);
      if (!was && inputs[i]) playTactile(inputs[i], hint.tone === 'miss' ? 'miss' : 'select', 0.8);
    }
  }

  /** Types into the active field: at the caret when it has focus, otherwise at its end. */
  function edit(command: 'insertText' | 'delete', text = '') {
    const input = inputs[active];
    if (document.activeElement === input) {
      drawing = true;
      // An email field has no selection API, and this is the one call that edits at its caret.
      document.execCommand(command, false, text);
      drawing = false;
      return;
    }
    const value = values[active];
    const next = command === 'delete' ? value.slice(0, -1) : value + text;
    write(active, input.type === 'email' ? next.trim() : next);
  }

  function step(by: 1 | -1) {
    const to = active + by;
    if (to < 0) return;
    if (to > LAST) {
      if (focused) inputs[active].blur();
    } else if (focused) inputs[to].focus();
    else open(to);
  }

  function press(key: string) {
    light(key);
    if (key === 'up') return step(-1);
    if (key === 'down' || key === 'next') return step(1);
    if (isPage(key)) return turnTo(key);
    taps += 1;
    if (key === 'back') edit('delete');
    else edit('insertText', key);
  }

  function onDrawnKey(key: string) {
    if (driven) ontakeover?.();
    press(key);
  }

  /** A key on the visitor's own keyboard presses the same drawn key, switching the keys first if it has to. */
  function mirror(char: string) {
    // The keypad's one separator key is a comma in many regions.
    const key = page === 'decimal' && char === ',' ? '.' : char.toLowerCase();
    const turns = route(page, key);
    if (!turns) return;
    turns.forEach(turnTo);
    taps += 1;
    light(key);
  }

  function onBeforeInput(e: InputEvent) {
    if (drawing) return;
    if (driven) ontakeover?.();
    if (touch) return;
    if (e.inputType === 'insertText' && e.data) [...e.data].forEach(mirror);
    else if (e.inputType === 'deleteContentBackward') {
      taps += 1;
      light('back');
    }
  }

  function onInput(i: number, value: string) {
    if (touch) ownTyped = true;
    write(i, value);
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    light('next');
    if (active < LAST) step(1);
  }

  function onFocus(i: number) {
    if (driven) ontakeover?.();
    focused = true;
    open(i);
    if (!touch) say(matched ? FIELDS[i].spoken : 'The letter keyboard opened.');
  }

  /** One tap from the tray. Returns whether the form was already filled in. */
  export function advance(): boolean {
    driven = true;
    const { sample } = FIELDS[active];
    const char = sample[values[active].length];
    if (char) press(route(page, char)?.[0] ?? char);
    else if (active < LAST) open(active + 1);
    else return true;
    return false;
  }

  export function release() {
    driven = false;
  }

  export function tally() {
    return { taps, switches };
  }

  export function clear() {
    clearTimeout(litTimer);
    clearTimeout(sayTimer);
    if (focused) inputs[active].blur();
    values = FIELDS.map(() => '');
    lit = '';
    said = '';
    taps = 0;
    switches = 0;
    driven = false;
    ownTyped = false;
    open(0);
  }

  onMount(() => {
    touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    return () => {
      clearTimeout(litTimer);
      clearTimeout(sayTimer);
    };
  });
</script>

<div class="screen">
  <div role="group" aria-label="Send money">
    {#each FIELDS as field, i (field.name)}
      <label class="field" class:is-active={active === i} class:is-driven={driven && active === i}>
        <span class="name">{field.label}</span>
        <input
          type={matched ? field.type : 'text'}
          inputmode={matched ? field.inputmode : undefined}
          placeholder={field.sample}
          autocomplete="off"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          enterkeyhint={i === LAST ? 'done' : 'next'}
          value={values[i]}
          bind:this={inputs[i]}
          onbeforeinput={onBeforeInput}
          oninput={(e) => onInput(i, e.currentTarget.value)}
          onkeydown={onKeydown}
          onfocus={() => onFocus(i)}
          onblur={() => (focused = false)}
        />
        {#if matched}
          <code class="attribute" class:is-off={!showAttributes} aria-hidden="true"
            ><span>{field.attribute.split('=')[0]}=</span>{field.attribute.split('=')[1]}</code
          >
        {/if}
      </label>
    {/each}
  </div>
  <FieldKeys
    {page}
    {lit}
    first={active === 0}
    last={active === LAST}
    aside={touch && focused}
    onkey={onDrawnKey}
    onreturn={() => inputs[active].blur()}
  />
</div>

<p class="ui-stats">
  <span class="ui-stat">Taps <span class="ui-count">{taps}</span></span>
  <span class="ui-stat">
    Switches
    <span class="ui-count" class:is-error={switches > 0} class:is-ok={hint.tone === 'hit'}>{switches}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Type 12.50 into Amount, on the drawn keys or your own.</span>
    <span class="ui-hint-touch">Tap the drawn keys to type 12.50, or tap Amount to use your phone’s.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .screen {
    container-type: inline-size;
    flex: none;
    overflow: hidden;
    border-radius: var(--r-well);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  .field {
    display: flex;
    align-items: center;
    height: 44px;
    padding: 0 12px;
    cursor: text;
  }

  .field:first-child {
    border-radius: var(--r-well) var(--r-well) 0 0;
  }

  .field + .field {
    border-top: 1px solid var(--ui-line);
  }

  .name {
    flex: none;
    width: 68px;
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
    font-variant-numeric: tabular-nums;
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

  .attribute {
    flex: none;
    color: var(--ui-accent);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    transition: opacity var(--t-quick) ease;
    pointer-events: none;
  }

  .attribute.is-off {
    opacity: 0;
  }

  /* In the narrowest cards only the value fits beside an email address. */
  @container (max-width: 305px) {
    .field {
      padding: 0 8px;
    }

    .name {
      width: 58px;
    }

    .attribute span {
      display: none;
    }
  }
</style>
