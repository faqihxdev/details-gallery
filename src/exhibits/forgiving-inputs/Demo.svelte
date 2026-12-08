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

<div class="exhibit-plinth">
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
      <div class="specimen-art">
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
          <p
            class="status form-result"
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

    <figure class="specimen specimen-with">
      <figcaption>
        <span class="specimen-mark" aria-hidden="true"></span>
        With
      </figcaption>
      <div class="specimen-art">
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
          <p
            class="status form-result"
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
</div>

<style>
  .samples {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 14px;
    padding: 11px 14px 13px 18px;
    border: 1px solid transparent;
    border-radius: 18px;
    background:
      var(--fn-module-bg) padding-box,
      var(--fn-bevel-rim) border-box;
    box-shadow: var(--fn-shadow-strip);
    font-size: 0.9375rem;
    letter-spacing: -0.008em;
    color: var(--muted);
  }

  .sample-list {
    display: flex;
    flex-wrap: wrap;
    gap: 9px;
  }

  .sample {
    min-height: 44px;
    padding: 0 14px;
    border: 1px solid transparent;
    border-radius: 10px;
    background:
      var(--fn-keycap-bg) padding-box,
      var(--fn-keycap-rim) border-box;
    box-shadow: var(--fn-shadow-keycap);
    color: var(--ink);
    font-family: var(--fn-mono);
    font-size: 0.8125rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition:
      transform 360ms var(--fn-spring),
      box-shadow 200ms var(--fn-settle);
  }

  @media (hover: hover) and (pointer: fine) {
    .sample:hover {
      transform: translateY(-0.5px);
      background:
        var(--fn-keycap-hover-bg) padding-box,
        var(--fn-keycap-rim) border-box;
      box-shadow: var(--fn-shadow-keycap-hover);
    }
  }

  .sample:active {
    transform: translateY(1.5px);
    box-shadow: var(--fn-shadow-keycap-press);
    transition:
      transform 60ms var(--fn-press-ease),
      box-shadow 60ms var(--fn-press-ease);
  }

  .phone-form {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    flex: 1;
  }

  .field-label {
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .field-hint {
    color: var(--muted);
    font-size: 0.9rem;
    line-height: 1.45;
  }

  .field {
    width: 100%;
    height: 48px;
    margin-top: 8px;
    padding: 0 14px;
    border: 1px solid hsl(var(--fn-shadow-hue) / 0.57);
    border-radius: 11px;
    background: linear-gradient(180deg, #e9e5dc 0%, #f1eee7 34%, #f5f2ec 100%);
    box-shadow:
      inset 0 3px 5px -1px hsl(var(--fn-shadow-hue) / 0.14),
      inset 0 -1px 0 rgb(255 255 255 / 0.6),
      0 1px 0 rgb(255 255 255 / 0.95);
    font-family: var(--fn-mono);
    font-size: 1rem;
    font-variant-numeric: tabular-nums;
    caret-color: var(--aim);
    transition:
      border-color 140ms ease,
      box-shadow 160ms ease;
  }

  .field:focus-visible {
    outline: none;
    border-color: var(--aim);
    background: #ffffff;
    box-shadow:
      inset 0 2px 3px -1px hsl(var(--fn-shadow-hue) / 0.12),
      0 0 0 1px var(--aim),
      0 0 0 4px rgb(36 86 214 / 0.18);
  }

  .field[aria-invalid='true'] {
    border-color: var(--error);
    background: linear-gradient(180deg, #f3e3de 0%, #f8ece8 34%, #fbf1ee 100%);
    box-shadow:
      inset 0 3px 5px -1px rgb(120 24 16 / 0.14),
      inset 0 -1px 0 rgb(255 255 255 / 0.6),
      0 0 0 3px rgb(179 38 30 / 0.12);
  }

  .field[aria-invalid='true']:focus-visible {
    outline: 2px solid var(--aim);
    outline-offset: 2px;
    background: #fffaf9;
    box-shadow:
      inset 0 2px 3px -1px rgb(120 24 16 / 0.12),
      0 0 0 1px var(--error);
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
    color: var(--error);
    font-size: 0.9rem;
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
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: radial-gradient(
      circle at 46% 30%,
      #ffd4cf 0%,
      #e8554a 28%,
      var(--error) 64%,
      #7d1711 100%
    );
    box-shadow:
      0 0 0 1px rgb(110 20 14 / 0.36),
      0 0 5px 1px rgb(179 38 30 / 0.3);
  }

  .save {
    min-height: 44px;
    margin-top: 10px;
    margin-bottom: 14px;
    padding: 0 20px;
    border: 0;
    border-radius: 11px;
    background: var(--fn-keycap-dark-bg);
    box-shadow: var(--fn-shadow-keycap-dark);
    color: #fcfbf8;
    font-weight: 600;
    letter-spacing: -0.012em;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition:
      transform 380ms var(--fn-spring),
      box-shadow 200ms var(--fn-settle),
      filter 140ms ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .save:hover {
      transform: translateY(-0.5px);
      filter: brightness(1.12);
    }
  }

  .save:active {
    transform: translateY(1.5px);
    filter: brightness(0.96);
    box-shadow: var(--fn-shadow-keycap-dark-press);
    transition:
      transform 60ms var(--fn-press-ease),
      box-shadow 60ms var(--fn-press-ease);
  }

  .form-result {
    width: 100%;
    margin-top: 14px;
  }
</style>
