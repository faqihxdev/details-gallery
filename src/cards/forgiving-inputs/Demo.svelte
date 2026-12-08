<script lang="ts">
  import { PHONE_SAMPLES, readPhone } from './phone';

  const STRICT_MAX_LENGTH = 8;

  // Without: strict pattern, hard length limit, error on every keystroke.
  let strictValue = $state('');
  let strictError = $state('');
  let strictResult = $state('');
  let strictResultState = $state<'hit' | 'miss' | null>(null);

  const isStrictValid = (val: string) => /^\d{8}$/.test(val);

  function checkStrict(val: string) {
    strictResult = '';
    strictResultState = null;
    strictError = isStrictValid(val) ? '' : 'Invalid phone number';
  }

  function onStrictSubmit(e: SubmitEvent) {
    e.preventDefault();
    checkStrict(strictValue);
    if (isStrictValid(strictValue)) {
      strictResult = `Saved ${strictValue}.`;
      strictResultState = 'hit';
    } else {
      strictResult = 'Not saved.';
      strictResultState = 'miss';
    }
  }

  // With: any common format, errors after leaving the field, cleared as soon as fixed.
  let goodInputEl: HTMLInputElement | undefined = $state();
  let goodValue = $state('');
  let goodError = $state('');
  let goodResult = $state('');
  let goodResultState = $state<'hit' | 'miss' | null>(null);
  let goodShowing = $state(false);

  function settleGood() {
    goodResult = '';
    goodResultState = null;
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
    goodResultState = null;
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
      goodResult = 'Not saved.';
      goodResultState = 'miss';
      goodInputEl?.focus();
      return;
    }
    goodValue = result.formatted;
    goodError = '';
    goodShowing = false;
    goodResult = `Saved as +65 ${result.formatted}.`;
    goodResultState = 'hit';
  }

  function applySample(sample: string) {
    // A pasted value is cut at maxlength, so mimic that for the strict field.
    strictValue = sample.slice(0, STRICT_MAX_LENGTH);
    checkStrict(strictValue);
    goodValue = sample;
    settleGood();
  }
</script>

<div class="pm-set">
  <div class="pm-pair">
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        <form class="phone-form" novalidate onsubmit={onStrictSubmit}>
          <label class="ui-label" for="phone-strict">Phone number</label>
          <input
            class="ui-field field"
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
          <button type="submit" class="ui-btn ui-btn-primary save">Save number</button>
          <p
            class="ui-hint form-result"
            class:is-hit={strictResultState === 'hit'}
            class:is-miss={strictResultState === 'miss'}
            aria-hidden={strictResult ? 'true' : undefined}
          >
            {strictResult || 'Try a sample below, then press Save number.'}
          </p>
          <p class="vh" role="status">{strictResult}</p>
        </form>
      </div>
    </figure>

    <figure class="pm-pair-card pm-with">
      <i class="pm-card-line" aria-hidden="true"></i>
      <i class="pm-foil-base" aria-hidden="true"></i>
      <i class="pm-foil-tex" aria-hidden="true"></i>
      <i class="pm-foil-glare" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        With
      </figcaption>
      <div class="pm-window">
        <form class="phone-form" novalidate onsubmit={onGoodSubmit}>
          <label class="ui-label" for="phone-good">Phone number</label>
          <input
            class="ui-field field"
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
            <p class="ui-help" id="phone-good-hint">
              Singapore number. Spaces, dashes and +65 are fine.
            </p>
            <p class="field-error" id="phone-good-error" aria-live="polite">{goodError}</p>
          </div>
          <button type="submit" class="ui-btn ui-btn-primary save">Save number</button>
          <p
            class="ui-hint form-result"
            class:is-hit={goodResultState === 'hit'}
            class:is-miss={goodResultState === 'miss'}
            aria-hidden={goodResult ? 'true' : undefined}
          >
            {goodResult || 'Try a sample below, then press Save number.'}
          </p>
          <p class="vh" role="status">{goodResult}</p>
        </form>
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel">
    <p class="pm-tray-label" id="samples-label">Fill both fields with</p>
    <ul class="pm-tray-list" aria-labelledby="samples-label">
      {#each PHONE_SAMPLES as sample}
        <li>
          <button type="button" class="pm-chip pm-chip-mono" onclick={() => applySample(sample)}>
            {sample}
          </button>
        </li>
      {/each}
    </ul>
  </div>
</div>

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
</style>
