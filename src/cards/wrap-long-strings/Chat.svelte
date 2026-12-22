<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import Bubble from './Bubble.svelte';
  import { MAX_MESSAGE, SEED, YOU, nounOf, type Message, type Mode, type Reading } from './strings';

  interface Props {
    mode: Mode;
    showBreaks?: boolean;
  }

  interface Entry extends Message {
    liked: boolean;
    reading?: Reading;
  }

  interface Outcome {
    text: string;
    tone?: 'hit' | 'miss';
  }

  let { mode, showBreaks = false }: Props = $props();

  // A card keeps its mode for its whole life.
  // svelte-ignore state_referenced_locally
  const wrapped = mode === 'wrapped';
  const uid = `wl-${mode}`;
  const PEOPLE = [...new Set(SEED.map((m) => m.name)), YOU];

  let nextId = 0;
  const fresh = (): Entry[] => SEED.map((m) => ({ ...m, id: nextId++, liked: false }));

  let stageEl: HTMLDivElement | undefined = $state();
  let threadEl: HTMLOListElement | undefined = $state();
  let boxEl: HTMLInputElement | undefined = $state();
  let messages = $state<Entry[]>(fresh());
  let value = $state('');
  /** The message the hint is about: the last one sent. */
  let sentId = $state<number | null>(null);
  let said = $state('');
  let sayTimer = 0;

  const tooWide = $derived(messages.filter((m) => m.reading && m.reading.over > 0).length);

  const sent = $derived(messages.find((m) => m.id === sentId));
  const outcome = $derived(sent ? outcomeOf(sent) : null);

  /** What became of a message, once it has been laid out and measured. */
  function outcomeOf({ text, reading }: Entry): Outcome {
    if (reading && reading.over > 0) {
      const { over, room, neighbour } = reading;
      const past = [`${over} px past its bubble`, over > 6 && neighbour, over > room && 'out of the chat'].filter(Boolean);
      const last = past.length > 1 ? ` and ${past.pop()}` : '';
      return { text: `The ${nounOf(text)} ran ${past.join(', ')}${last}.`, tone: 'miss' };
    }
    if (reading?.tight) return { text: `The ${nounOf(text)} ran into its bubble’s padding.` };
    if (reading?.broken.length) {
      return { text: `The ${nounOf(text)} broke onto the next line and stayed inside its bubble.`, tone: 'hit' };
    }
    return { text: 'Every word fitted on a line, so nothing had to break.' };
  }

  function sayNow(text: string) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  /** Adds a message to the chat and gives back what became of it. */
  export async function post(text: string): Promise<string> {
    const id = nextId++;
    messages = [...messages, { id, name: YOU, text, liked: false }];
    // Once to draw it, and once more for its measurements.
    await tick();
    await tick();
    threadEl?.scrollTo(0, threadEl.scrollHeight);
    sentId = id;
    if (!outcome) return '';
    if (stageEl) playTactile(stageEl, outcome.tone === 'miss' ? 'miss' : 'select', 0.5);
    return outcome.text;
  }

  async function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    const text = value.trim();
    if (!text) return;
    value = '';
    boxEl?.focus();
    sayNow(`Sent. ${await post(text)}`);
  }

  export function clear() {
    clearTimeout(sayTimer);
    messages = fresh();
    value = '';
    sentId = null;
    said = '';
    threadEl?.scrollTo(0, 0);
  }

  onDestroy(() => clearTimeout(sayTimer));
</script>

<div class="wl-stage ui-well" bind:this={stageEl}>
  <div class="wl-bar">
    <span class="wl-people" aria-hidden="true">
      {#each PEOPLE as name (name)}<i class="wl-face" class:is-own={name === YOU}>{name[0]}</i>{/each}
    </span>
    <h2 class="wl-title">Lisbon trip</h2>
  </div>

  <ol class="wl-thread" aria-label="Messages" bind:this={threadEl}>
    {#each messages as m, i (m.id)}
      <li class="wl-row">
        <i class="wl-face" class:is-own={m.name === YOU} aria-hidden="true">{m.name[0]}</i>
        <Bubble name={m.name} text={m.text} {mode} {showBreaks} bind:reading={m.reading} />
        <button
          type="button"
          class="ui-btn ui-btn-icon wl-like like"
          aria-label={`Like message ${i + 1}, from ${m.name === YOU ? 'you' : m.name}`}
          aria-pressed={m.liked}
          onclick={() => (m.liked = !m.liked)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 13.2C4.6 10.9 2.5 8.9 2.5 6.5A2.9 2.9 0 0 1 8 5.2a2.9 2.9 0 0 1 5.5 1.3c0 2.4-2.1 4.4-5.5 6.7Z" />
          </svg>
        </button>
      </li>
    {/each}
  </ol>

  <form class="wl-composer" onsubmit={onSubmit}>
    <label class="vh" for={`${uid}-box`}>Message Lisbon trip</label>
    <input
      class="ui-field wl-box"
      id={`${uid}-box`}
      type="text"
      dir="auto"
      autocomplete="off"
      maxlength={MAX_MESSAGE}
      placeholder="Type or paste a message"
      bind:this={boxEl}
      bind:value
      oninput={() => (sentId = null)}
    />
    <button type="submit" class="ui-btn ui-btn-primary wl-send" aria-label="Send">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3.2M3.8 7.2 8 3l4.2 4.2" /></svg>
    </button>
  </form>
</div>

<p class="ui-stats">
  <span class="ui-stat">Messages <span class="ui-count">{messages.length}</span></span>
  <span class="ui-stat">
    Past the bubble
    <span class="ui-count" class:is-ok={tooWide === 0} class:is-error={tooWide > 0}>{tooWide}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    <span>{outcome.text}</span>
  {:else if value.trim()}
    Press Enter or Send to post it.
  {:else if wrapped}
    Send a link or a file name below, or paste one of your own.
  {:else}
    Scroll the chat sideways to read the rest of the link.
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .wl-stage {
    flex: none;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    background: var(--ui-surface);
  }

  .wl-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 44px;
    border-bottom: 1px solid var(--ui-line);
  }

  .wl-people {
    display: flex;
  }

  .wl-people .wl-face {
    width: 24px;
    height: 24px;
    box-shadow: 0 0 0 2px var(--ui-surface);
    font-size: 0.6875rem;
  }

  .wl-people .wl-face + .wl-face {
    margin-left: -6px;
  }

  .wl-title {
    margin: 0;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .wl-face {
    flex: none;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--ui-line);
    color: var(--ui-ink);
    font-size: var(--fs-micro);
    font-style: normal;
    font-weight: 600;
  }

  .wl-face.is-own {
    background: var(--ui-accent);
    color: #ffffff;
  }

  /* The thread keeps its height as messages come, and scrolls inside, so the card keeps its
     size. A box that scrolls down scrolls sideways too as soon as something is too wide. */
  .wl-thread {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 10px;
    height: 220px;
    margin: 0;
    padding: 12px 10px;
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    list-style: none;
  }

  .wl-row {
    display: flex;
    align-items: flex-start;
    gap: 6px;
  }

  .wl-like {
    flex: none;
    align-self: center;
    color: var(--ui-muted);
  }

  .wl-like[aria-pressed="true"] {
    background: var(--ui-surface);
    color: var(--ui-accent);
  }

  .wl-like[aria-pressed="true"] svg {
    fill: currentColor;
  }

  .wl-composer {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-top: 1px solid var(--ui-line);
  }

  .wl-box {
    flex: 1 1 auto;
    min-width: 0;
    height: 44px;
    border-radius: var(--r-pill);
  }

  .wl-send {
    flex: none;
    width: 44px;
    padding: 0;
    border-radius: 50%;
  }
</style>
