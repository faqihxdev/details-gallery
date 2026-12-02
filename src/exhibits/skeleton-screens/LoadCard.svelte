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
      <div class="load-card"><Entry {saved} /></div>
      <div class="load-foot"></div>
    </div>
  {/if}

  <div class="load-column load-flow">
    <article class="load-card" aria-label="Post" aria-busy={loading} bind:this={cardEl}>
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
      <button type="button" class="key key-small" onclick={() => load(true)}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
        </svg>
        Refresh
      </button>
      <p
        class="load-shift"
        class:is-still={shift === 0}
        class:is-moved={shift !== null && shift > 0}
      >
        Shift
        <span class="readout">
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

<style>
  /* The reserve is an unseen copy of the loaded column. It keeps the bay at
     full height, so the spinner card's collapse stays inside it instead of
     moving the page. */
  .load-stage {
    position: relative;
    display: grid;
    min-width: 0;
  }

  .load-column {
    display: grid;
    grid-area: 1 / 1;
    align-content: start;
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
    border-radius: 16px;
    background: linear-gradient(180deg, #ffffff 0%, #fbf9f5 58%, #f5f2eb 100%);
    box-shadow:
      inset 0 1px 0 #ffffff,
      inset 0 -1px 0 hsl(var(--fn-shadow-hue) / 0.05),
      0 0 0 1px hsl(var(--fn-shadow-hue) / 0.075),
      0 1.5px 0 0.5px hsl(34deg 14% 70% / 0.85),
      0 3px 2px hsl(var(--fn-shadow-hue) / 0.2),
      0 7px 10px -3px hsl(var(--fn-shadow-hue) / 0.17),
      0 17px 22px -12px hsl(var(--fn-shadow-hue) / 0.22);
  }

  .load-wait {
    display: grid;
    place-items: center;
    padding: 18px;
  }

  .load-spinner {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: conic-gradient(
      from 90deg,
      rgb(25 26 28 / 0) 0%,
      rgb(25 26 28 / 0.9) 92%,
      rgb(25 26 28 / 0) 100%
    );
    -webkit-mask: radial-gradient(
      farthest-side,
      transparent calc(100% - 2.6px),
      #000 calc(100% - 2.2px)
    );
    mask: radial-gradient(farthest-side, transparent calc(100% - 2.6px), #000 calc(100% - 2.2px));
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
    display: inline-flex;
    align-items: center;
    gap: 9px;
    color: var(--muted);
    font-size: 0.84rem;
    font-weight: 500;
  }

  .load-shift::before {
    content: '';
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--fn-led-off-bg);
    box-shadow: var(--fn-led-off-shadow);
  }

  .load-shift.is-still::before {
    background: var(--fn-led-ok-bg);
    box-shadow: var(--fn-led-ok-shadow);
  }

  .load-shift.is-still .readout {
    color: var(--fn-lcd-ok);
  }

  .load-shift.is-moved::before {
    background: radial-gradient(
      circle at 46% 30%,
      #ffd4cf 0%,
      #e8554a 28%,
      var(--error) 64%,
      #7d1711 100%
    );
    box-shadow:
      inset 0 0.5px 0.5px rgb(255 255 255 / 0.6),
      0 0 0 1px rgb(110 20 14 / 0.36),
      0 1px 0 1px rgb(255 255 255 / 0.9),
      0 0 5px 1px rgb(179 38 30 / 0.3);
  }

  .load-shift.is-moved .readout {
    color: var(--fn-lcd-err);
  }

  @keyframes load-spin {
    to {
      transform: rotate(1turn);
    }
  }
</style>
