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

  <p class="post-body">{POST.body}</p>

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

  <div
    class="status post-error"
    class:is-miss={Boolean(errorMessage)}
    class:is-empty={!errorMessage && retryTarget === null}
    aria-live="polite"
  >
    {#if errorMessage}
      <span class="post-error-text">{errorMessage}</span>
    {/if}
    {#if retryTarget !== null}
      <button type="button" class="retry" onclick={onRetry}>Try again</button>
    {/if}
  </div>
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
    background: linear-gradient(180deg, #e3dfd5 0%, #eeebe4 100%);
    box-shadow:
      inset 0 1px 2px hsl(var(--fn-shadow-hue) / 0.18),
      inset 0 0 0 1px hsl(var(--fn-shadow-hue) / 0.08),
      0 1px 0 rgb(255 255 255 / 0.92);
    font-size: 0.8125rem;
    font-weight: 700;
    letter-spacing: 0.01em;
  }

  .author {
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.014em;
  }

  .when {
    color: var(--muted);
    font-size: 0.84rem;
    line-height: 1.3;
  }

  .post-body {
    line-height: 1.5;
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
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 17px 0 12px;
    border: 1px solid transparent;
    border-radius: var(--radius-pill);
    background:
      var(--fn-keycap-bg) padding-box,
      var(--fn-keycap-rim) border-box;
    box-shadow: var(--fn-shadow-keycap);
    font-weight: 600;
    letter-spacing: -0.012em;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition:
      transform 380ms var(--fn-spring),
      box-shadow 200ms var(--fn-settle);
  }

  @media (hover: hover) and (pointer: fine) {
    .like:hover {
      transform: translateY(-0.5px);
      background:
        var(--fn-keycap-hover-bg) padding-box,
        var(--fn-keycap-rim) border-box;
      box-shadow: var(--fn-shadow-keycap-hover);
    }
  }

  .like[aria-pressed='true'] {
    background:
      linear-gradient(180deg, #ffffff 0%, #fff8f6 58%, #fdeeea 100%) padding-box,
      linear-gradient(180deg, rgb(255 214 205 / 0.95) 0%, rgb(220 59 36 / 0.6) 100%) border-box;
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 1),
      inset 0 -1px 0 rgb(220 59 36 / 0.06),
      0 1px 0 #f0c2b8,
      0 2px 0 #e2a195,
      0 2.5px 1.5px rgb(150 40 22 / 0.2),
      0 5px 8px -2px rgb(190 50 28 / 0.16),
      0 11px 16px -8px rgb(190 50 28 / 0.14);
  }

  .like:active,
  .like[aria-pressed='true']:active {
    transform: translateY(1.5px);
    box-shadow: var(--fn-shadow-keycap-press);
    transition:
      transform 60ms var(--fn-press-ease),
      box-shadow 60ms var(--fn-press-ease);
  }

  .like.is-pending,
  .like.is-pending:hover {
    transform: translateY(1.5px);
    background:
      linear-gradient(180deg, #f1eee7 0%, #f5f2ec 100%) padding-box,
      var(--fn-keycap-rim) border-box;
    box-shadow: var(--fn-shadow-keycap-press);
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
    border: 1.5px solid var(--dot);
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
    fill: var(--dot);
    stroke: var(--dot);
  }

  .like.is-popping .heart {
    animation: fn-heart-pop 460ms var(--fn-spring-pop) both;
  }

  .like.is-popping .like-icon::after {
    animation: fn-heart-ring 460ms cubic-bezier(0.2, 0.7, 0.3, 1) both;
  }

  .spinner {
    position: absolute;
    inset: 1.5px;
    border: 0;
    border-radius: 50%;
    background: conic-gradient(
      from 90deg,
      rgb(25 26 28 / 0) 0%,
      rgb(25 26 28 / 0.9) 92%,
      rgb(25 26 28 / 0) 100%
    );
    -webkit-mask: radial-gradient(
      farthest-side,
      transparent calc(100% - 2.4px),
      #000 calc(100% - 2px)
    );
    mask: radial-gradient(farthest-side, transparent calc(100% - 2.4px), #000 calc(100% - 2px));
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
    color: var(--muted);
    font-family: var(--fn-mono);
    font-size: 0.84rem;
    font-variant-numeric: tabular-nums;
  }

  .post-error {
    margin-top: auto;
  }

  .post-error-text {
    flex: 1 1 180px;
  }

  .retry {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    margin-left: auto;
    padding: 0 14px;
    border: 1px solid transparent;
    border-radius: 10px;
    background:
      var(--fn-keycap-bg) padding-box,
      var(--fn-keycap-rim) border-box;
    box-shadow: var(--fn-shadow-keycap);
    color: var(--ink);
    font-size: 0.84rem;
    font-weight: 600;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition:
      transform 360ms var(--fn-spring),
      box-shadow 200ms var(--fn-settle);
  }

  .retry:active {
    transform: translateY(1.5px);
    box-shadow: var(--fn-shadow-keycap-press);
    transition:
      transform 60ms var(--fn-press-ease),
      box-shadow 60ms var(--fn-press-ease);
  }

  @keyframes spin {
    to {
      transform: rotate(1turn);
    }
  }

  @keyframes fn-heart-pop {
    from {
      transform: scale(0.35);
    }
    to {
      transform: scale(1);
    }
  }

  @keyframes fn-heart-ring {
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
