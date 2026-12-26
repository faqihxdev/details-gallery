<script lang="ts">
  import { readPhone } from './phone';

  interface Props {
    /** `strict`: digits only, a hard length limit, and an error on every keystroke. `good`: any common
        format, an error after leaving the field, cleared as soon as it is fixed. */
    mode: 'strict' | 'good';
  }

  let { mode }: Props = $props();

  const STRICT_MAX_LENGTH = 8;

  const strict = $derived(mode === 'strict');
  const id = $derived(`phone-${mode}`);

  let inputEl: HTMLInputElement | undefined = $state();
  let value = $state('');
  let error = $state('');
  let result = $state<{ text: string; hit: boolean } | null>(null);

  function checkStrict(): boolean {
    const valid = /^\d{8}$/.test(value);
    error = valid ? '' : 'Invalid phone number';
    return valid;
  }

  function onInput() {
    result = null;
    if (strict) checkStrict();
    else if (error) error = value.trim() ? (readPhone(value).error ?? '') : '';
  }

  function onBlur() {
    if (strict) return;
    result = null;
    const read = value.trim() ? readPhone(value) : null;
    error = read?.error ?? '';
    if (read?.formatted) value = read.formatted;
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (strict) {
      result = checkStrict() ? { text: `Saved ${value}.`, hit: true } : { text: 'Not saved.', hit: false };
      return;
    }
    const read = readPhone(value);
    error = read.error ?? '';
    if (!read.formatted) {
      result = { text: 'Not saved.', hit: false };
      inputEl?.focus();
      return;
    }
    value = read.formatted;
    result = { text: `Saved as +65 ${read.formatted}.`, hit: true };
  }
</script>

<form class="phone-form" novalidate onsubmit={onSubmit}>
  <label class="ui-label" for={id}>Phone number</label>
  <input
    class="ui-field field"
    {id}
    name="phone"
    type={strict ? 'text' : 'tel'}
    maxlength={strict ? STRICT_MAX_LENGTH : undefined}
    inputmode={strict ? 'numeric' : 'tel'}
    autocomplete={strict ? 'off' : 'tel-national'}
    aria-describedby={strict ? `${id}-error` : `${id}-hint ${id}-error`}
    aria-invalid={error ? 'true' : undefined}
    bind:this={inputEl}
    bind:value
    onblur={onBlur}
    oninput={onInput}
  />
  <div class="field-feedback">
    {#if !strict}
      <p class="ui-help" id={`${id}-hint`}>Singapore number. Spaces, dashes and +65 are fine.</p>
    {/if}
    <p class="field-error" id={`${id}-error`} aria-live="polite">{error}</p>
  </div>
  <button type="submit" class="ui-btn ui-btn-primary save">Save number</button>
  <p
    class="ui-hint form-result"
    class:is-hit={result?.hit}
    class:is-miss={result && !result.hit}
    aria-hidden={result ? 'true' : undefined}
  >
    {result?.text ?? 'Type +65 9123 4567, then press Save number.'}
  </p>
  <p class="vh" role="status">{result?.text}</p>
</form>

<style>
  .phone-form {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    flex: 1;
    padding-top: 28px;
  }

  .field {
    margin-top: 8px;
  }

  .field-feedback {
    display: grid;
    align-content: start;
    gap: 2px;
    width: 100%;
    margin-top: 6px;
  }

  @media (min-width: 720px) and (max-width: 1099px) {
    .field-feedback {
      min-height: 66px;
    }
  }

  @media (min-width: 1100px) {
    .field-feedback {
      min-height: 46px;
    }
  }

  .field-error {
    min-height: 1.45em;
    color: var(--ui-error);
    font-size: var(--fs-small);
    line-height: 1.45;
  }

  .field[aria-invalid='true'] + .field-feedback .field-error {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .field[aria-invalid='true'] + .field-feedback .field-error::before {
    content: '';
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
  }

  .save {
    width: 100%;
    margin: 14px 0;
  }

  .form-result {
    width: 100%;
  }

  @media (forced-colors: active) {
    .field[aria-invalid='true'] + .field-feedback .field-error::before {
      forced-color-adjust: none;
      background: CanvasText;
    }
  }
</style>
