<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { SAMPLE, SESSION_S, SKIP_TO_S, SPEED, WARN_S, characters, clock, minutes } from './session';

  interface Props {
    mode: 'silent' | 'warn';
    showState?: boolean;
  }

  type Phase = 'idle' | 'running' | 'warning' | 'expired' | 'out';
  type Outcome = 'sent' | 'extended' | 'back' | null;

  let { mode, showState = false }: Props = $props();

  let rootEl: HTMLDivElement | undefined = $state();
  let stageEl: HTMLDivElement | undefined = $state();
  let fieldEl: HTMLTextAreaElement | undefined = $state();
  let dialogEl: HTMLDivElement | undefined = $state();
  let endedEl: HTMLHeadingElement | undefined = $state();

  let phase = $state<Phase>('idle');
  let remaining = $state(SESSION_S);
  let draft = $state('');
  let saved = '';
  let outcome = $state<Outcome>(null);
  let warnings = $state(0);
  let lost = $state(0);
  let lastLost = $state(0);
  let kept = $state(0);
  let ended = $state(0);
  let seen = $state(false);
  let pageVisible = $state(true);
  let spokenMinutes = $state(Math.ceil(WARN_S / 60));
  let said = $state('');

  let last = 0;
  let returnTo: Element | null = null;

  const warns = $derived(mode === 'warn');
  const prefix = $derived(`tw-${mode}`);
  const live = $derived(phase === 'running' || phase === 'warning');
  const paused = $derived(live && (!seen || !pageVisible));
  const share = $derived(Math.max(0, remaining) / SESSION_S);

  const reading = $derived.by(() => {
    if (phase === 'idle') return 'Starts when you type';
    if (phase === 'expired' || phase === 'out') return 'Ended';
    const left = `${clock(remaining, 10)} left`;
    return paused ? `${left}, paused` : left;
  });

  /** `keys` is advice for keyboard users, left off on touch screens. */
  const hint = $derived.by((): { text: string; keys?: string; tone?: 'hit' | 'miss' } | null => {
    if (phase === 'warning') return { text: 'Choose Stay signed in, or let the clock run out.', keys: 'Escape also stays.' };
    if (phase === 'expired') {
      if (warns) return { text: kept > 0 ? `Signed out after a warning, and ${characters(kept)} were kept.` : 'Signed out after a warning.', tone: 'hit' };
      return { text: lastLost > 0 ? `Signed out without a warning, and ${characters(lastLost)} were lost.` : 'Signed out without a warning.', tone: 'miss' };
    }
    if (phase === 'out') return { text: 'Signed out. Your message was saved.', tone: 'hit' };
    if (outcome === 'extended') return { text: 'Stayed signed in, with another 10 minutes.', tone: 'hit' };
    if (outcome === 'sent') return { text: 'Sent. Sending reaches the server, so the session started again.' };
    if (outcome === 'back') {
      if (warns) return { text: kept > 0 ? `Signed back in with ${characters(kept)} where you left them.` : 'Signed back in.', tone: 'hit' };
      return { text: lastLost > 0 ? `Signed back in to an empty form. ${characters(lastLost)} were lost.` : 'Signed back in.', tone: 'miss' };
    }
    if (phase === 'running') {
      return warns
        ? { text: 'Wait for the warning, 3 minutes before the end. Typing does not stop the clock.' }
        : { text: 'Wait for the clock to run out. Typing does not stop it.' };
    }
    return null;
  });

  function say(text: string) {
    said = text;
  }

  function sound(voice: Parameters<typeof playTactile>[1], amount = 0.5) {
    if (stageEl) playTactile(stageEl, voice, amount);
  }

  const focusIsHere = () => {
    const active = document.activeElement;
    return !!active && !!rootEl?.contains(active);
  };

  function begin() {
    phase = 'running';
    remaining = SESSION_S;
    last = performance.now();
  }

  function step() {
    const now = performance.now();
    const seconds = (now - last) / 1000;
    last = now;
    if (!live || paused) return;
    remaining -= seconds * SPEED;
    if (phase === 'running' && warns && remaining <= WARN_S) void warn();
    if (phase === 'warning') {
      const whole = Math.ceil(remaining / 60);
      if (whole < spokenMinutes && remaining > 0) {
        spokenMinutes = whole;
        say(`${minutes(whole)} left.`);
      }
    }
    if (remaining <= 0) void expire();
  }

  async function warn() {
    phase = 'warning';
    warnings += 1;
    spokenMinutes = Math.ceil(WARN_S / 60);
    const here = focusIsHere();
    returnTo = here ? document.activeElement : null;
    sound('panel-open', 0.45);
    await tick();
    // Focus is moved only from inside this card. Someone typing in the other card keeps their place.
    if (here) dialogEl?.focus();
    else say(`You will be signed out in ${minutes(spokenMinutes)}. Choose Stay signed in to keep your session.`);
  }

  async function stay() {
    if (phase !== 'warning') return;
    const fromDialog = !!dialogEl?.contains(document.activeElement);
    phase = 'running';
    remaining = SESSION_S;
    outcome = 'extended';
    say('You are still signed in.');
    sound('select');
    await tick();
    if (!fromDialog) return;
    const target = returnTo instanceof HTMLElement && returnTo.isConnected && rootEl?.contains(returnTo) ? returnTo : fieldEl;
    target?.focus();
  }

  async function signOut() {
    const here = focusIsHere();
    saved = draft;
    kept = draft.length;
    phase = 'out';
    ended += 1;
    say('Signed out. Your message is saved.');
    sound('panel-close', 0.45);
    await tick();
    if (here) endedEl?.focus();
  }

  async function expire() {
    const here = focusIsHere();
    remaining = 0;
    ended += 1;
    if (warns) {
      saved = draft;
      kept = draft.length;
    } else {
      lastLost = draft.length;
      lost += draft.length;
      draft = '';
    }
    phase = 'expired';
    say(warns ? 'Your session has expired. Your message is saved.' : 'Your session has expired.');
    sound(warns ? 'panel-close' : 'miss', warns ? 0.45 : 0.6);
    await tick();
    if (here) endedEl?.focus();
  }

  async function signIn() {
    if (warns) draft = saved;
    begin();
    outcome = 'back';
    say(warns && draft ? 'Signed in. Your message is back.' : 'Signed in.');
    sound('select');
    await tick();
    fieldEl?.focus();
    fieldEl?.setSelectionRange(draft.length, draft.length);
  }

  function onInput() {
    if (phase === 'idle') begin();
    if (outcome === 'sent') outcome = null;
  }

  function onSend(e: SubmitEvent) {
    e.preventDefault();
    if (!draft.trim()) {
      fieldEl?.focus();
      return;
    }
    draft = '';
    begin();
    outcome = 'sent';
    say('Message sent.');
    sound('select');
  }

  function onDialogKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      void stay();
      return;
    }
    if (e.key !== 'Tab' || !dialogEl) return;
    const items = [...dialogEl.querySelectorAll<HTMLElement>('button')];
    const first = items[0];
    const lastItem = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === dialogEl)) {
      e.preventDefault();
      lastItem.focus();
    } else if (!e.shiftKey && active === lastItem) {
      e.preventDefault();
      first.focus();
    }
  }

  /** Starts the session, with a message to lose if the field is empty. */
  export function start() {
    if (phase !== 'idle') return;
    if (!draft) draft = SAMPLE;
    begin();
  }

  /** Moves the clock on to a moment before the warning. */
  export function skip() {
    start();
    if (phase === 'running' && remaining > SKIP_TO_S) remaining = SKIP_TO_S;
  }

  onMount(() => {
    last = performance.now();
    const timer = window.setInterval(step, 100);
    // The clock stops while the card is out of view, so a session never ends unseen.
    const observer = new IntersectionObserver(
      ([entry]) => {
        const half = Math.min(entry.boundingClientRect.height, window.innerHeight) / 2;
        seen = entry.isIntersecting && entry.intersectionRect.height >= half;
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    if (rootEl) observer.observe(rootEl);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  });
</script>

<svelte:document onvisibilitychange={() => (pageVisible = document.visibilityState === 'visible')} />

<div class="tw" bind:this={rootEl}>
  <div class="tw-stage ui-well" bind:this={stageEl}>
    <div class="tw-bar">
      <h2 class="tw-title">Support</h2>
      <span class="tw-who">
        <span class="tw-who-dot" class:is-on={phase !== 'expired' && phase !== 'out'} aria-hidden="true"></span>
        {phase === 'expired' || phase === 'out' ? 'Signed out' : 'Signed in as Ada'}
      </span>
    </div>

    {#if phase === 'expired' || phase === 'out'}
      <div class="tw-ended">
        <span class="tw-lock" aria-hidden="true">
          <svg viewBox="0 0 16 16"><path d="M4.5 7.5h7v6h-7zM6 7.5V5.6a2 2 0 0 1 4 0v1.9" /></svg>
        </span>
        <h3 class="tw-ended-title" tabindex="-1" bind:this={endedEl}>
          {phase === 'out' ? 'You have signed out' : 'Your session has expired'}
        </h3>
        <p class="tw-ended-text">
          {warns ? 'Your message is saved. Sign in to carry on.' : 'Sign in again to carry on.'}
        </p>
        <button type="button" class="ui-btn ui-btn-sm ui-btn-primary" onclick={signIn}>Sign in</button>
      </div>
    {:else}
      <form class="tw-form" onsubmit={onSend} inert={phase === 'warning'}>
        <label class="ui-label tw-label" for={`${prefix}-message`}>Your message</label>
        <textarea
          class="ui-field tw-field"
          id={`${prefix}-message`}
          rows="4"
          spellcheck="false"
          bind:this={fieldEl}
          bind:value={draft}
          oninput={onInput}
        ></textarea>
        <div class="tw-actions">
          <span class="ui-help">{characters(draft.length)}</span>
          <button type="submit" class="ui-btn ui-btn-sm ui-btn-primary">Send</button>
        </div>
      </form>
    {/if}

    {#if phase === 'warning'}
      <div class="tw-scrim">
        <div
          class="tw-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={`${prefix}-warn-title`}
          aria-describedby={`${prefix}-warn-text`}
          tabindex="-1"
          bind:this={dialogEl}
          onkeydown={onDialogKeydown}
        >
          <p class="tw-dialog-title" id={`${prefix}-warn-title`}>You will be signed out soon</p>
          <p class="tw-count" aria-hidden="true">{clock(remaining, 10)}</p>
          <p class="tw-dialog-text" id={`${prefix}-warn-text`}>
            <span class="vh">Your session ends in {minutes(spokenMinutes)}.</span>
            Your message is saved either way.
          </p>
          <div class="tw-dialog-actions">
            <button type="button" class="ui-btn ui-btn-sm ui-btn-primary" aria-keyshortcuts="Escape" onclick={stay}>
              Stay signed in
            </button>
            <button type="button" class="ui-btn ui-btn-sm" onclick={signOut}>Sign out</button>
          </div>
        </div>
      </div>
    {/if}
  </div>

  <div class="ui-meter" class:is-off={warns && !showState}>
    <span class="ui-meter-dot" class:is-lit={live && !paused}></span>
    <span class="ui-meter-label">Session</span>
    <span class="ui-meter-track" aria-hidden="true">
      <span class="ui-meter-fill tw-fill" class:is-low={phase === 'warning'} style:transform={`scaleX(${share})`}></span>
    </span>
    <span class="ui-meter-value">{reading}</span>
  </div>

  <p class="ui-stats">
    <span class="ui-stat">Warnings <span class="ui-count" class:is-ok={warnings > 0}>{warnings}</span></span>
    <span class="ui-stat">
      Characters lost
      <span class="ui-count" class:is-error={lost > 0} class:is-ok={warns && ended > 0}>{lost}</span>
    </span>
  </p>

  <p class="ui-hint" class:is-hit={hint?.tone === 'hit'} class:is-miss={hint?.tone === 'miss'}>
    {#if hint}
      <span>
        {hint.text}
        {#if hint.keys}<span class="ui-hint-pointer">{hint.keys}</span>{/if}
      </span>
    {:else}
      <span class="ui-hint-pointer">Type a message, then wait. The clock starts as you type.</span>
      <span class="ui-hint-touch">Type a message, or tap Start both.</span>
    {/if}
  </p>

  <p class="vh" aria-live="polite">{said}</p>
</div>

<style>
  .tw {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .tw-stage {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 262px;
    overflow: hidden;
  }

  .tw-bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 46px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .tw-title {
    margin: 0;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .tw-who {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    overflow: hidden;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .tw-who-dot {
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--ui-line);
  }

  .tw-who-dot.is-on {
    background: var(--ui-accent-vivid);
  }

  .tw-form {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    padding: 12px 14px 14px;
  }

  .tw-label {
    margin-bottom: 6px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 500;
  }

  .tw-field {
    flex: 1 1 auto;
    height: auto;
    min-height: 112px;
    padding: 10px 14px;
    font-family: inherit;
    line-height: 1.45;
    font-variant-numeric: normal;
    resize: none;
  }

  .tw-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    margin-top: 10px;
  }

  .tw-actions .ui-help {
    font-variant-numeric: tabular-nums;
  }

  .tw-ended {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 18px 14px;
    text-align: center;
  }

  .tw-lock {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    margin-bottom: 4px;
    border-radius: 50%;
    background: var(--ui-accent-strong);
    color: var(--ui-accent-ink);
  }

  .tw-lock svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linejoin: round;
  }

  .tw-ended-title {
    margin: 0;
    padding: 2px 4px;
    border-radius: var(--r-chip);
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .tw-ended-text {
    margin-bottom: 8px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    text-wrap: balance;
  }

  .tw-scrim {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: grid;
    place-items: center;
    padding: 10px;
    background: rgba(16, 24, 23, 0.46);
    animation: tw-fade var(--t-quick) ease both;
  }

  .tw-dialog {
    display: grid;
    justify-items: start;
    width: min(100%, 300px);
    padding: 14px;
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    animation: tw-rise var(--t-settle) var(--ease-settle) both;
  }

  .tw-dialog:focus {
    outline: none;
  }

  .tw-dialog-title {
    font-weight: 600;
    letter-spacing: -0.016em;
  }

  .tw-count {
    margin: 4px 0 2px;
    color: var(--ui-accent);
    font-family: var(--font-mono);
    font-size: 1.75rem;
    font-weight: 500;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }

  .tw-dialog-text {
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .tw-dialog-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
    margin-top: 12px;
  }

  .tw-dialog-actions .ui-btn {
    padding: 0 12px;
  }

  @keyframes tw-fade {
    from {
      opacity: 0;
    }
  }

  @keyframes tw-rise {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tw-scrim,
    .tw-dialog {
      animation: none;
    }
  }
</style>
