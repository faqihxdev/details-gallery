<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { RECIPIENTS, SUBJECT, TYPED, listOf, recipients, type Mode } from './recipients';

  interface Props {
    mode: Mode;
    showState?: boolean;
    /** Called when the visitor uses the field while the tray is typing. */
    ontakeover?: () => void;
  }

  type Tone = 'hit' | 'miss';
  interface Chip {
    id: number;
    name: string;
  }

  let { mode, showState = false, ontakeover }: Props = $props();

  // A card keeps its mode for its whole life.
  // svelte-ignore state_referenced_locally
  const twoStep = mode === 'two-step';
  const uid = `tsb-${mode}`;

  let nextId = 0;
  const fresh = (): Chip[] => RECIPIENTS.map((name) => ({ id: nextId++, name }));

  let stageEl: HTMLDivElement | undefined = $state();
  let inputEl: HTMLInputElement | undefined = $state();
  let toEl: HTMLDivElement | undefined = $state();
  let chips = $state<Chip[]>(fresh());
  let value = $state('');
  /** The highlighted chip, or -1 while the caret is in the text box. */
  let hi = $state(-1);
  let lost = $state(0);
  let caught = $state(0);
  let outcome = $state<{ text: string; tone?: Tone } | null>(null);
  let said = $state('');
  let driven = $state(false);

  /** Names one press of Backspace removed, held repeats included, so a held key is reported as one. */
  let run: string[] = [];
  /** What Without removed in the current press, read out once the key is let go. */
  let unsaid = '';
  let sayTimer = 0;

  const highlighted = $derived(hi >= 0 ? chips[hi]?.name : undefined);
  const last = $derived(chips.length ? chips[chips.length - 1].name : undefined);

  const meter = $derived.by((): { label: string; value?: string; lit: boolean } => {
    if (highlighted) return { label: 'Next Backspace removes', value: highlighted, lit: true };
    if (value !== '') return { label: 'Backspace deletes letters', lit: false };
    if (last) return { label: 'Next Backspace highlights', value: last, lit: false };
    return { label: 'No recipients left', lit: false };
  });

  /** Quiet while the tray types: the tray reads out both cards at once. */
  function sayNow(text: string) {
    if (driven) return;
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function sound(voice: Parameters<typeof playTactile>[1], gain?: number) {
    if (stageEl) playTactile(stageEl, voice, gain);
  }

  /** Scrolls the field, and only the field, so the highlighted chip is in view. */
  async function reveal() {
    await tick();
    const chip = toEl?.querySelector('.is-hi');
    if (!toEl || !chip) return;
    const field = toEl.getBoundingClientRect();
    const box = chip.getBoundingClientRect();
    if (box.top < field.top) toEl.scrollTop -= field.top - box.top + 9;
    else if (box.bottom > field.bottom) toEl.scrollTop += box.bottom - field.bottom + 9;
  }

  function highlight(index: number, how: 'backspace' | 'held' | 'arrow' | 'pointer') {
    hi = index;
    void reveal();
    const name = chips[index].name;
    if (how === 'backspace' || how === 'held') {
      caught += 1;
      outcome =
        how === 'held'
          ? { text: `The held Backspace stopped at ${name}, highlighted. Press it again to remove.`, tone: 'hit' }
          : { text: `Highlighted ${name}. Press Backspace again to remove.`, tone: 'hit' };
      sayNow(`${name} highlighted. Press Backspace again to remove.`);
      sound('select', 0.5);
    } else {
      outcome = null;
      sayNow(`${name} highlighted.`);
      sound('detent', 0.4);
    }
  }

  function unhighlight(say = true) {
    if (hi < 0) return;
    hi = -1;
    if (say) sayNow('Back in the text box.');
  }

  /** A chip the person chose: highlighted first, or its remove button. */
  function remove(index: number) {
    const name = chips[index].name;
    chips = chips.filter((_, i) => i !== index);
    hi = -1;
    outcome = { text: `Removed ${name}, as you chose.` };
    sayNow(`Removed ${name}. ${recipients(chips.length)}.`);
    sound('release', 0.6);
  }

  /** The library default: Backspace in an empty text box removes the last chip, unseen. */
  function pop(held: boolean) {
    const chip = chips[chips.length - 1];
    chips = chips.slice(0, -1);
    run.push(chip.name);
    lost += 1;
    outcome = {
      text: `${held ? 'The held Backspace' : 'Backspace'} removed ${listOf(run)} without warning.`,
      tone: 'miss',
    };
    unsaid = `Removed ${listOf(run)}. ${recipients(chips.length)}.`;
    sound('miss', 0.6);
  }

  /** Backspace with an empty text box. Returns true when the card handled it. */
  function backspace(repeat: boolean): boolean {
    if (!repeat) run = [];
    if (hi >= 0) {
      // A held key stops at the highlight; only a new press removes the chip.
      if (twoStep && repeat) return true;
      remove(hi);
      return true;
    }
    if (value !== '') return false;
    if (!chips.length) return true;
    if (twoStep) highlight(chips.length - 1, repeat ? 'held' : 'backspace');
    else pop(repeat);
    return true;
  }

  function move(step: -1 | 1) {
    if (hi < 0) {
      if (step === -1 && chips.length) highlight(chips.length - 1, 'arrow');
      return;
    }
    const to = hi + step;
    if (to < 0) return;
    if (to >= chips.length) unhighlight();
    else highlight(to, 'arrow');
  }

  function add() {
    const name = value.replace(/^[\s,]+|[\s,]+$/g, '');
    if (!name) return;
    chips = [...chips, { id: nextId++, name }];
    value = '';
    hi = -1;
    outcome = { text: `Added ${name}.` };
    sayNow(`Added ${name}. ${recipients(chips.length)}.`);
    sound('select', 0.35);
  }

  function caretAtStart(): boolean {
    return !!inputEl && inputEl.selectionStart === 0 && inputEl.selectionEnd === 0;
  }

  function onKeydown(e: KeyboardEvent) {
    // Keys pressed while an input method is composing belong to the input method.
    if (e.isComposing || e.keyCode === 229) return;
    if (driven) ontakeover?.();
    switch (e.key) {
      case 'Backspace':
        if (backspace(e.repeat)) e.preventDefault();
        else if (!e.repeat) run = [];
        break;
      case 'Delete':
        if (hi >= 0) {
          e.preventDefault();
          if (!e.repeat) remove(hi);
        }
        break;
      case 'ArrowLeft':
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) break;
        if (hi >= 0 || caretAtStart()) {
          e.preventDefault();
          move(-1);
        }
        break;
      case 'ArrowRight':
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) break;
        if (hi >= 0) {
          e.preventDefault();
          move(1);
        }
        break;
      case 'Escape':
        if (hi >= 0) {
          e.preventDefault();
          unhighlight();
        }
        break;
      case ',':
        e.preventDefault();
        add();
        break;
      case 'Enter':
        if (value.trim()) {
          e.preventDefault();
          add();
        }
        break;
    }
  }

  function sayUnsaid() {
    if (unsaid) sayNow(unsaid);
    unsaid = '';
  }

  function onKeyup(e: KeyboardEvent) {
    if (e.key === 'Backspace') sayUnsaid();
  }

  function onInput() {
    if (driven) ontakeover?.();
    // Typing goes to the text box and lets go of the chip.
    unhighlight(false);
    outcome = null;
  }

  function onChipPointer(index: number) {
    if (driven) ontakeover?.();
    inputEl?.focus();
    if (hi === index) unhighlight();
    else highlight(index, 'pointer');
  }

  function onRemoveButton(index: number) {
    if (driven) ontakeover?.();
    remove(index);
    // The button is gone with its chip, so focus goes to the text box rather than the page.
    inputEl?.focus();
  }

  /** Keeps focus in the text box when a chip or its remove button is pressed. */
  function keepFocus(e: MouseEvent) {
    if (document.activeElement === inputEl) e.preventDefault();
  }

  function onBlur() {
    sayUnsaid();
    if (!driven) hi = -1;
  }

  /** A click in the text box puts the caret back there. */
  function onInputPointer() {
    if (driven) ontakeover?.();
    unhighlight(false);
  }

  /** One key from the tray: a letter, or Backspace pressed or held. */
  export function press(key: string, repeat = false) {
    driven = true;
    if (key === 'Backspace') {
      if (!backspace(repeat)) {
        if (!repeat) run = [];
        value = value.slice(0, -1);
        outcome = null;
      }
      return;
    }
    unhighlight(false);
    outcome = null;
    value += key;
  }

  export function release() {
    driven = false;
  }

  /** What the tray's held Backspace did here, for the tray to read out. */
  export function report(): string {
    if (twoStep) return highlighted ? `With highlighted ${highlighted} and stopped.` : 'With removed nothing.';
    return run.length ? `Without removed ${listOf(run)}.` : 'Without removed nothing.';
  }

  export function clear() {
    clearTimeout(sayTimer);
    driven = false;
    chips = fresh();
    value = '';
    hi = -1;
    lost = 0;
    caught = 0;
    run = [];
    unsaid = '';
    outcome = null;
    said = '';
  }

  onDestroy(() => clearTimeout(sayTimer));
</script>

<div class="tsb-stage ui-well" bind:this={stageEl}>
  <div class="tsb-bar">
    <h2 class="tsb-title">New message</h2>
    <span class="tsb-bar-note">{recipients(chips.length)}</span>
  </div>

  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="tsb-to"
    class:is-driven={driven}
    bind:this={toEl}
    onclick={(e) => {
      if (e.target === e.currentTarget) inputEl?.focus();
    }}
  >
    <label class="tsb-key" for={`${uid}-to`}>To</label>
    <ul class="tsb-chips" role="list" aria-label="Recipients">
      {#each chips as chip, i (chip.id)}
        <li class="tsb-chip" class:is-hi={hi === i} id={`${uid}-chip-${chip.id}`}>
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <span class="tsb-chip-name" onmousedown={keepFocus} onclick={() => onChipPointer(i)}>{chip.name}</span>
          <button
            type="button"
            class="tsb-x"
            tabindex="-1"
            aria-label={`Remove ${chip.name}`}
            onmousedown={keepFocus}
            onclick={() => onRemoveButton(i)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 5l6 6M11 5l-6 6" /></svg>
          </button>
        </li>
      {/each}
    </ul>
    <input
      class="tsb-input"
      class:is-on-chip={hi >= 0}
      id={`${uid}-to`}
      type="text"
      autocomplete="off"
      autocapitalize="words"
      spellcheck="false"
      enterkeyhint="enter"
      placeholder={chips.length ? '' : 'Add a name'}
      aria-describedby={`${uid}-who`}
      bind:this={inputEl}
      bind:value
      oninput={onInput}
      onkeydown={onKeydown}
      onkeyup={onKeyup}
      onmousedown={onInputPointer}
      onblur={onBlur}
    />
    <span class="vh" id={`${uid}-who`}>
      {recipients(chips.length)}{chips.length ? `: ${listOf(chips.map((c) => c.name))}` : ''}.
    </span>
  </div>

  <div class="tsb-row">
    <span class="tsb-key">Subject</span>
    <span class="tsb-subject">{SUBJECT}</span>
  </div>
  <p class="tsb-body">The notes for Thursday are attached. Shout if anything is missing.</p>
</div>

{#if twoStep}
  <div class="ui-meter tsb-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={meter.lit}></span>
    <span class="ui-meter-label">{meter.label}</span>
    {#if meter.value}<span class="ui-meter-value tsb-meter-value">{meter.value}</span>{/if}
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Recipients <span class="ui-count">{chips.length}</span></span>
  {#if twoStep}
    <span class="ui-stat">Highlighted first <span class="ui-count" class:is-ok={caught > 0}>{caught}</span></span>
  {:else}
    <span class="ui-stat">Lost to Backspace <span class="ui-count" class:is-error={lost > 0}>{lost}</span></span>
  {/if}
</p>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    {outcome.text}
  {:else if value !== ''}
    Delete it with Backspace, then press once more, or hold the key.
  {:else}
    <span class="ui-hint-pointer">Type {TYPED} after the names, then delete it with Backspace and press once more.</span>
    <span class="ui-hint-touch">Tap Delete a name for me below, or type a name and delete it.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .tsb-stage {
    flex: none;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    background: var(--ui-surface);
  }

  .tsb-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 42px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
    background: var(--ui-sunken);
  }

  .tsb-title {
    margin: 0;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .tsb-bar-note {
    flex: none;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
  }

  .tsb-to {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    align-content: flex-start;
    gap: 6px;
    /* Room for two rows of recipients, so the field keeps its height as they come and go. */
    min-height: 88px;
    /* Past three rows the recipients scroll inside the field, so the card keeps its size. */
    max-height: 126px;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 9px 10px 9px 14px;
    border-bottom: 1px solid var(--ui-line);
    cursor: text;
    transition: box-shadow var(--t-quick) ease;
  }

  .tsb-to:has(.tsb-input:focus-visible),
  .tsb-to.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      inset 0 0 0 5px var(--ui-accent-soft);
  }

  .tsb-key {
    flex: none;
    min-width: 3.6em;
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .tsb-to .tsb-key {
    min-width: 1.6em;
    cursor: text;
  }

  .tsb-chips {
    display: contents;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tsb-chip {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    height: 32px;
    border-radius: var(--r-pill);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-ink);
    font-size: var(--fs-small);
    font-weight: 500;
    transition:
      background-color var(--t-quick) ease,
      box-shadow var(--t-quick) ease,
      color var(--t-quick) ease;
  }

  /* Highlighted: tinted in the card's colour, with a ring, so it does not rest on colour alone. */
  .tsb-chip.is-hi {
    background: var(--ui-accent-strong);
    box-shadow: inset 0 0 0 2px var(--ui-accent);
    color: var(--ui-accent-ink);
  }

  .tsb-chip-name {
    align-self: stretch;
    min-width: 0;
    padding-left: 11px;
    line-height: 32px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    cursor: pointer;
    user-select: none;
    -webkit-user-select: none;
  }

  .tsb-x {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    margin: 0 2px 0 3px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--ui-muted);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background-color var(--t-quick) ease;
  }

  /* A hit area 40 px tall round the 28 px button, stopping short of the name beside it. */
  .tsb-x::before {
    content: '';
    position: absolute;
    inset: -6px -4px -6px -3px;
  }

  .tsb-x svg {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
  }

  @media (hover: hover) and (pointer: fine) {
    .tsb-x:hover {
      background: color-mix(in srgb, var(--ui-ink) 10%, transparent);
      color: var(--ui-ink);
    }
  }

  .is-hi .tsb-x {
    color: var(--ui-accent-ink);
  }

  .tsb-input {
    flex: 1 1 4em;
    min-width: 4em;
    height: 32px;
    padding: 0 2px;
    border: 0;
    background: transparent;
    color: var(--ui-ink);
    font: inherit;
    font-size: 1rem;
    caret-color: var(--ui-accent);
  }

  .tsb-input:focus-visible {
    outline: none;
  }

  /* While a chip is highlighted, the caret steps aside so it is clear which one a key will reach. */
  .tsb-input.is-on-chip {
    caret-color: transparent;
  }

  .tsb-input::placeholder {
    color: var(--ui-muted);
  }

  .tsb-row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .tsb-subject {
    min-width: 0;
    overflow: hidden;
    font-size: var(--fs-small);
    font-weight: 500;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .tsb-body {
    padding: 10px 14px 14px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.45;
  }

  .tsb-meter .ui-meter-label {
    flex: none;
  }

  .tsb-meter-value {
    flex: 0 1 auto;
    min-width: 0;
    margin-left: auto;
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: inherit;
    font-size: var(--fs-small);
    font-weight: 600;
  }

  @media (prefers-reduced-motion: reduce) {
    .tsb-chip,
    .tsb-to {
      transition: none;
    }
  }
</style>
