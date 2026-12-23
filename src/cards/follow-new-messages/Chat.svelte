<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { ARRIVING, CHAT, EARLIER, NEAR, PACE, type Message } from './chat';

  interface Props {
    /** always: every line pulls the chat to its end. reader: only while the reader is at the end. */
    mode: 'always' | 'reader';
    paused?: boolean;
    showState?: boolean;
    /** The reader has scrolled up in this chat. */
    onleave?: () => void;
  }

  let { mode, paused = false, showState = false, onleave }: Props = $props();

  const keeps = $derived(mode === 'reader');

  let frameEl: HTMLDivElement | undefined = $state();
  let logEl: HTMLDivElement | undefined = $state();
  let listEl: HTMLDivElement | undefined = $state();
  let jumpEl: HTMLButtonElement | undefined = $state();

  let messages = $state<(Message & { id: number; loaded: boolean })[]>(
    EARLIER.map((message, id) => ({ ...message, id, loaded: true })),
  );
  let following = $state(true);
  let away = $state(0);
  let unread = $state(0);
  let arrived = $state(0);
  let pulls = $state(0);
  let result = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });
  let said = $state('');

  /** The last scroll offset seen, and the furthest the chat could scroll when it last changed size. */
  let lastTop = 0;
  let end = 0;
  let opened = false;
  /** A message or a preview went in since the chat last changed size. */
  let grew = false;
  let started = false;
  let feedTimer = 0;
  const previewTimers = new Set<number>();

  const latest = $derived(messages[messages.length - 1]);

  /**
   * Whether the reader is at the end, measured from the end as it was before anything new. The
   * app only ever scrolls down, so moving up is always the reader's doing.
   */
  function readPosition(el: HTMLElement) {
    const top = el.scrollTop;
    const nowEnd = el.scrollHeight - el.clientHeight;
    if (Math.min(end, nowEnd) - top <= NEAR) follow();
    else if (top < lastTop) leave();
    lastTop = top;
    away = Math.max(0, Math.round(nowEnd - top));
  }

  /** A jump that the reader cut short on the way down leaves them further up. */
  function onScrollEnd(el: HTMLElement) {
    readPosition(el);
    if (Math.min(end, el.scrollHeight - el.clientHeight) - el.scrollTop > NEAR) leave();
  }

  function follow() {
    if (following) return;
    // The button goes away here, and must not take the focus with it.
    if (jumpEl && document.activeElement === jumpEl) logEl?.focus({ preventScroll: true });
    following = true;
    unread = 0;
    if (!keeps) return;
    said = '';
    result = { text: 'Back at the latest message, so the chat follows again.' };
  }

  function leave() {
    if (!following) return;
    following = false;
    if (keeps) result = { text: '' };
    onleave?.();
    if (started) return;
    started = true;
    feedTimer = window.setTimeout(feed, PACE.first);
  }

  /** The chat grew or shrank: a message, a preview that loaded, or a new window size. */
  function onResize() {
    const el = logEl;
    if (!el) return;
    if (opened) readPosition(el);
    const reading = !following;
    const before = el.scrollTop;
    if (following || (grew && !keeps)) el.scrollTop = el.scrollHeight;
    end = el.scrollHeight - el.clientHeight;
    if (grew && reading) settle(Math.round(el.scrollTop - before));
    opened = true;
    grew = false;
    readPosition(el);
  }

  /** What the change did to someone reading further up. */
  function settle(moved: number) {
    if (moved > 0) {
      pulls += 1;
      result = { text: `Pulled ${moved} px down, away from what you were reading.`, tone: 'miss' };
      // Said once. The log already reads out each new message.
      if (pulls === 1) said = 'Pulled down to the newest message.';
      if (frameEl) playTactile(frameEl, 'miss', 0.7);
    } else if (keeps && unread > 0) {
      const count = unread === 1 ? '1 message' : `${unread} messages`;
      result = { text: `Stayed where you were reading while ${count} arrived.`, tone: 'hit' };
    }
  }

  $effect(() => {
    if (!logEl || !listEl) return;
    const observer = new ResizeObserver(onResize);
    observer.observe(logEl);
    observer.observe(listEl);
    return () => observer.disconnect();
  });

  function feed() {
    if (!paused) add();
    if (arrived < ARRIVING.length) feedTimer = window.setTimeout(feed, PACE.gap);
  }

  export function add() {
    if (logEl) readPosition(logEl);
    const message = ARRIVING[arrived % ARRIVING.length];
    const id = messages.length;
    messages.push({ ...message, id, loaded: !message.link });
    arrived += 1;
    grew = true;

    if (!following) {
      unread += 1;
      // Said once, for the first. The count is in the button's name.
      if (keeps && unread === 1) said = 'New messages below. Jump to latest comes after the messages.';
    } else if (keeps) {
      result = { text: 'You were at the bottom, so the chat followed the new message.' };
    }

    if (message.link) {
      const timer = window.setTimeout(() => {
        previewTimers.delete(timer);
        messages[id].loaded = true;
        grew = true;
      }, PACE.preview);
      previewTimers.add(timer);
    }
  }

  async function jump() {
    if (!logEl) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    follow();
    await tick();
    logEl.scrollTo({ top: logEl.scrollHeight, behavior: still ? 'instant' : 'smooth' });
  }

  onDestroy(() => {
    clearTimeout(feedTimer);
    for (const timer of previewTimers) clearTimeout(timer);
  });
</script>

<div class="frame ui-well" bind:this={frameEl}>
  <p class="bar">
    <span class="title">{CHAT}</span>
    <span class="note">4 people</span>
  </p>

  <!-- A scrolling area has to take focus for the arrow keys to scroll it. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    class="log"
    role="log"
    aria-label={`${CHAT} messages`}
    aria-live={keeps && !following ? 'off' : 'polite'}
    tabindex="0"
    bind:this={logEl}
    onscroll={(e) => readPosition(e.currentTarget)}
    onscrollend={(e) => onScrollEnd(e.currentTarget)}
  >
    <div class="list" bind:this={listEl}>
      {#each messages as message (message.id)}
        <div class="message" class:is-new={message.id >= EARLIER.length}>
          <span class="face" aria-hidden="true">{message.from[0]}</span>
          <div class="body">
            <p class="from">{message.from}</p>
            <p>{message.text}{#if message.code}{' '}<strong class="code">{message.code}</strong>.{/if}</p>
            {#if message.link && message.loaded}
              <p class="preview">
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M8 14s4.5-4 4.5-7.4a4.5 4.5 0 0 0-9 0C3.5 10 8 14 8 14Z" />
                  <circle cx="8" cy="6.6" r="1.5" />
                </svg>
                <span><b>{message.link.title}</b><br />{message.link.about}</span>
              </p>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  </div>

  <div class="foot">
    {#if keeps && !following}
      <button type="button" class="ui-btn ui-btn-primary ui-btn-sm jump" bind:this={jumpEl} onclick={jump}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3.75 8.75 8 13l4.25-4.25" /></svg>
        <span>Jump to latest{#if unread > 0}<span class="vh">, </span><span class="unread">{unread} new</span>{/if}</span>
      </button>
    {:else}
      <p class="latest" aria-hidden="true">Latest from {latest.from}</p>
    {/if}
  </div>
</div>

{#if keeps}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={following}></span>
    <span class="ui-meter-label">{following ? 'Following' : 'Staying put'}</span>
    <span class="ui-meter-note from-end">From the bottom</span>
    <span class="ui-meter-value">{away} px</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">New messages <span class="ui-count">{arrived}</span></span>
  <span class="ui-stat">
    Pulled away
    <span class="ui-count" class:is-error={pulls > 0} class:is-ok={pulls === 0 && result.tone === 'hit'}>{pulls}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={result.tone === 'hit'} class:is-miss={result.tone === 'miss'}>
  {result.text || 'Scroll up to find the door code, and keep reading.'}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .frame {
    --fm-min: 262px;
    display: flex;
    flex: 1 1 var(--fm-min);
    flex-direction: column;
    min-width: 0;
    min-height: var(--fm-min);
    padding: 1px;
    overflow: hidden;
  }

  /* On a framed mat the chat takes the height the card has left, so it can start lower. */
  @media (min-width: 720px) and (min-height: 600px) {
    .frame {
      --fm-min: 236px;
    }
  }

  .bar {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 40px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .title {
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .note,
  .latest {
    color: var(--ui-muted);
    font-size: var(--fs-label);
  }

  .log {
    --fm-thumb: color-mix(in srgb, var(--ui-ink) 28%, transparent);
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    background: var(--ui-surface);
  }

  .log:focus-visible {
    outline-offset: -2px;
  }

  @supports not selector(::-webkit-scrollbar) {
    .log {
      scrollbar-width: thin;
      scrollbar-color: var(--fm-thumb) transparent;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .log::-webkit-scrollbar {
      width: 10px;
    }

    .log::-webkit-scrollbar-thumb {
      border: 3px solid transparent;
      border-radius: var(--r-pill);
      background: var(--fm-thumb) padding-box;
    }

    .log::-webkit-scrollbar-thumb:hover {
      background: color-mix(in srgb, var(--ui-ink) 46%, transparent) padding-box;
    }
  }

  .list {
    padding: 6px 0;
  }

  .message {
    display: flex;
    gap: 10px;
    padding: 6px 14px;
    font-size: var(--fs-small);
    line-height: 1.4;
  }

  .face {
    display: grid;
    flex: none;
    place-items: center;
    width: 28px;
    height: 28px;
    margin-top: 3px;
    border-radius: 50%;
    background: var(--ui-sunken);
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-weight: 600;
  }

  .body {
    min-width: 0;
    text-wrap: pretty;
  }

  .from {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-weight: 600;
  }

  .code {
    font-family: var(--font-mono);
    font-weight: 600;
  }

  .preview {
    display: flex;
    align-items: center;
    gap: 10px;
    width: fit-content;
    margin-top: 6px;
    padding: 8px 14px 8px 10px;
    border-radius: var(--r-control);
    background: var(--ui-sunken);
    color: var(--ui-muted);
    font-size: var(--fs-label);
  }

  .preview b {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .preview svg {
    flex: none;
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
    stroke-linejoin: round;
  }

  /* A lane of its own, so the button never lies over a message. */
  .foot {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    height: 48px;
    border-top: 1px solid var(--ui-line);
  }

  .jump {
    border-radius: var(--r-pill);
    animation: fm-jump var(--t-settle) var(--ease-settle);
  }

  .unread {
    margin-left: 8px;
    padding-left: 8px;
    border-left: 1px solid rgb(255 255 255 / 0.5);
    font-variant-numeric: tabular-nums;
  }

  .from-end {
    margin-left: auto;
  }

  .message.is-new {
    animation: fm-new var(--t-settle) ease;
  }

  @keyframes fm-new {
    from {
      opacity: 0;
    }
  }

  @keyframes fm-jump {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .jump,
    .message.is-new {
      animation: none;
    }
  }
</style>
