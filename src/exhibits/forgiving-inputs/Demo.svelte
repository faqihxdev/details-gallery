<script lang="ts">
  import { meta } from './meta';
  import { PHONE_SAMPLES, readPhone } from './phone';

  const STRICT_MAX_LENGTH = 8;

  // Without: strict pattern, hard length limit, error on every keystroke.
  let strictValue = $state('');
  let strictError = $state('');
  let strictResult = $state('');

  const isStrictValid = (val: string) => /^\d{8}$/.test(val);

  function checkStrict(val: string) {
    strictResult = '';
    strictError = isStrictValid(val) ? '' : 'Invalid phone number';
  }

  function onStrictSubmit(e: SubmitEvent) {
    e.preventDefault();
    checkStrict(strictValue);
    if (isStrictValid(strictValue)) {
      strictResult = `Saved ${strictValue}.`;
    }
  }

  // With: any common format, errors after leaving the field, cleared as soon as fixed.
  let goodInputEl: HTMLInputElement | undefined = $state();
  let goodValue = $state('');
  let goodError = $state('');
  let goodResult = $state('');
  let goodShowing = $state(false);

  function settleGood() {
    goodResult = '';
    if (!goodValue.trim()) {
      goodShowing = false;
      goodError = '';
      return;
    }
    const result = readPhone(goodValue);
    goodShowing = Boolean(result.error);
    goodError = result.error ?? '';
    if (result.formatted) {
      goodValue = result.formatted;
    }
  }

  function onGoodInput() {
    goodResult = '';
    if (!goodValue.trim()) {
      goodShowing = false;
      goodError = '';
      return;
    }
    if (!goodShowing) return;
    const result = readPhone(goodValue);
    goodError = result.error ?? '';
    goodShowing = Boolean(result.error);
  }

  function onGoodSubmit(e: SubmitEvent) {
    e.preventDefault();
    const result = readPhone(goodValue);
    if (result.error || !result.formatted) {
      goodShowing = true;
      goodError = result.error ?? 'Enter a valid Singapore phone number.';
      goodInputEl?.focus();
      return;
    }
    goodValue = result.formatted;
    goodError = '';
    goodShowing = false;
    goodResult = `Saved as +65 ${result.formatted}.`;
  }

  function applySample(sample: string) {
    // A pasted value is cut at maxlength, so mimic that for the strict field.
    strictValue = sample.slice(0, STRICT_MAX_LENGTH);
    checkStrict(strictValue);
    goodValue = sample;
    settleGood();
  }
</script>

<div class="exhibit-plinth">
  {#if meta.tryPrompt}
    <p class="exhibit-try">{meta.tryPrompt}</p>
  {/if}

  <div class="samples">
    <p id="samples-label">Fill both fields with</p>
    <ul class="sample-list" aria-labelledby="samples-label">
      {#each PHONE_SAMPLES as sample}
        <li>
          <button type="button" class="sample" onclick={() => applySample(sample)}>
            {sample}
          </button>
        </li>
      {/each}
    </ul>
  </div>

  <div class="exhibit-pair">
    <figure class="specimen specimen-without">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        Without
      </figcaption>
      <form class="phone-form" novalidate onsubmit={onStrictSubmit}>
        <label class="field-label" for="phone-strict">Phone number</label>
        <input
          class="field"
          id="phone-strict"
          name="phone"
          maxlength={STRICT_MAX_LENGTH}
          inputmode="numeric"
          autocomplete="off"
          aria-describedby="phone-strict-error"
          aria-invalid={strictError ? 'true' : undefined}
          bind:value={strictValue}
          oninput={() => checkStrict(strictValue)}
        />
        <div class="field-feedback">
          <p class="field-error" id="phone-strict-error" aria-live="polite">{strictError}</p>
        </div>
        <button type="submit" class="save">Save number</button>
        <p class="form-result" role="status">{strictResult}</p>
      </form>
    </figure>

    <figure class="specimen specimen-with">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        With
      </figcaption>
      <form class="phone-form" novalidate onsubmit={onGoodSubmit}>
        <label class="field-label" for="phone-good">Phone number</label>
        <input
          class="field"
          id="phone-good"
          name="phone"
          type="tel"
          inputmode="tel"
          autocomplete="tel-national"
          aria-describedby="phone-good-hint phone-good-error"
          aria-invalid={goodError ? 'true' : undefined}
          bind:this={goodInputEl}
          bind:value={goodValue}
          onblur={settleGood}
          oninput={onGoodInput}
        />
        <div class="field-feedback">
          <p class="field-hint" id="phone-good-hint">
            Singapore number. Spaces, dashes and +65 are fine.
          </p>
          <p class="field-error" id="phone-good-error" aria-live="polite">{goodError}</p>
        </div>
        <button type="submit" class="save">Save number</button>
        <p class="form-result" role="status">{goodResult}</p>
      </form>
    </figure>
  </div>
</div>

<style>
  .samples {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 12px;
    font-size: 0.9375rem;
    color: var(--muted);
  }

  .sample-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .sample {
    min-height: 36px;
    padding: 0 12px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--surface);
    color: var(--ink);
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }

  .sample:hover {
    border-color: var(--muted);
  }

  .phone-form {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }

  .field-label {
    font-weight: 700;
  }

  .field-hint {
    color: var(--muted);
    font-size: 0.9375rem;
  }

  .field {
    width: 100%;
    height: 46px;
    margin-top: 6px;
    padding: 0 12px;
    border: 1.5px solid var(--line);
    border-radius: var(--radius-control);
    background: var(--surface);
    font-size: 1.0625rem;
    font-variant-numeric: tabular-nums;
  }

  .field:focus-visible {
    outline-offset: 1px;
  }

  .field[aria-invalid='true'] {
    border-color: var(--error);
  }

  .field-feedback {
    display: grid;
    align-content: start;
    gap: 2px;
    width: 100%;
    margin-top: 6px;
  }

  @media (min-width: 720px) {
    .field-feedback {
      min-height: 46px;
    }
  }

  .field-error {
    min-height: 1.45em;
    color: var(--error);
    font-size: 0.9375rem;
  }

  .save {
    min-height: 44px;
    margin-top: 10px;
    padding: 0 18px;
    border: 0;
    border-radius: var(--radius-control);
    background: var(--ink);
    color: var(--surface);
    font-weight: 700;
    cursor: pointer;
  }

  .form-result {
    min-height: 1.55em;
    margin-top: 10px;
    color: var(--ok);
    font-size: 0.9375rem;
  }
</style>
