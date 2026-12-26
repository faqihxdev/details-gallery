<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';

  interface Props {
    mode: 'wait' | 'optimistic';
    delay: number;
    fail: boolean;
  }

  const POST = {
    author: 'Mira Tan',
    initials: 'MT',
    when: '2 hours ago',
    body: 'Finished the reading nook at last. Cushions from the flea market, lamp from my grandmother’s flat.',
    likes: 128,
  };

  let { mode, delay, fail }: Props = $props();

  let buttonEl: HTMLButtonElement | undefined = $state();
  let confirmed = $state(false);
  let shown = $state(false);
  let pending = $state(false);
  let popping = $state(false);
  let errorMessage = $state('');
  /** How long the last change that was saved took, in ms. */
  let savedIn = $state<number | null>(null);
  let retryTarget = $state<boolean | null>(null);

  let latest = 0;
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const isOptimistic = $derived(mode === 'optimistic');
  const likeCount = $derived(POST.likes + (shown ? 1 : 0));
  const result = $derived.by(() => {
    if (savedIn === null) return '';
    if (savedIn === 0) return 'You saw it at once, since the server answered at once.';
    const took = `${(savedIn / 1000).toFixed(1)} s`;
    if (isOptimistic) return `You saw it at once. The server took ${took} to save it.`;
    return `You saw it ${took} after you pressed, once the server had saved it.`;
  });

  function fakeRequest(): Promise<void> {
    const d = delay;
    const shouldFail = fail;
    return new Promise((resolve, reject) => {
      const id = setTimeout(() => {
        timers.delete(id);
        if (shouldFail) reject(new Error('Request failed'));
        else resolve();
      }, d);
      timers.add(id);
    });
  }

  function triggerPop() {
    popping = false;
    if (buttonEl) void buttonEl.offsetWidth;
    popping = true;
  }

  function sendOptimistic(want: boolean) {
    errorMessage = '';
    retryTarget = null;
    savedIn = null;
    const id = ++latest;
    const took = delay;

    fakeRequest().then(
      () => {
        confirmed = want;
        if (id === latest) savedIn = took;
      },
      () => {
        if (id !== latest) return;
        if (buttonEl) buttonEl.dataset.tactileSkip = 'true';
        shown = confirmed;
        errorMessage = 'That didn’t save, so the post is back to how it was.';
        retryTarget = want;
        if (buttonEl) {
          playTactile(buttonEl, 'dud', { level: -1.9 });
          void tick().then(() => {
            if (buttonEl) delete buttonEl.dataset.tactileSkip;
          });
        }
      },
    );
  }

  function onLikeClick() {
    if (isOptimistic) {
      const next = !shown;
      shown = next;
      if (next) triggerPop();
      sendOptimistic(next);
      return;
    }

    if (pending) return;
    pending = true;
    const want = !confirmed;
    const took = delay;
    errorMessage = '';
    retryTarget = null;
    savedIn = null;

    fakeRequest()
      .then(
        () => {
          confirmed = want;
          shown = want;
          savedIn = took;
        },
        () => {
          errorMessage = 'That didn’t save. Check your connection and try again.';
          if (buttonEl) playTactile(buttonEl, 'dud', { level: -1.9 });
        },
      )
      .finally(() => {
        pending = false;
      });
  }

  function onRetry() {
    if (retryTarget === null) return;
    const want = retryTarget;
    shown = want;
    if (want) triggerPop();
    sendOptimistic(want);
    buttonEl?.focus();
  }

  onDestroy(() => {
    timers.forEach((id) => clearTimeout(id));
    timers.clear();
  });
</script>

<article class="post">
  <div class="post-head">
    <span class="avatar" aria-hidden="true">{POST.initials}</span>
    <div>
      <p class="author">{POST.author}</p>
      <p class="when">{POST.when}</p>
    </div>
  </div>

  <div class="post-media" aria-hidden="true"></div>

  <p class="post-body">{POST.body}</p>

  <div class="post-actions">
    <button
      type="button"
      class="ui-btn like"
      class:is-pending={pending}
      class:is-popping={popping}
      aria-pressed={shown}
      aria-busy={pending ? 'true' : undefined}
      bind:this={buttonEl}
      onclick={onLikeClick}
      onanimationend={() => {
        popping = false;
      }}
    >
      <span class="like-icon" aria-hidden="true">
        <svg class="heart" viewBox="0 0 24 24">
          <path
            d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z"
          />
        </svg>
        <span class="spinner"></span>
      </span>
      Like
    </button>
    <span class="like-count">{likeCount} likes</span>
  </div>

  <div class="post-foot" class:has-retry={retryTarget !== null}>
    <p
      class="ui-hint post-error"
      class:is-hit={isOptimistic && Boolean(savedIn)}
      class:is-miss={Boolean(errorMessage) || (!isOptimistic && Boolean(savedIn))}
      aria-hidden={errorMessage ? 'true' : undefined}
    >
      {errorMessage || result || 'Press Like, or turn on failure first to test rollback.'}
    </p>
    {#if retryTarget !== null}
      <button type="button" class="ui-btn ui-btn-sm retry" onclick={onRetry}>Try again</button>
    {/if}
  </div>
  <p class="vh" aria-live="polite">{errorMessage}</p>
</article>

<style>
  .post {
    display: flex;
    flex-direction: column;
    flex: 1;
    gap: 13px;
  }

  .post-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .avatar {
    display: grid;
    place-items: center;
    flex: none;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: var(--ui-accent);
    color: #ffffff;
    font-size: var(--fs-label);
    font-weight: 700;
    letter-spacing: 0.02em;
  }

  /* The white disc is a drawn sun, not a highlight. */
  .post-media {
    flex: 1 1 80px;
    min-height: 80px;
    border-radius: var(--r-well);
    background:
      radial-gradient(circle at 74% 30%, var(--ui-surface) 0 18px, transparent 19px),
      var(--ui-accent-strong);
  }

  .author {
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.014em;
  }

  .when {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.3;
  }

  .post-body {
    letter-spacing: -0.006em;
    text-wrap: pretty;
  }

  .post-actions {
    display: flex;
    align-items: center;
    gap: 14px;
    padding-top: 2px;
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
      fill 70ms ease,
      stroke 70ms ease,
      opacity 120ms ease;
  }

  .like[aria-pressed='true'] .heart {
    fill: var(--ui-accent-vivid);
    stroke: var(--ui-accent-vivid);
  }

  .like.is-popping .heart {
    animation: heart-pop 460ms var(--ease-pop) both;
  }

  .like.is-popping .like-icon::after {
    animation: heart-ring 460ms cubic-bezier(0.2, 0.7, 0.3, 1) both;
  }

  .spinner {
    position: absolute;
    inset: 1.5px;
    border: 2px solid var(--ui-line);
    border-top-color: var(--ui-ink);
    border-radius: 50%;
    opacity: 0;
    animation: spin 760ms linear infinite;
    transition: opacity 120ms ease;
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

  .post-foot {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    gap: 10px 12px;
    margin-top: auto;
    padding-top: 10px;
    border-top: 1px solid var(--ui-line);
  }

  .post-foot.has-retry {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .post-error {
    margin-top: 0;
    min-height: 2.8em;
    padding-top: 0;
    border-top: 0;
  }

  .retry {
    justify-self: end;
  }

  @media (max-width: 399px) {
    .post-foot.has-retry {
      grid-template-columns: minmax(0, 1fr);
    }

    .retry {
      justify-self: start;
    }
  }

  @keyframes spin {
    to {
      transform: rotate(1turn);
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
</style>
