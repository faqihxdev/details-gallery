<script lang="ts">
  import { playTactile } from '../../lib/tactile-audio';
  import { ERROR_TEXT, HELP_TEXT, OK_TEXT, isEmail } from './email';

  interface Props {
    mode: 'eager' | 'patient';
    showState?: boolean;
  }

  type Status = 'quiet' | 'error' | 'ok';
  type Activity = 'waiting' | 'left' | 'entered' | 'fixing' | 'fixed';

  const ACTIVITY: Record<Activity, string> = {
    waiting: 'Waiting for you to finish',
    left: 'Checked on leaving',
    entered: 'Checked on Enter',
    fixing: 'Checking as you fix it',
    fixed: 'Cleared as soon as fixed',
  };

  let { mode, showState = false }: Props = $props();

  let inputEl: HTMLInputElement | undefined = $state();
  let value = $state('');
  let status = $state<Status>('quiet');
  let activity = $state<Activity>('waiting');
  let keys = $state(0);
  let flagged = $state(0);
  let said = $state('');
  let lastChecked: string | null = null;

  const patient = $derived(mode === 'patient');
  const fieldId = $derived(`pv-${mode}`);
  const messageId = $derived(`pv-${mode}-message`);
  const times = $derived(`${flagged}\u00a0${flagged === 1 ? 'time' : 'times'}`);

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } => {
    if (keys === 0) return { text: '' };
    if (!patient) {
      if (flagged === 0) return { text: 'Nothing flagged. Type the address letter by letter.' };
      return isEmail(value)
        ? { text: `Interrupted ${times} before the address was finished.`, tone: 'miss' }
        : { text: `Interrupted ${times} while you were still typing.`, tone: 'miss' };
    }
    if (activity === 'fixed') return { text: 'The error went on the key that fixed it.', tone: 'hit' };
    if (activity === 'fixing') return { text: 'Still wrong. It clears on the key that fixes it.' };
    if (status === 'error') return { text: 'Flagged once you had finished. Fix it and it clears.' };
    if (activity === 'waiting') return { text: 'Quiet while you type. Leave the field or press Enter.' };
    return { text: 'Checked once you had finished, and it was right.', tone: 'hit' };
  });

  function setStatus(next: Status) {
    if (next === status) return;
    status = next;
    said = next === 'error' ? ERROR_TEXT : next === 'ok' ? OK_TEXT : '';
    if (!inputEl) return;
    if (next === 'error') playTactile(inputEl, 'miss', 0.8);
    else if (next === 'ok') playTactile(inputEl, 'select');
  }

  function onType() {
    keys += 1;
    const filled = value.trim() !== '';
    const valid = isEmail(value);

    if (!patient) {
      setStatus(filled ? (valid ? 'ok' : 'error') : 'quiet');
      if (status === 'error') flagged += 1;
      return;
    }

    if (status !== 'error') {
      if (status === 'ok' && !valid) setStatus('quiet');
      if (!filled) lastChecked = null;
      activity = 'waiting';
    } else if (valid) {
      setStatus('ok');
      lastChecked = value;
      activity = 'fixed';
    } else if (!filled) {
      setStatus('quiet');
      lastChecked = null;
      activity = 'waiting';
    } else {
      activity = 'fixing';
    }
  }

  function onFocus() {
    if (patient) activity = status === 'error' ? 'fixing' : 'waiting';
  }

  function settle(how: 'left' | 'entered') {
    if (!patient) return;
    if (value.trim() === '') {
      lastChecked = null;
      setStatus('quiet');
      activity = 'waiting';
      return;
    }
    if (value === lastChecked) return;
    lastChecked = value;
    setStatus(isEmail(value) ? 'ok' : 'error');
    activity = how;
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    settle('entered');
  }
</script>

<form class="bed" novalidate onsubmit={onSubmit}>
  <p class="pv-title">Sign up</p>
  <label class="ui-label" for={fieldId}>Email address</label>
  <input
    class="ui-field field"
    id={fieldId}
    type="email"
    inputmode="email"
    autocomplete="off"
    autocapitalize="none"
    spellcheck="false"
    enterkeyhint="done"
    aria-invalid={status === 'error' ? 'true' : undefined}
    aria-describedby={messageId}
    bind:this={inputEl}
    bind:value
    oninput={onType}
    onfocus={onFocus}
    onblur={() => settle('left')}
  />
  <p class="ui-help message" class:is-error={status === 'error'} class:is-ok={status === 'ok'} id={messageId}>
    {#if status === 'error'}
      <span class="message-dot" aria-hidden="true"></span>{ERROR_TEXT}
    {:else if status === 'ok'}
      <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.3 5.7 10 11 4.4" /></svg>{OK_TEXT}
    {:else}
      {HELP_TEXT}
    {/if}
  </p>
  <p class="vh" role="status">{said}</p>
</form>

{#if patient}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={status !== 'quiet'}></span>
    <span class="ui-meter-label">{ACTIVITY[activity]}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Keys <span class="ui-count">{keys}</span></span>
  <span class="ui-stat">
    Interruptions
    <span
      class="ui-count"
      class:is-error={!patient && flagged > 0}
      class:is-ok={patient && keys > 0 && flagged === 0}
    >
      {flagged}
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    Type an email address, slowly.
  {/if}
</p>

<style>
  .bed {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    padding: 0 0 var(--s-2);
  }

  .pv-title {
    margin-bottom: var(--s-3);
    font-size: 1.0625rem;
    font-weight: 700;
    letter-spacing: -0.016em;
    line-height: 1.35;
  }

  .field {
    margin-top: var(--s-2);
  }

  .message {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-height: 1.45em;
    margin-top: 6px;
    white-space: nowrap;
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

  @media (forced-colors: active) {
    .message-dot {
      forced-color-adjust: none;
      background: CanvasText;
    }
  }
</style>
