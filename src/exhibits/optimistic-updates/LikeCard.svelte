<script lang="ts">
  import { onDestroy } from 'svelte';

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
  let retryTarget = $state<boolean | null>(null);

  let latest = 0;
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const isOptimistic = $derived(mode === 'optimistic');
  const likeCount = $derived(POST.likes + (shown ? 1 : 0));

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
    const id = ++latest;

    fakeRequest().then(
      () => {
        confirmed = want;
      },
      () => {
        if (id !== latest) return;
        shown = confirmed;
        errorMessage = 'That didn’t save, so the post is back to how it was.';
        retryTarget = want;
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
    errorMessage = '';
    retryTarget = null;

    fakeRequest()
      .then(
        () => {
          confirmed = want;
          shown = want;
        },
        () => {
          errorMessage = 'That didn’t save. Check your connection and try again.';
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

  <p>{POST.body}</p>

  <div class="post-actions">
    <button
      type="button"
      class="like"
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

  <p class="post-error" aria-live="polite">
    {errorMessage}
    {#if retryTarget !== null}
      <button type="button" class="retry" onclick={onRetry}>Try again</button>
    {/if}
  </p>
</article>

<style>
  .post {
    display: grid;
    gap: 12px;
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
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--sunken);
    border: 1px solid var(--line);
    font-size: 0.8125rem;
    font-weight: 700;
  }

  .author {
    font-weight: 700;
    line-height: 1.2;
  }

  .when {
    color: var(--muted);
    font-size: 0.875rem;
    line-height: 1.3;
  }

  .post-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .like {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 40px;
    padding: 0 16px 0 12px;
    border: 1px solid var(--line);
    border-radius: var(--radius-pill);
    background: var(--surface);
    cursor: pointer;
  }

  .like:hover {
    border-color: var(--muted);
  }

  .like[aria-pressed='true'] {
    border-color: var(--dot);
  }

  .like-icon {
    position: relative;
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
  }

  .heart {
    width: 20px;
    height: 20px;
    fill: transparent;
    stroke: currentColor;
    stroke-width: 1.7;
    stroke-linejoin: round;
  }

  .like[aria-pressed='true'] .heart {
    fill: var(--dot);
    stroke: var(--dot);
  }

  .like.is-popping .heart {
    animation: pop 220ms ease-out;
  }

  @keyframes pop {
    40% {
      transform: scale(1.28);
    }
  }

  .spinner {
    position: absolute;
    inset: 2px;
    border: 2px solid var(--line);
    border-top-color: var(--ink);
    border-radius: 50%;
    opacity: 0;
    animation: spin 700ms linear infinite;
  }

  .like.is-pending {
    cursor: progress;
  }

  .like.is-pending .heart {
    opacity: 0;
  }

  .like.is-pending .spinner {
    opacity: 1;
  }

  @keyframes spin {
    to {
      transform: rotate(1turn);
    }
  }

  .like-count {
    color: var(--muted);
    font-size: 0.9375rem;
    font-variant-numeric: tabular-nums;
  }

  .post-error {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 10px;
    min-height: 1.55em;
    color: var(--error);
    font-size: 0.9375rem;
  }

  .retry {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
</style>
