<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { SAMPLES, isFiller, tidy, wordCount, words, type Mode, type SampleId } from './names';

  interface Props {
    mode: Mode;
    showState?: boolean;
  }

  type Tone = 'hit' | 'miss';
  type Field = 'first' | 'last' | 'full';

  let { mode, showState = false }: Props = $props();

  const whole = $derived(mode === 'whole');
  const uid = $derived(`nf-${mode}`);

  let firstEl: HTMLInputElement | undefined = $state();
  let lastEl: HTMLInputElement | undefined = $state();
  let fullEl: HTMLInputElement | undefined = $state();
  let buttonEl: HTMLButtonElement | undefined = $state();

  let first = $state('');
  let last = $state('');
  let full = $state('');
  let errors = $state<Partial<Record<Field, string>>>({});
  let tries = $state(0);
  let refused = $state(0);
  let saved = $state<string | null>(null);
  /** Which tray sample is in the fields, until the visitor changes them. */
  let sample = $state<SampleId | null>(null);
  let outcome = $state<{ text: string; tone?: Tone } | null>(null);
  let said = $state('');
  let sayTimer = 0;

  const kept = $derived(words(full));

  const hint = $derived.by((): { text: string; tone?: Tone } => {
    if (outcome) return outcome;
    if (whole ? full !== '' : first !== '' || last !== '') return { text: 'Press Continue.' };
    return { text: '' };
  });

  /** Emptied first, so the same words said twice are still read out twice. */
  function sayNow(text: string) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function edited() {
    sample = null;
    outcome = null;
    clearTimeout(sayTimer);
    said = '';
  }

  function onInput(field: Field) {
    edited();
    if (!errors[field]) return;
    const value = field === 'first' ? first : field === 'last' ? last : full;
    if (tidy(value) !== '') errors = { ...errors, [field]: undefined };
  }

  /** Checks and saves, as Continue would. Returns what happened, in a sentence. */
  function submit(): { text: string; tone?: Tone; refusedAt?: HTMLInputElement } {
    tries += 1;
    if (whole) {
      const name = tidy(full);
      if (name === '') {
        errors = { full: 'Enter your full name' };
        saved = null;
        return { text: 'Asked for a name, since the field was empty.', refusedAt: fullEl };
      }
      errors = {};
      saved = name;
      if (words(name) === 1) return { text: `Saved ${name} as written, a name of one word.`, tone: 'hit' };
      if (sample === 'family') return { text: `Saved ${name} as written, family name first.`, tone: 'hit' };
      return { text: `Saved ${name} as written.`, tone: 'hit' };
    }

    const f = tidy(first);
    const l = tidy(last);
    errors = {
      first: f === '' ? 'Enter your first name' : undefined,
      last: l === '' ? 'Enter your last name' : undefined,
    };
    if (f === '' || l === '') {
      saved = null;
      const at = f === '' ? firstEl : lastEl;
      if (f === '' && l === '') return { text: 'Asked for both names, since both were empty.', refusedAt: at };
      refused += 1;
      return f === ''
        ? { text: `Refused ${l}, and asked for a first name as well.`, tone: 'miss', refusedAt: at }
        : { text: `Refused ${f}, and asked for a last name as well.`, tone: 'miss', refusedAt: at };
    }
    saved = `${f} ${l}`;
    if (isFiller(l, f)) return { text: `Saved as ${saved}, with a last name made up to get past the form.`, tone: 'miss' };
    if (sample === 'family') return { text: `Saved as ${saved}, the other way round from how it is written.`, tone: 'miss' };
    return { text: `Saved as ${saved}. Now try a name of one word.` };
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    const result = submit();
    outcome = { text: result.text, tone: result.tone };
    const missing = Object.values(errors).filter(Boolean);
    if (result.refusedAt) {
      sayNow(missing.length > 1 ? 'Not saved. Enter your first name and last name.' : `Not saved. ${missing[0]}.`);
      playTactile(result.refusedAt, 'miss', 0.8);
      result.refusedAt.focus();
      return;
    }
    sayNow(/[.!?]$/.test(saved ?? '') ? `Saved as ${saved}` : `Saved as ${saved}.`);
    if (buttonEl) playTactile(buttonEl, result.tone === 'miss' ? 'miss' : 'select', result.tone === 'miss' ? 0.8 : 1);
  }

  /** Fills in a sample and presses Continue, quietly: the tray reads out both cards at once. */
  export function fill(id: SampleId): string {
    const s = SAMPLES[id];
    clearTimeout(sayTimer);
    said = '';
    if (whole) full = s.whole;
    else {
      first = s.first;
      last = s.last;
    }
    errors = {};
    sample = id;
    const result = submit();
    outcome = { text: result.text, tone: result.tone };
    return result.text;
  }

  onMount(() => () => clearTimeout(sayTimer));
</script>

<form class="bed" novalidate onsubmit={onSubmit}>
  {#if whole}
    <div class="nf-field">
      <label class="ui-label" for={`${uid}-full`}>Full name</label>
      <input
        class="ui-field"
        id={`${uid}-full`}
        type="text"
        autocomplete="name"
        autocapitalize="words"
        spellcheck="false"
        enterkeyhint="done"
        aria-invalid={errors.full ? 'true' : undefined}
        aria-describedby={errors.full ? `${uid}-full-error` : undefined}
        bind:this={fullEl}
        bind:value={full}
        oninput={() => onInput('full')}
      />
      <p class="ui-help nf-error" id={`${uid}-full-error`}>
        {#if errors.full}<span class="nf-dot" aria-hidden="true"></span>{errors.full}{/if}
      </p>
    </div>
  {:else}
    <div class="nf-split">
      <div class="nf-field">
        <label class="ui-label" for={`${uid}-first`}>First name</label>
        <input
          class="ui-field"
          id={`${uid}-first`}
          type="text"
          autocomplete="given-name"
          autocapitalize="words"
          spellcheck="false"
          enterkeyhint="done"
          aria-invalid={errors.first ? 'true' : undefined}
          aria-describedby={errors.first ? `${uid}-first-error` : undefined}
          bind:this={firstEl}
          bind:value={first}
          oninput={() => onInput('first')}
        />
        <p class="ui-help nf-error" id={`${uid}-first-error`}>
          {#if errors.first}<span class="nf-dot" aria-hidden="true"></span>{errors.first}{/if}
        </p>
      </div>
      <div class="nf-field">
        <label class="ui-label" for={`${uid}-last`}>Last name</label>
        <input
          class="ui-field"
          id={`${uid}-last`}
          type="text"
          autocomplete="family-name"
          autocapitalize="words"
          spellcheck="false"
          enterkeyhint="done"
          aria-invalid={errors.last ? 'true' : undefined}
          aria-describedby={errors.last ? `${uid}-last-error` : undefined}
          bind:this={lastEl}
          bind:value={last}
          oninput={() => onInput('last')}
        />
        <p class="ui-help nf-error" id={`${uid}-last-error`}>
          {#if errors.last}<span class="nf-dot" aria-hidden="true"></span>{errors.last}{/if}
        </p>
      </div>
    </div>
  {/if}

  <div class="nf-row">
    <button type="submit" class="ui-btn ui-btn-sm ui-btn-primary" bind:this={buttonEl}>Continue</button>
    <p class="nf-saved" class:is-empty={saved === null}>
      <span class="nf-saved-label">Saved as</span>
      <span class="nf-saved-name">{saved ?? 'Nothing yet'}</span>
    </p>
  </div>
  <p class="vh" role="status">{said}</p>
</form>

{#if whole}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={kept > 0}></span>
    <span class="ui-meter-label">{kept > 0 ? 'Kept as written, in its order' : 'Takes a name of any length'}</span>
    <span class="ui-meter-value nf-kept">{wordCount(kept)}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Tries <span class="ui-count">{tries}</span></span>
  <span class="ui-stat">
    Names refused
    <span class="ui-count" class:is-error={refused > 0} class:is-ok={whole && saved !== null}>{refused}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Type a name of one word, such as Sukarno, and press Continue.</span>
    <span class="ui-hint-touch">Type a name of one word, or tap Sukarno below.</span>
  {/if}
</p>

<style>
  .bed {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: var(--s-2);
    padding: var(--s-4) 0 var(--s-2);
  }

  .nf-split {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
    gap: 0 var(--s-3);
  }

  .nf-field {
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
    min-width: 0;
  }

  .nf-error {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-height: 1.45em;
    margin-top: -2px;
    color: var(--ui-error);
  }

  .nf-dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
  }

  .nf-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--s-2) var(--s-3);
  }

  .nf-saved {
    display: flex;
    align-items: baseline;
    gap: var(--s-2);
    min-width: 0;
    font-size: var(--fs-small);
    line-height: 1.3;
  }

  .nf-saved-label {
    flex: none;
    color: var(--ui-muted);
  }

  .nf-saved-name {
    min-width: 0;
    color: var(--ui-ink);
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .nf-saved.is-empty .nf-saved-name {
    color: var(--ui-muted);
    font-weight: 500;
  }

  .nf-kept {
    margin-left: auto;
  }
</style>
