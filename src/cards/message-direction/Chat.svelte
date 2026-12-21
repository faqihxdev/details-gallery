<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import BidiLine from './BidiLine.svelte';
  import { MAX_REPLY, SEED, listOf, writtenRtl, type Message, type Mode } from './thread';

  interface Props {
    mode: Mode;
    showState?: boolean;
    /** Called when the visitor uses the card while the tray is typing. */
    ontakeover?: () => void;
  }

  type Tone = 'hit' | 'miss';
  interface Entry extends Message {
    /** Tokens of the message a left-to-right line puts out of place. */
    moved: string[];
    /** The same for its name line. */
    metaMoved: string[];
  }
  interface Outcome {
    lead: string;
    tokens: string[];
    tail: string;
    tone?: Tone;
  }

  let { mode, showState = false, ontakeover }: Props = $props();

  // A card keeps its mode for its whole life.
  // svelte-ignore state_referenced_locally
  const own = mode === 'own';
  const uid = `md-${mode}`;

  let nextId = 0;
  const fresh = (): Entry[] => SEED.map((m) => ({ ...m, id: nextId++, moved: [], metaMoved: [] }));

  let stageEl: HTMLDivElement | undefined = $state();
  let threadEl: HTMLOListElement | undefined = $state();
  let boxEl: HTMLTextAreaElement | undefined = $state();
  let messages = $state<Entry[]>(fresh());
  let value = $state('');
  let outcome = $state<Outcome | null>(null);
  let said = $state('');
  let driven = $state(false);
  let sayTimer = 0;

  const marks = $derived(own ? (showState ? 'kept' : 'none') : 'out');
  const placed = $derived(messages.reduce((sum, m) => sum + m.moved.length + m.metaMoved.length, 0));

  /** Quiet while the tray types: the tray reads out both cards at once. */
  function sayNow(text: string) {
    if (driven) return;
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function sound(voice: Parameters<typeof playTactile>[1], gain?: number) {
    if (stageEl) playTactile(stageEl, voice, gain);
  }

  /** At most three named; a long reply names the first two and counts the rest. */
  function named(tokens: string[]): string[] {
    return tokens.length > 3 ? [...tokens.slice(0, 2).map((t) => `“${t}”`), `${tokens.length - 2} more`] : tokens.map((t) => `“${t}”`);
  }

  function quoted(tokens: string[]): string {
    return listOf(named(tokens));
  }

  /** What happened to a sent message, once its line has been laid out and read. */
  function result(entry: Entry): { shown: Outcome; spoken: string } {
    const rtl = writtenRtl(entry.text);
    const moved = entry.moved;
    if (!rtl) {
      const shown = { lead: 'Sent. Written left to right, so it reads as typed.', tokens: [], tail: '' };
      return { shown, spoken: shown.lead };
    }
    if (own) {
      const shown: Outcome = moved.length
        ? { lead: 'Sent. Set right to left, with ', tokens: moved, tail: ' in place.', tone: 'hit' }
        : { lead: 'Sent. Set right to left, as it was written.', tokens: [], tail: '', tone: 'hit' };
      return { shown, spoken: `${shown.lead}${quoted(moved)}${shown.tail}` };
    }
    const shown: Outcome = moved.length
      ? { lead: 'Sent. Set left to right, so ', tokens: moved, tail: ' landed on the wrong side.', tone: 'miss' }
      : { lead: 'Sent. Set left to right, though it was written right to left.', tokens: [], tail: '' };
    return { shown, spoken: `${shown.lead}${quoted(moved)}${shown.tail}` };
  }

  async function post(lang?: string) {
    const text = value.trim().slice(0, MAX_REPLY);
    if (!text) return;
    const id = nextId++;
    messages = [...messages, { id, name: '', ago: 'now', text, lang, moved: [], metaMoved: [] }];
    value = '';
    await tick();
    if (threadEl) threadEl.scrollTop = threadEl.scrollHeight;
    // The new line is read in an effect, after it is drawn.
    await tick();
    const entry = messages.find((m) => m.id === id);
    if (!entry) return;
    const { shown, spoken } = result(entry);
    outcome = shown;
    sayNow(spoken);
    sound(shown.tone === 'miss' ? 'miss' : 'select', 0.5);
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (driven) ontakeover?.();
    void post();
    boxEl?.focus();
  }

  function onKeydown(e: KeyboardEvent) {
    // Enter while an input method is composing belongs to the input method.
    if (driven && !['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) ontakeover?.();
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      void post();
    }
  }

  function onInput() {
    if (driven) ontakeover?.();
    outcome = null;
  }

  /** Empties the reply box before the tray types into it. */
  export function start() {
    driven = true;
    outcome = null;
    value = '';
  }

  /** One character from the tray. */
  export function press(char: string) {
    driven = true;
    outcome = null;
    value += char;
  }

  /** Sends what the tray typed. */
  export async function send(lang?: string) {
    await post(lang);
  }

  export function release() {
    driven = false;
  }

  /** The last message's result, for the tray to read out. */
  export function report(): string {
    const last = messages[messages.length - 1];
    if (!last || last.name) return '';
    const side = own ? 'With' : 'Without';
    if (!writtenRtl(last.text)) return `${side} set it left to right.`;
    if (own) return `With set it right to left${last.moved.length ? `, with ${quoted(last.moved)} in place` : ''}.`;
    return `Without set it left to right${last.moved.length ? `, with ${quoted(last.moved)} on the wrong side` : ''}.`;
  }

  export function clear() {
    clearTimeout(sayTimer);
    driven = false;
    messages = fresh();
    value = '';
    outcome = null;
    said = '';
    void tick().then(() => {
      if (threadEl) threadEl.scrollTop = 0;
    });
  }

  onDestroy(() => clearTimeout(sayTimer));
</script>

<div class="md-stage ui-well" bind:this={stageEl}>
  <div class="md-bar">
    <h2 class="md-title">Friday dinner</h2>
    <span class="md-bar-note">4 people</span>
  </div>

  <ol class="md-thread" aria-label="Messages" bind:this={threadEl}>
    {#each messages as m (m.id)}
      <li class="md-msg" class:is-own={!m.name}>
        {#if m.name}
          <BidiLine class="md-meta" head={m.name} text={m.ago} fix={own} {marks} bind:moved={m.metaMoved} />
        {/if}
        <div class="md-bubble">
          <BidiLine class="md-text" text={m.text} lang={m.lang} fix={own} {marks} bind:moved={m.moved} />
        </div>
      </li>
    {/each}
  </ol>

  <form class="md-reply" class:is-driven={driven} onsubmit={onSubmit}>
    <label class="vh" for={`${uid}-reply`}>Reply to Friday dinner</label>
    <textarea
      class="md-box"
      id={`${uid}-reply`}
      name="reply"
      rows="1"
      maxlength={MAX_REPLY}
      placeholder="Write a reply"
      dir={own ? 'auto' : undefined}
      dirname={own ? 'reply.dir' : undefined}
      bind:this={boxEl}
      bind:value
      oninput={onInput}
      onkeydown={onKeydown}
      onpointerdown={() => driven && ontakeover?.()}
    ></textarea>
    <button type="submit" class="ui-btn ui-btn-primary md-send">Send</button>
  </form>
</div>

<p class="ui-stats">
  <span class="ui-stat">Messages <span class="ui-count">{messages.length}</span></span>
  {#if own}
    <span class="ui-stat">Kept in place <span class="ui-count" class:is-ok={placed > 0}>{placed}</span></span>
  {:else}
    <span class="ui-stat">Out of place <span class="ui-count" class:is-error={placed > 0}>{placed}</span></span>
  {/if}
</p>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    {@const shown = named(outcome.tokens)}
    <span>{outcome.lead}{#each shown as t, i}{i > 0 ? (i === shown.length - 1 ? ' and ' : ', ') : ''}{#if t.startsWith('“')}“<bdi>{t.slice(1, -1)}</bdi>”{:else}{t}{/if}{/each}{outcome.tail}</span>
  {:else if value.trim() !== ''}
    Press Enter or Send to post it.
  {:else}
    <span class="ui-hint-pointer">Type a reply in Arabic or Hebrew, or press Send a sample reply below.</span>
    <span class="ui-hint-touch">Tap Send a sample reply below, or type a reply.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .md-stage {
    flex: none;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    background: var(--ui-surface);
  }

  .md-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 38px;
    padding: 0 12px;
    border-bottom: 1px solid var(--ui-line);
    background: var(--ui-sunken);
  }

  .md-title {
    margin: 0;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .md-bar-note {
    flex: none;
    color: var(--ui-muted);
    font-size: var(--fs-label);
  }

  .md-thread {
    display: flex;
    flex-direction: column;
    gap: 8px;
    /* The thread keeps its height as replies come, and scrolls inside, so the card keeps its size. */
    height: 226px;
    margin: 0;
    padding: 10px 12px;
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
  }

  .md-msg {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
  }

  .md-msg.is-own {
    align-items: flex-end;
  }

  .md-msg :global(.md-meta) {
    padding: 0 4px;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    line-height: 16px;
    font-variant-numeric: tabular-nums;
  }

  .md-msg :global(.md-name) {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .md-bubble {
    max-width: 86%;
    padding: 6px 11px;
    border-radius: 15px 15px 15px 5px;
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    font-size: var(--fs-small);
    line-height: 1.4;
  }

  .is-own .md-bubble {
    border-radius: 15px 15px 5px 15px;
    background: var(--ui-accent-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 30%, transparent);
  }

  /* The text keeps the side it starts from: the left in Without, its own start in With. */
  .md-bubble :global(.md-text) {
    text-align: start;
  }

  .md-reply {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    padding: 8px;
    border-top: 1px solid var(--ui-line);
    background: var(--ui-surface);
  }

  .md-box {
    flex: 1 1 auto;
    min-width: 0;
    height: 44px;
    padding: 10px 12px;
    border: 0;
    border-radius: var(--r-control);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-ink);
    font: inherit;
    font-size: 1rem;
    line-height: 1.4;
    resize: none;
    caret-color: var(--ui-accent);
  }

  .md-box:focus-visible,
  .md-reply.is-driven .md-box {
    outline: none;
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 3px var(--ui-accent-soft);
  }

  .md-box::placeholder {
    color: var(--ui-muted);
  }

  .md-send {
    flex: none;
    height: 44px;
  }
</style>
