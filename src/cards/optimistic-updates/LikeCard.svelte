<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import Picture from '../../components/Picture.svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { NOOK } from './nook';

  interface Props {
    mode: 'wait' | 'optimistic';
    delay: number;
    fail: boolean;
  }

  const LIKES = 128;
  const HEART = 'M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z';

  let { mode, delay, fail }: Props = $props();

  let buttonEl: HTMLButtonElement | undefined = $state();
  let shown = $state(false);
  let popping = $state(false);
  /** What the server has said to the latest press. */
  let answer = $state<'none' | 'sent' | 'saved' | 'failed'>('none');
  /** How long the server takes over the latest press, in ms. */
  let took = $state(0);
  /** How long the post took to change after it, in ms. It counts up during the wait. */
  let waited = $state<number | null>(null);
  let retryTarget = $state<boolean | null>(null);
  let sent = $state(0);

  /** What the server has. */
  let confirmed = false;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let clock: ReturnType<typeof setInterval> | undefined;

  const isOptimistic = $derived(mode === 'optimistic');
  const pending = $derived(!isOptimistic && answer === 'sent');
  const changed = $derived(answer === 'saved' || (isOptimistic && answer === 'sent'));
  const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}\u00a0s`;

  const errorMessage = $derived.by(() => {
    if (answer !== 'failed') return '';
    if (!isOptimistic) return 'That didn’t save. Check your connection and try again.';
    return `Not saved, so your like is ${retryTarget ? 'undone' : 'back'}.`;
  });
  const result = $derived.by(() => {
    if (answer === 'none') return '';
    if (pending) return 'Waiting for the server.';
    if (took === 0) return 'You saw it at once, since the server answered at once.';
    if (!isOptimistic) return `You saw it after ${seconds(took)}, once the server had saved it.`;
    return `You saw it at once.${answer === 'saved' ? ` The server took ${seconds(took)} to save it.` : ''}`;
  });

  function triggerPop() {
    popping = false;
    if (buttonEl) void buttonEl.offsetWidth;
    popping = true;
  }

  function change(want: boolean) {
    shown = want;
    if (want) triggerPop();
  }

  function send(want: boolean) {
    const id = ++sent;
    const failing = fail;
    took = delay;
    answer = 'sent';
    waited = 0;
    retryTarget = null;
    if (isOptimistic) {
      change(want);
    } else {
      const pressed = performance.now();
      clock = setInterval(() => (waited = performance.now() - pressed), 100);
    }

    const timer = setTimeout(() => {
      timers.delete(timer);
      if (!failing) confirmed = want;
      // An answer to an older press says nothing about the latest one.
      if (id !== sent) return;
      answer = failing ? 'failed' : 'saved';
      if (failing && buttonEl) playTactile(buttonEl, 'dud', { level: -1.9 });
      if (!isOptimistic) {
        clearInterval(clock);
        waited = took;
        if (!failing) change(want);
      } else if (failing) {
        if (buttonEl) buttonEl.dataset.tactileSkip = 'true';
        shown = confirmed;
        retryTarget = want;
        void tick().then(() => delete buttonEl?.dataset.tactileSkip);
      }
    }, took);
    timers.add(timer);
  }

  function onRetry() {
    if (retryTarget === null) return;
    send(retryTarget);
    buttonEl?.focus();
  }

  onDestroy(() => {
    timers.forEach((id) => clearTimeout(id));
    clearInterval(clock);
  });
</script>

<article class="post" data-answer={answer}>
  <div class="post-media"><Picture picture={NOOK} /></div>

  <div>
    <p class="author">Mira Tan</p>
    <p>Finished the reading nook at last.</p>
  </div>

  <div class="post-actions">
    <button
      type="button"
      class="ui-btn like"
      class:is-pending={pending}
      class:is-popping={popping}
      aria-pressed={shown}
      aria-busy={pending ? 'true' : undefined}
      bind:this={buttonEl}
      onclick={() => !pending && send(!shown)}
      onanimationend={() => {
        popping = false;
      }}
    >
      <span class="like-icon" aria-hidden="true">
        <svg class="heart" viewBox="0 0 24 24"><path d={HEART} /></svg>
        <span class="spinner"></span>
      </span>
      Like
    </button>
    <span class="like-count">{LIKES + (shown ? 1 : 0)} likes</span>
  </div>

  <!-- From the press to the server's answer, with a heart where the post changed. -->
  <div class="ui-meter" class:is-failed={answer === 'failed'} style:--took={`${took}ms`} aria-hidden="true">
    <span class="ui-meter-label">Pressed</span>
    <span class="wait">
      <span class="ui-meter-track">
        {#key sent}
          <span class="ui-meter-fill" class:is-sent={answer !== 'none'}></span>
        {/key}
      </span>
      {#if changed}
        <svg class="changed" class:is-late={!isOptimistic} class:is-off={!shown} viewBox="0 0 24 24"><path d={HEART} /></svg>
      {/if}
    </span>
    <span class="ui-meter-label answer">{answer === 'failed' ? 'Failed' : 'Saved'}</span>
  </div>

  <p class="ui-stats">
    <span class="ui-stat">
      You waited
      <span class="ui-count" class:is-ok={waited === 0 && !pending} class:is-error={waited !== null && waited > 0}>{seconds(waited ?? 0)}</span>
    </span>
  </p>

  <div class="post-foot" class:has-retry={retryTarget !== null}>
    <p
      class="ui-hint post-hint"
      class:is-hit={isOptimistic && changed && took > 0}
      class:is-miss={answer === 'failed' || (!isOptimistic && answer === 'saved' && took > 0)}
      aria-hidden={errorMessage ? 'true' : undefined}
    >
      {errorMessage || result || 'Press Like, or turn on failure first to test rollback.'}
    </p>
    {#if retryTarget !== null}
      <button type="button" class="ui-btn ui-btn-sm" onclick={onRetry}>Try again</button>
    {/if}
  </div>
  <p class="vh" aria-live="polite">{errorMessage}</p>
</article>

<style>
  .post {
    display: flex;
    flex-direction: column;
    flex: 1;
    gap: var(--s-3);
  }

  .post-media {
    flex: 1 1 0;
    min-height: 112px;
    border-radius: var(--r-well);
    overflow: hidden;
  }

  .author {
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .post-actions {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .like {
    padding: 0 17px 0 12px;
    border-radius: var(--r-pill);
  }

  .like.is-pending,
  .like.is-pending:hover {
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-muted);
    transform: none;
    cursor: progress;
  }

  .like-icon {
    position: relative;
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
  }

  .like-icon::after {
    content: '';
    position: absolute;
    inset: 1px;
    border: 1.5px solid var(--ui-accent-vivid);
    border-radius: 50%;
    opacity: 0;
    pointer-events: none;
  }

  .heart {
    width: 20px;
    height: 20px;
    fill: transparent;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linejoin: round;
    transform-box: fill-box;
    transform-origin: center;
    transition:
      fill var(--t-press) ease,
      stroke var(--t-press) ease,
      opacity var(--t-quick) ease;
  }

  .like[aria-pressed='true'] .heart {
    fill: var(--ui-accent-vivid);
    stroke: var(--ui-accent-vivid);
  }

  .like.is-popping .heart {
    animation: heart-pop var(--t-spring) var(--ease-pop) both;
  }

  .like.is-popping .like-icon::after {
    animation: heart-ring var(--t-spring) var(--ease-settle) both;
  }

  .spinner {
    position: absolute;
    inset: 1.5px;
    border: 2px solid var(--ui-line);
    border-top-color: var(--ui-ink);
    border-radius: 50%;
    opacity: 0;
    animation: spin 760ms linear infinite;
    transition: opacity var(--t-quick) ease;
  }

  .like.is-pending .heart {
    opacity: 0;
  }

  .like.is-pending .spinner {
    opacity: 1;
  }

  .like-count {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-variant-numeric: tabular-nums;
  }

  .wait {
    position: relative;
    flex: 1;
    margin-inline: 6px;
  }

  .ui-meter-track {
    display: block;
  }

  .ui-meter-fill.is-sent {
    animation: fill var(--took) linear both;
  }

  .is-failed .ui-meter-fill {
    background: var(--ui-error);
  }

  .answer {
    min-width: 2.9em;
  }

  .changed {
    position: absolute;
    top: 50%;
    left: 0;
    width: 24px;
    height: 24px;
    margin: -12px 0 0 -12px;
    fill: var(--ui-accent-vivid);
    stroke: var(--ui-surface);
    stroke-width: 3;
    stroke-linejoin: round;
    paint-order: stroke;
    animation: heart-pop var(--t-spring) var(--ease-pop) both;
  }

  .changed.is-late {
    left: 100%;
  }

  .changed.is-off {
    fill: var(--ui-line);
  }

  .post-foot {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    gap: var(--s-3);
    min-height: 51px;
    padding-top: 10px;
    border-top: 1px solid var(--ui-line);
  }

  .post-foot.has-retry {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .post-hint {
    align-self: start;
    margin-top: 0;
    min-height: 0;
    padding-top: 0;
    border-top: 0;
  }

  @keyframes spin {
    to {
      transform: rotate(1turn);
    }
  }

  @keyframes fill {
    to {
      transform: scaleX(1);
    }
  }

  @keyframes heart-pop {
    from {
      transform: scale(0.35);
    }
    to {
      transform: scale(1);
    }
  }

  @keyframes heart-ring {
    0% {
      opacity: 0.8;
      transform: scale(0.6);
    }
    100% {
      opacity: 0;
      transform: scale(2.1);
    }
  }

  /* Without motion the track stays empty until the server answers. */
  @media (prefers-reduced-motion: reduce) {
    .ui-meter-fill.is-sent {
      animation: none;
    }

    .post:is([data-answer='saved'], [data-answer='failed']) .ui-meter-fill {
      transform: scaleX(1);
    }
  }
</style>
