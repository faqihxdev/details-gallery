<script lang="ts">
  import { playTactile } from '../../lib/tactile-audio';
  import { ERROR_TEXT, HELP_TEXT, OK_TEXT, isEmail } from './email';

  interface Props {
    mode: 'eager' | 'patient';
    showState?: boolean;
    /** Called when the visitor steps into the field while the tray is typing into it. */
    ontakeover?: () => void;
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

  let { mode, showState = false, ontakeover }: Props = $props();

  let inputEl: HTMLInputElement | undefined = $state();
  let value = $state('');
  let status = $state<Status>('quiet');
  let activity = $state<Activity>('waiting');
  let keys = $state(0);
  let flagged = $state(0);
  let driven = $state(false);
  let said = $state('');

  const patient = $derived(mode === 'patient');
  const fieldId = $derived(`pv-${mode}`);
  const messageId = $derived(`pv-${mode}-message`);
  const times = $derived(`${flagged} ${flagged === 1 ? 'time' : 'times'}`);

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
      setStatus(filled && !valid ? 'error' : 'quiet');
      if (status === 'error') flagged += 1;
      return;
    }

    if (status !== 'error') {
      if (status === 'ok' && !valid) setStatus('quiet');
      activity = 'waiting';
    } else if (valid) {
      setStatus('ok');
      activity = 'fixed';
    } else if (!filled) {
      setStatus('quiet');
      activity = 'waiting';
    } else {
      activity = 'fixing';
    }
  }

  function onArrive() {
    if (patient) activity = status === 'error' ? 'fixing' : 'waiting';
  }

  function settle(how: 'left' | 'entered') {
    if (!patient) return;
    if (value.trim() === '') {
      setStatus('quiet');
      activity = 'waiting';
      return;
    }
    setStatus(isEmail(value) ? 'ok' : 'error');
    activity = how;
  }

  function onFocus() {
    if (driven) ontakeover?.();
    onArrive();
  }

  function onBlur() {
    if (!driven) settle('left');
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    settle('entered');
  }

  export function typeChar(char: string) {
    driven = true;
    value += char;
    onType();
  }

  export function arrive() {
    driven = true;
    onArrive();
  }

  export function leave() {
    driven = false;
    settle('left');
  }

  /** Ends a run part way: a field the visitor is not in counts as left. */
  export function release() {
    if (!driven) return;
    driven = false;
    if (document.activeElement !== inputEl) settle('left');
  }

  export function clear() {
    driven = false;
    value = '';
    status = 'quiet';
    activity = 'waiting';
    keys = 0;
    flagged = 0;
    said = '';
  }
</script>

<form class="bed" novalidate onsubmit={onSubmit}>
  <label class="ui-label" for={fieldId}>Email address</label>
  <input
    class="ui-field field"
    class:is-driven={driven}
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
    onblur={onBlur}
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
    <span class="ui-meter-dot" class:is-lit={activity === 'fixing'}></span>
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
    <span class="ui-hint-pointer">Type an email address, slowly.</span>
    <span class="ui-hint-touch">Type an email address, or tap Type it for me.</span>
  {/if}
</p>

<style>
  .bed {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: var(--s-4) 0 var(--s-2);
  }

  .field {
    margin-top: var(--s-2);
  }

  .field.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  .field.is-driven[aria-invalid='true'] {
    outline: 2px solid var(--ui-accent);
    outline-offset: 3px;
    box-shadow: inset 0 0 0 2px var(--ui-error);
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
</style>
