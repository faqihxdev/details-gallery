<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { scrollFade } from '../../lib/scroll-fade';
  import { playTactile } from '../../lib/tactile-audio';
  import { MEMORY, THREADS, characters, drafts, threadOf, type Mode, type Outcome } from './threads';

  interface Props {
    mode: Mode;
    showState?: boolean;
    /** True when the card was taken down and put back by Reload both. */
    reloaded?: boolean;
  }

  let { mode, showState = false, reloaded = false }: Props = $props();

  // The mode and the memory belong to the card for its whole life; a new card is a new mount.
  // svelte-ignore state_referenced_locally
  const keeps = mode === 'keep';
  const mem = MEMORY[keeps ? 'keep' : 'forget'];
  const uid = keeps ? 'kd-with' : 'kd-without';

  let stageEl: HTMLDivElement | undefined = $state();
  let fieldEl: HTMLTextAreaElement | undefined = $state();
  let logEl: HTMLOListElement | undefined = $state();

  let thread = $state(mem.thread);
  let text = $state('');
  let sent = $state<Record<string, string[]>>(structuredClone(mem.sent));
  let interruptions = $state(mem.interruptions);
  let lost = $state(mem.lost);
  let outcome = $state<Outcome | null>(mem.outcome);
  let stored = $state<Record<string, number>>({});
  let note = $state<'' | 'saved' | 'restored' | 'cleared'>('');
  let statusText = $state('');
  let arrived = $state(false);

  let noteTimer = 0;

  const current = $derived(threadOf(thread));
  const storedCount = $derived(Object.values(stored).filter((n) => n > 0).length);
  const storedHere = $derived((stored[thread] ?? 0) > 0);

  const NOTE = { saved: 'Draft saved', restored: 'Draft restored', cleared: 'Draft cleared' } as const;

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } => {
    const o = outcome;
    if (!o) return { text: '' };
    if (o.kind === 'sent') return keeps ? { text: 'Sent, and the saved draft was cleared.', tone: 'hit' } : { text: 'Sent.' };
    if (o.kind === 'lost') {
      return o.via === 'reload'
        ? { text: `The reload threw away ${characters(o.chars)}.`, tone: 'miss' }
        : { text: `Switching thread threw away ${characters(o.chars)} for ${o.thread}.`, tone: 'miss' };
    }
    if (o.kind === 'kept') return { text: `Kept ${characters(o.chars)} for ${o.thread}. Switch back to find them.`, tone: 'hit' };
    return o.via === 'reload'
      ? { text: `The reload kept ${characters(o.chars)}, with the caret at the end.`, tone: 'hit' }
      : { text: `Back to ${characters(o.chars)} for ${o.thread}, with the caret at the end.`, tone: 'hit' };
  });

  function remember() {
    mem.thread = thread;
    mem.sent = $state.snapshot(sent);
    mem.interruptions = interruptions;
    mem.lost = lost;
    mem.unsent = text.length;
    mem.outcome = outcome;
  }

  function readStored() {
    if (!keeps) return;
    stored = Object.fromEntries(THREADS.map((t) => [t.id, drafts.read(t.id).length]));
  }

  function showNote(next: typeof note, hold = 0) {
    clearTimeout(noteTimer);
    if (hold) {
      note = '';
      noteTimer = window.setTimeout(() => (note = next), hold);
    } else {
      note = next;
    }
  }

  function caretToEnd() {
    const el = fieldEl;
    if (!el) return;
    el.setSelectionRange(el.value.length, el.value.length);
    el.scrollTop = el.scrollHeight;
  }

  async function settleView() {
    await tick();
    caretToEnd();
    if (logEl) logEl.scrollTop = logEl.scrollHeight;
  }

  function announce(next: Outcome) {
    outcome = next;
    statusText = hint.text;
    if (!stageEl) return;
    if (next.kind === 'lost') playTactile(stageEl, 'miss', 0.8);
    else if (next.kind === 'restored') playTactile(stageEl, 'select');
  }

  function onInput() {
    if (outcome?.kind === 'sent' && text) {
      outcome = null;
      statusText = '';
    }
    if (keeps) {
      drafts.write(thread, text);
      stored = { ...stored, [thread]: text.length };
      showNote(text ? 'saved' : '', text ? 500 : 0);
    }
    remember();
  }

  async function select(id: string) {
    if (id === thread) return;
    const from = current;
    const left = text.length;
    if (left > 0) interruptions += 1;
    thread = id;

    if (!keeps) {
      text = '';
      if (left > 0) {
        lost += left;
        announce({ kind: 'lost', via: 'switch', chars: left, thread: from.name });
      } else if (stageEl) {
        playTactile(stageEl, 'select', 0.4);
      }
    } else {
      text = drafts.read(id);
      if (text) {
        showNote('restored');
        announce({ kind: 'restored', via: 'switch', chars: text.length, thread: threadOf(id).name });
      } else {
        showNote('');
        if (left > 0) announce({ kind: 'kept', chars: left, thread: from.name });
        else if (stageEl) playTactile(stageEl, 'select', 0.4);
      }
    }
    remember();
    await settleView();
  }

  function onTabKeydown(e: KeyboardEvent, index: number) {
    const last = THREADS.length - 1;
    let next: number;
    if (e.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    else if (e.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    else return;
    e.preventDefault();
    void select(THREADS[next].id);
    stageEl?.querySelector<HTMLButtonElement>(`#${uid}-tab-${THREADS[next].id}`)?.focus();
  }

  async function send() {
    const message = text.trim();
    if (!message) {
      fieldEl?.focus();
      return;
    }
    sent = { ...sent, [thread]: [...(sent[thread] ?? []), message] };
    text = '';
    if (keeps) {
      drafts.drop(thread);
      stored = { ...stored, [thread]: 0 };
      showNote('cleared');
      noteTimer = window.setTimeout(() => (note = ''), 1600);
    }
    announce({ kind: 'sent' });
    remember();
    await settleView();
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    void send();
  }

  function onFieldKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) {
      e.preventDefault();
      void send();
    }
  }

  onMount(() => {
    readStored();
    const unsent = mem.unsent;
    if (keeps) {
      text = drafts.read(thread);
      if (text) {
        if (reloaded || unsent === 0) interruptions += 1;
        showNote('restored');
        announce({ kind: 'restored', via: 'reload', chars: text.length, thread: current.name });
      }
    } else if (reloaded && unsent > 0) {
      interruptions += 1;
      lost += unsent;
      announce({ kind: 'lost', via: 'reload', chars: unsent, thread: current.name });
    }
    arrived = reloaded;
    remember();
    void settleView();
  });

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="kd-stage ui-well" class:is-arrived={arrived} bind:this={stageEl}>
  <div class="kd-tabs" role="tablist" aria-label="Threads">
    {#each THREADS as t, index (t.id)}
      {@const on = t.id === thread}
      {@const draft = keeps && (stored[t.id] ?? 0) > 0 && !on}
      <button
        type="button"
        role="tab"
        class="kd-tab"
        id={`${uid}-tab-${t.id}`}
        aria-selected={on}
        aria-controls={`${uid}-panel`}
        tabindex={on ? 0 : -1}
        onclick={() => select(t.id)}
        onkeydown={(e) => onTabKeydown(e, index)}
      >
        <span class="kd-tab-name">{t.name}</span>
        {#if draft}
          <svg class="kd-tab-draft" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10.6 2.9 13.1 5.4 6 12.5H3.5V10z" />
          </svg>
          <span class="vh">, draft</span>
        {/if}
      </button>
    {/each}
  </div>

  <div class="kd-panel" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${thread}`}>
    <ol class="kd-log ui-scroll" aria-label={`Messages with ${current.name}`} bind:this={logEl} use:scrollFade>
      <li class="kd-msg">
        <span class="kd-from">{current.from}</span>
        <span class="kd-bubble">{current.message}</span>
      </li>
      {#each sent[thread] ?? [] as message, index (index)}
        <li class="kd-msg is-mine">
          <span class="vh">You:</span>
          <span class="kd-bubble">{message}</span>
        </li>
      {/each}
    </ol>

    <form class="kd-compose" onsubmit={onSubmit}>
      <label class="vh" for={`${uid}-field`}>Reply to {current.name}</label>
      <div class="kd-field-box ui-field-box">
        <textarea
          class="kd-field ui-scroll"
          id={`${uid}-field`}
          rows="2"
          placeholder={`Reply to ${current.name}`}
          autocomplete="off"
          enterkeyhint="enter"
          bind:this={fieldEl}
          bind:value={text}
          use:scrollFade={text}
          oninput={onInput}
          onkeydown={onFieldKeydown}
        ></textarea>
      </div>
      <div class="kd-foot">
        <span class="kd-note" aria-hidden="true">
          {#if keeps && note}
            <svg viewBox="0 0 14 14"><path d="M3 7.3 5.7 10 11 4.4" /></svg>{NOTE[note]}
          {/if}
        </span>
        <button type="submit" class="ui-btn ui-btn-sm ui-btn-primary kd-send" aria-keyshortcuts="Control+Enter Meta+Enter">
          Send
        </button>
      </div>
    </form>
  </div>

  <p class="vh" role="status">{statusText}</p>
</div>

{#if keeps}
  <div class="ui-meter kd-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={storedHere}></span>
    <span class="ui-meter-label">
      {#if storedHere}
        <span class="kd-wide">Saved on this device</span><span class="kd-narrow">Saved here</span>
      {:else}
        <span class="kd-wide">Nothing saved here</span><span class="kd-narrow">Nothing saved</span>
      {/if}
    </span>
    <span class="ui-meter-value kd-meter-value">
      {storedCount} {storedCount === 1 ? 'draft' : 'drafts'} stored
    </span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Interruptions <span class="ui-count">{interruptions}</span></span>
  <span class="ui-stat">
    Characters lost
    <span class="ui-count" class:is-ok={keeps && interruptions > 0} class:is-error={lost > 0}>{lost}</span>
  </span>
</p>

<p
  class="ui-hint"
  class:is-hit={hint.tone === 'hit'}
  class:is-miss={hint.tone === 'miss'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Type a reply, then switch thread or press Reload both.</span>
    <span class="ui-hint-touch">Type a reply, then switch thread or tap Reload both.</span>
  {/if}
</p>

<style>
  .kd-stage {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 262px;
    padding: 1px;
    overflow: hidden;
  }

  .kd-stage.is-arrived {
    animation: kd-arrive var(--t-settle) var(--ease-settle) both;
  }

  .kd-tabs {
    flex: none;
    display: flex;
    gap: var(--s-1);
    padding: calc(var(--well-pad) - 1px);
    border-bottom: 1px solid var(--ui-line);
  }

  .kd-tab {
    position: relative;
    flex: 1 1 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 0;
    min-height: 40px;
    padding: 0 var(--s-2);
    border: 0;
    border-radius: var(--r-chip);
    background: transparent;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 600;
    letter-spacing: -0.01em;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color var(--t-quick) ease,
      color var(--t-quick) ease;
  }

  .kd-tab::before {
    content: '';
    position: absolute;
    inset: -2px 0;
  }

  @media (hover: hover) and (pointer: fine) {
    .kd-tab:hover {
      background: var(--ui-surface);
      color: var(--ui-ink);
    }
  }

  .kd-tab[aria-selected='true'] {
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-ink);
  }

  .kd-tab-name {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .kd-tab-draft {
    flex: none;
    width: 14px;
    height: 14px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 1.6;
    stroke-linejoin: round;
  }

  .kd-panel {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .kd-log {
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
    min-height: 72px;
    margin: 0;
    padding: var(--s-3) var(--s-3) var(--s-2);
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
  }

  .kd-msg {
    display: grid;
    justify-items: start;
    gap: 2px;
    max-width: 86%;
  }

  .kd-msg.is-mine {
    align-self: flex-end;
    justify-items: end;
  }

  .kd-from {
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-weight: 500;
  }

  .kd-bubble {
    padding: 6px 10px;
    border-radius: 12px 12px 12px 4px;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    font-size: var(--fs-small);
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .is-mine .kd-bubble {
    border-radius: 12px 12px 4px 12px;
    background: var(--ui-accent);
    box-shadow: none;
    color: #ffffff;
  }

  .kd-compose {
    flex: none;
    display: grid;
    gap: 6px;
    padding: var(--s-2);
    border-top: 1px solid var(--ui-line);
    background: var(--ui-surface);
    border-radius: 0 0 calc(var(--r-well) - 1px) calc(var(--r-well) - 1px);
  }

  .kd-field-box {
    border-radius: var(--r-control);
    background: var(--ui-sunken);
    transition: box-shadow var(--t-quick) ease;
  }

  .kd-field {
    display: block;
    width: 100%;
    min-height: 3.2em;
    padding: 8px 10px;
    border: 0;
    border-radius: inherit;
    background: transparent;
    color: var(--ui-ink);
    font: inherit;
    font-size: 1rem;
    line-height: 1.4;
    resize: none;
    caret-color: var(--ui-accent);
  }

  .kd-field::placeholder {
    color: var(--ui-muted);
  }

  .kd-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-2);
  }

  .kd-note {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    white-space: nowrap;
  }

  .kd-note svg {
    flex: none;
    width: 14px;
    height: 14px;
    fill: none;
    stroke: var(--ui-ok);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .kd-narrow {
    display: none;
  }

  @container (max-width: 310px) {
    .kd-wide {
      display: none;
    }

    .kd-narrow {
      display: inline;
    }
  }

  .kd-meter-value {
    margin-left: auto;
  }

  @keyframes kd-arrive {
    from {
      opacity: 0.25;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .kd-stage.is-arrived {
      animation: none;
    }

    .kd-tab,
    .kd-field-box {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .kd-tab {
      border: 1px solid transparent;
    }

    .kd-tab[aria-selected='true'] {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
    }

    .kd-bubble {
      border: 1px solid CanvasText;
    }
  }
</style>
