<script lang="ts">
  import { onDestroy, tick, untrack } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import Entry from './Entry.svelte';

  interface Props {
    mode: 'spinner' | 'skeleton';
    delay: number;
    /** Incremented by the shared Reload key to restart this card. */
    run: number;
  }

  let { mode, delay, run }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let cardEl: HTMLElement | undefined = $state();
  let footEl: HTMLDivElement | undefined = $state();

  let loading = $state(true);
  let saved = $state(false);
  let shift = $state<number | null>(null);
  let announcement = $state('');

  let timer: ReturnType<typeof setTimeout> | undefined;
  let latest = 0;

  const hint = $derived(
    !announcement
      ? 'Press Refresh, then aim for it again while the post loads.'
      : shift
        ? `Refresh moved ${shift} px while the post loaded.`
        : 'Refresh stayed where it was.',
  );

  const footOffset = () =>
    stageEl && footEl
      ? footEl.getBoundingClientRect().top - stageEl.getBoundingClientRect().top
      : 0;

  async function setLoading(next: boolean): Promise<number> {
    const before = footOffset();
    loading = next;
    await tick();
    return Math.abs(footOffset() - before);
  }

  async function load(userTriggered = true) {
    const id = ++latest;
    clearTimeout(timer);
    announcement = '';

    let moved = 0;
    if (!loading) {
      moved = await setLoading(true);
      if (id !== latest) return;
      shift = Math.round(moved);
    }

    timer = setTimeout(async () => {
      moved = Math.max(moved, await setLoading(false));
      if (id !== latest) return;
      shift = Math.round(moved);
      if (userTriggered) {
        announcement =
          shift > 0
            ? `Post loaded. The layout shifted ${shift} pixels.`
            : 'Post loaded. Nothing moved.';
        if (cardEl) playTactile(cardEl, shift > 0 ? 'miss' : 'select', shift > 0 ? 0.9 : 1.4);
      }
    }, delay);
  }

  $effect(() => {
    const currentRun = run;
    untrack(() => void load(currentRun > 0));
  });

  onDestroy(() => {
    clearTimeout(timer);
  });
</script>

<div class="load-stage" bind:this={stageEl}>
  {#if mode === 'spinner'}
    <div class="load-column load-reserve" aria-hidden="true" inert>
      <div class="load-card ui-well"><Entry {saved} /></div>
      <div class="load-foot"></div>
    </div>
  {/if}

  <div class="load-column load-flow">
    <article class="load-card ui-well" aria-label="Post" aria-busy={loading} bind:this={cardEl}>
      {#if mode === 'skeleton'}
        <Entry bind:saved {loading} />
        {#if loading}
          <span class="vh">Loading</span>
        {/if}
      {:else if loading}
        <div class="load-wait">
          <span class="load-spinner" aria-hidden="true"></span>
          <span class="vh">Loading</span>
        </div>
      {:else}
        <Entry bind:saved />
      {/if}
    </article>

    <div class="load-foot" bind:this={footEl}>
      <button type="button" class="ui-btn ui-btn-sm" onclick={() => load(true)}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
        </svg>
        Refresh
      </button>
      <p class="load-shift ui-stat">
        Shift
        <span
          class="ui-count"
          class:is-ok={shift === 0}
          class:is-error={shift !== null && shift > 0}
        >
          {#if shift === null}
            <span class="vh">Measuring</span><span aria-hidden="true">—</span>
          {:else}
            {shift} px
          {/if}
        </span>
      </p>
    </div>
  </div>

  <p class="vh" role="status">{announcement}</p>
</div>

<p
  class="ui-hint"
  class:is-hit={Boolean(announcement) && shift === 0}
  class:is-miss={Boolean(announcement) && shift !== null && shift > 0}
  aria-hidden="true"
>
  {hint}
</p>

<style>
  /* The reserve is an unseen copy of the loaded column. It keeps the window at
     full height, so the spinner card's collapse stays inside it instead of
     moving the page. */
  .load-stage {
    position: relative;
    flex: 1 1 auto;
    display: grid;
    min-width: 0;
  }

  .load-column {
    display: flex;
    flex-direction: column;
    grid-area: 1 / 1;
    gap: 14px;
    min-width: 0;
  }

  .load-reserve {
    visibility: hidden;
    pointer-events: none;
  }

  .load-flow {
    align-self: start;
  }

  .load-card {
    position: relative;
    min-width: 0;
  }

  .load-wait {
    display: grid;
    place-items: center;
    padding: 18px;
  }

  .load-spinner {
    width: 22px;
    height: 22px;
    border: 2.5px solid var(--ui-line);
    border-top-color: var(--ui-ink);
    border-radius: 50%;
    animation: load-spin 760ms linear infinite;
  }

  .load-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 44px;
  }

  .load-shift {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 500;
  }

  @keyframes load-spin {
    to {
      transform: rotate(1turn);
    }
  }
</style>
