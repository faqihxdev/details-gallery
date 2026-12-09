<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { FIELDS, LABEL, SAMPLE_EMAIL, count, problemWith, type FieldId, type Values } from './form';

  interface Props {
    mode: 'disabled' | 'enabled';
    showState?: boolean;
    /** Starts with the email address filled in and the box left unticked. */
    prefill?: boolean;
  }

  let { mode, showState = false, prefill = false }: Props = $props();

  let email = $state(untrack(() => (prefill ? SAMPLE_EMAIL : '')));
  let terms = $state(false);
  let presses = $state(0);
  let dead = $state(0);
  let errors = $state<Partial<Record<FieldId, string>>>({});
  let reported = $state<FieldId[]>([]);
  let done = $state(false);
  let joinedAs = $state('');
  let announcement = $state('');

  let emailEl: HTMLInputElement | undefined = $state();
  let termsEl: HTMLInputElement | undefined = $state();
  let buttonEl: HTMLButtonElement | undefined = $state();
  let summaryEl: HTMLDivElement | undefined = $state();
  let doneEl: HTMLDivElement | undefined = $state();

  const locked = $derived(mode === 'disabled');
  const id = $derived(`es-${mode}`);
  const values = $derived<Values>({ email, terms });
  const live = $derived(Object.fromEntries(FIELDS.map((f) => [f, problemWith(f, values)])) as Record<FieldId, string>);
  const complete = $derived(FIELDS.every((f) => !live[f]));
  const shut = $derived(locked && !complete);
  const left = $derived(reported.filter((f) => errors[f]).length);

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } => {
    if (locked) {
      if (done) {
        return dead > 0
          ? { text: `Joined, after ${count(dead, 'press', 'presses')} that did nothing.`, tone: 'miss' }
          : { text: 'Joined, once every gap was filled.' };
      }
      if (dead > 0) {
        return complete
          ? { text: 'The button woke up, but nothing ever said what had been missing.', tone: 'miss' }
          : { text: `${count(dead, 'press', 'presses')} did nothing, and nothing said what was missing.`, tone: 'miss' };
      }
      return { text: '' };
    }
    if (done) return { text: 'Joined. Every press either said what was missing or sent the form.', tone: 'hit' };
    if (reported.length > 0 && left === 0) return { text: 'All fixed. Press Join the list again.', tone: 'hit' };
    if (reported.length > 0) return { text: 'Each problem links to its field, and clears once it is fixed.' };
    return { text: '' };
  });

  function deadPress() {
    presses += 1;
    dead += 1;
  }

  function onGate() {
    if (shut) deadPress();
  }

  function onEmailKey(e: KeyboardEvent) {
    // A disabled default button blocks Enter in the field, so the browser sends nothing and says nothing.
    if (shut && e.key === 'Enter') deadPress();
  }

  async function succeed() {
    joinedAs = email.trim();
    done = true;
    announcement = '';
    await tick();
    if (!doneEl) return;
    doneEl.focus();
    playTactile(doneEl, 'select');
  }

  async function report() {
    errors = Object.fromEntries(FIELDS.filter((f) => live[f]).map((f) => [f, live[f]]));
    reported = FIELDS.filter((f) => live[f]);
    announcement = '';
    await tick();
    summaryEl?.focus();
    if (buttonEl) playTactile(buttonEl, 'miss', 0.6);
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (shut) return;
    presses += 1;
    if (complete) succeed();
    else report();
  }

  /** Once a field has been reported, it is checked on every change: the message follows the value and goes when it is right. */
  function recheck(field: FieldId) {
    if (locked || !reported.includes(field)) return;
    const problem = live[field];
    const had = Boolean(errors[field]);
    if (problem) {
      errors = { ...errors, [field]: problem };
      if (!had) announcement = `${problem}.`;
      return;
    }
    if (!had) return;
    const rest = { ...errors };
    delete rest[field];
    errors = rest;
    const remaining = reported.filter((f) => errors[f]).length;
    announcement = `${LABEL[field]} fixed. ${remaining > 0 ? `${count(remaining, 'problem')} left.` : 'Nothing missing now.'}`;
  }

  function jump(e: MouseEvent, field: FieldId) {
    e.preventDefault();
    (field === 'email' ? emailEl : termsEl)?.focus();
  }
</script>

<div class="bed">
  {#if done}
    <div
      class="done ui-well"
      tabindex="-1"
      role="group"
      aria-labelledby="{id}-done-title"
      aria-describedby="{id}-done-text"
      bind:this={doneEl}
    >
      <span class="done-tick" aria-hidden="true">
        <svg viewBox="0 0 16 16"><path d="M3.5 8.4 6.6 11.4 12.5 5" /></svg>
      </span>
      <p class="done-title" id="{id}-done-title">You’re on the list</p>
      <p class="ui-help done-text" id="{id}-done-text">We’ll write to {joinedAs}.</p>
    </div>
  {:else}
    <!-- The window has room for the title or the summary, not both, so the summary takes its place and the title stays as the form’s name. -->
    <div class="intro" class:vh={reported.length > 0}>
      <p class="intro-title" id="{id}-title">Join the waiting list</p>
      <p class="ui-help">We’ll email you when a place opens.</p>
    </div>

    {#if reported.length > 0}
      <div
        class="summary"
        class:is-clear={left === 0}
        tabindex="-1"
        role="group"
        aria-labelledby="{id}-summary-title"
        aria-describedby="{id}-summary-list"
        bind:this={summaryEl}
      >
        <p class="summary-title" id="{id}-summary-title">{left > 0 ? 'There is a problem' : 'All fixed'}</p>
        <ul class="summary-list" id="{id}-summary-list">
          {#each reported as field (field)}
            <li>
              {#if errors[field]}
                <a class="summary-link" href="#{id}-{field}" onclick={(e) => jump(e, field)}>{errors[field]}</a>
              {:else}
                <span class="summary-fixed">
                  <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.3 5.7 10 11 4.4" /></svg>
                  {LABEL[field]} fixed
                </span>
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    <form class="form" novalidate aria-labelledby="{id}-title" onsubmit={onSubmit}>
      <div class="field">
        <div class="field-head">
          <label class="ui-label" for="{id}-email">Email address</label>
          {#if errors.email}
            <span class="message" id="{id}-email-message">
              <span class="message-dot" aria-hidden="true"></span>
              <span class="vh">Error:</span>
              {errors.email}
            </span>
          {/if}
        </div>
        <input
          class="ui-field input"
          id="{id}-email"
          type="email"
          inputmode="email"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          enterkeyhint="go"
          aria-invalid={errors.email ? 'true' : undefined}
          aria-describedby={errors.email ? `${id}-email-message` : undefined}
          bind:this={emailEl}
          bind:value={email}
          oninput={() => recheck('email')}
          onkeydown={onEmailKey}
        />
      </div>

      <div class="check">
        <input
          id="{id}-terms"
          type="checkbox"
          aria-invalid={errors.terms ? 'true' : undefined}
          aria-describedby={errors.terms ? `${id}-terms-message` : undefined}
          bind:this={termsEl}
          bind:checked={terms}
          onchange={() => recheck('terms')}
        />
        <label class="check-label" for="{id}-terms">I agree to the terms</label>
        {#if errors.terms}
          <span class="message check-message" id="{id}-terms-message">
            <span class="message-dot" aria-hidden="true"></span>
            <span class="vh">Error:</span>
            {errors.terms}
          </span>
        {/if}
      </div>

      <!-- The gate catches presses on the disabled button, which the browser does not pass on. -->
      <span class="gate" class:is-shut={shut} onclick={onGate} role="presentation">
        <button type="submit" class="ui-btn ui-btn-primary submit" disabled={shut} bind:this={buttonEl}>
          Join the list
        </button>
      </span>
    </form>
  {/if}
</div>

{#if !locked}
  <div class="ui-meter needs" class:is-off={!showState}>
    <span class="ui-meter-label">{complete ? 'Ready' : 'Needs'}</span>
    <ul class="needs-list">
      {#each FIELDS as field (field)}
        <li class="need" class:is-met={!live[field]}>
          {#if live[field]}
            <span class="ui-meter-dot is-lit" aria-hidden="true"></span>
          {:else}
            <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.3 5.7 10 11 4.4" /></svg>
          {/if}
          {LABEL[field]}
        </li>
      {/each}
    </ul>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Presses <span class="ui-count">{presses}</span></span>
  <span class="ui-stat">
    Did nothing
    <span class="ui-count" class:is-error={dead > 0} class:is-ok={!locked && presses > 0}>{dead}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Press Join the list with something left out.</span>
    <span class="ui-hint-touch">Tap Join the list with something left out.</span>
  {/if}
</p>

<p class="vh" aria-live="polite">{announcement}</p>

<style>
  .bed {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: var(--s-2);
  }

  .intro {
    display: grid;
    gap: 2px;
    margin-bottom: auto;
    padding-bottom: var(--s-2);
  }

  .intro-title {
    font-size: 1.0625rem;
    font-weight: 700;
    letter-spacing: -0.016em;
    line-height: 1.35;
  }

  .form {
    display: grid;
    gap: var(--s-2);
  }

  .field {
    display: grid;
    gap: 6px;
  }

  .field-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 2px var(--s-2);
    line-height: 1.35;
  }

  .input {
    height: 44px;
  }

  /* This card’s accent is a red close to the error red, so a focus ring in it would read as an error. */
  .input:focus-visible:not([aria-invalid='true']) {
    box-shadow:
      inset 0 0 0 2px var(--ui-ink),
      0 0 0 4px color-mix(in srgb, var(--ui-ink) 10%, transparent);
  }

  .input[aria-invalid='true']:focus-visible,
  .check input:focus-visible {
    outline-color: var(--ui-ink);
  }

  .message {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--ui-error);
    font-size: var(--fs-small);
    font-weight: 600;
    line-height: 1.35;
  }

  .message-dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
  }

  .check {
    position: relative;
    display: grid;
    grid-template-columns: 22px minmax(0, 1fr);
    align-items: center;
    gap: 0 var(--s-3);
    min-height: 44px;
  }

  .check input {
    -webkit-appearance: none;
    appearance: none;
    position: relative;
    width: 22px;
    height: 22px;
    margin: 0;
    border-radius: var(--r-chip);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1.5px var(--ui-muted);
    cursor: pointer;
    transition:
      background-color var(--t-quick) ease,
      box-shadow var(--t-quick) ease;
  }

  .check input::after {
    content: '';
    position: absolute;
    inset: 0;
    background: center / 14px 14px no-repeat
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 14'%3E%3Cpath d='M3 7.3 5.7 10 11 4.4' fill='none' stroke='%23ffffff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    opacity: 0;
  }

  .check input:checked {
    background: var(--ui-accent);
    box-shadow: none;
  }

  .check input:checked::after {
    opacity: 1;
  }

  .check input[aria-invalid='true'] {
    box-shadow:
      inset 0 0 0 2px var(--ui-error),
      0 0 0 3px color-mix(in srgb, var(--ui-error) 14%, transparent);
  }

  .check-label {
    font-weight: 500;
    line-height: 1.35;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  /* The whole row ticks the box, so the target is the row and not the 22 px square. */
  .check-label::before {
    content: '';
    position: absolute;
    inset: 0;
  }

  .check-message {
    grid-column: 2;
  }

  .gate {
    display: block;
  }

  .gate.is-shut {
    cursor: not-allowed;
  }

  .submit {
    width: 100%;
    touch-action: manipulation;
  }

  .submit:disabled {
    background: #c9ced3;
    color: #f4f5f6;
    filter: none;
    pointer-events: none;
  }

  .summary {
    display: grid;
    gap: 2px;
    padding: 10px 14px;
    border-radius: var(--r-well);
    background: color-mix(in srgb, var(--ui-error) 5%, var(--ui-surface));
    box-shadow: inset 0 0 0 2px var(--ui-error);
    animation: rise var(--t-settle) var(--ease-settle) both;
  }

  .summary:focus {
    outline: 2px solid var(--ui-accent);
    outline-offset: 2px;
  }

  .summary.is-clear {
    background: color-mix(in srgb, var(--ui-ok) 6%, var(--ui-surface));
    box-shadow: inset 0 0 0 2px var(--ui-ok);
  }

  .summary-title {
    font-size: var(--fs-small);
    font-weight: 700;
    line-height: 1.4;
  }

  .summary-list {
    display: grid;
  }

  .summary-link,
  .summary-fixed {
    display: flex;
    align-items: center;
    min-height: 28px;
    font-size: var(--fs-small);
    font-weight: 600;
    line-height: 1.3;
  }

  .summary-link {
    width: fit-content;
    color: var(--ui-error);
    text-decoration: underline;
    text-underline-offset: 2px;
    -webkit-tap-highlight-color: transparent;
  }

  .summary-fixed {
    gap: 6px;
    color: var(--ui-ok);
  }

  .summary-fixed svg,
  .need svg,
  .done-tick svg {
    flex: none;
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (pointer: coarse) {
    .summary-link {
      min-height: 44px;
    }
  }

  .done {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: var(--s-4);
    text-align: center;
    animation: rise var(--t-settle) var(--ease-settle) both;
  }

  .done:focus {
    outline: 2px solid var(--ui-accent);
    outline-offset: 2px;
  }

  .done-tick {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    margin-bottom: 4px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--ui-ok) 12%, var(--ui-surface));
    color: var(--ui-ok);
  }

  .done-tick svg {
    width: 18px;
    height: 18px;
  }

  .done-title {
    font-weight: 700;
    letter-spacing: -0.012em;
  }

  .done-text {
    max-width: 100%;
    overflow-wrap: anywhere;
  }

  .needs-list {
    display: flex;
    flex-wrap: wrap;
    gap: 4px var(--s-3);
  }

  .need {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--ui-ink);
  }

  .need.is-met {
    color: var(--ui-ok);
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .summary,
    .done {
      animation: none;
    }

    .check input {
      transition: none;
    }
  }
</style>
