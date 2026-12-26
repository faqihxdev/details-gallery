<script lang="ts">
  import { tick } from 'svelte';
  import { scrollFade } from '../../lib/scroll-fade';
  import { playTactile } from '../../lib/tactile-audio';
  import { COMMENTS, TASK, characters, wayOut, type Comment, type Mode, type Outcome, type Via } from './thread';

  interface Props {
    mode: Mode;
    showState?: boolean;
  }

  let { mode, showState = false }: Props = $props();

  // A card keeps its mode for its whole life; Reset both mounts a new one.
  // svelte-ignore state_referenced_locally
  const guards = mode === 'guard';
  const uid = guards ? 'ddg-with' : 'ddg-without';

  let stageEl: HTMLDivElement | undefined = $state();
  let openerEl: HTMLButtonElement | undefined = $state();
  let dialogEl: HTMLDivElement | undefined = $state();
  let askEl: HTMLDivElement | undefined = $state();
  let fieldEl: HTMLTextAreaElement | undefined = $state();
  let keepEl: HTMLButtonElement | undefined = $state();

  let comments = $state<Comment[]>(COMMENTS.map((c) => ({ ...c })));
  let open = $state(false);
  let asking = $state(false);
  let text = $state('');
  let closes = $state(0);
  let lost = $state(0);
  let asked = $state(0);
  let outcome = $state<Outcome | null>(null);
  let statusText = $state('');
  let touch = $state(false);

  /** Where the caret was when the question opened, so Keep editing can put it back. */
  let caret: [number, number] = [0, 0];
  /** A click closes the dialog only if the press also started on the shade. */
  let pressedOutside = false;

  const chars = $derived(text.trim().length);
  const edited = $derived(chars > 0);

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } | null => {
    const o = outcome;
    if (!o) return null;
    switch (o.kind) {
      case 'closed':
        return guards
          ? { text: `Nothing was typed, so ${lower(wayOut(o.via, touch))} closed the dialog at once.`, tone: 'hit' }
          : { text: `${wayOut(o.via, touch)} closed the dialog.` };
      case 'lost':
        return { text: `${wayOut(o.via, touch)} closed the dialog and threw away ${characters(o.chars)}.`, tone: 'miss' };
      case 'asked':
        return { text: `${wayOut(o.via, touch)} asked first, because the comment holds ${characters(o.chars)}.`, tone: 'hit' };
      case 'kept':
        return { text: `Kept editing, with your ${characters(o.chars)} in place.`, tone: 'hit' };
      case 'discarded':
        return { text: `Discarded ${characters(o.chars)}, as you chose.` };
      case 'posted':
        return { text: 'Posted your comment.' };
    }
  });

  function lower(s: string): string {
    return s === 'Escape' || s === 'Cancel' ? s : s[0].toLowerCase() + s.slice(1);
  }

  function sound(voice: Parameters<typeof playTactile>[1], gain?: number) {
    if (stageEl) playTactile(stageEl, voice, gain);
  }

  async function openDialog() {
    if (open) return;
    open = true;
    asking = false;
    text = '';
    outcome = null;
    statusText = '';
    await tick();
    fieldEl?.focus();
    sound('panel-open', 0.45);
  }

  async function shut() {
    open = false;
    asking = false;
    text = '';
    closes += 1;
    await tick();
    openerEl?.focus();
    sound('panel-close', 0.45);
  }

  /** Escape, a click outside or Cancel: the ways out that throw the text away. */
  async function dismiss(via: Via) {
    if (!open || asking) return;
    const n = chars;
    if (n === 0) {
      outcome = { kind: 'closed', via };
      statusText = '';
      await shut();
      return;
    }
    if (guards) {
      caret = fieldEl ? [fieldEl.selectionStart, fieldEl.selectionEnd] : [text.length, text.length];
      asking = true;
      asked += 1;
      outcome = { kind: 'asked', via, chars: n };
      statusText = '';
      await tick();
      keepEl?.focus();
      sound('select', 0.5);
      return;
    }
    lost += n;
    outcome = { kind: 'lost', via, chars: n };
    statusText = hint?.text ?? '';
    await shut();
    sound('miss', 0.6);
  }

  async function keepEditing() {
    if (!asking) return;
    asking = false;
    outcome = { kind: 'kept', chars };
    await tick();
    fieldEl?.focus();
    fieldEl?.setSelectionRange(caret[0], caret[1]);
    sound('select', 0.4);
  }

  async function discard() {
    if (!asking) return;
    outcome = { kind: 'discarded', chars };
    statusText = 'Comment discarded.';
    await shut();
  }

  async function post() {
    const message = text.trim();
    if (!message) {
      fieldEl?.focus();
      return;
    }
    comments = [...comments, { id: comments.length + 1, from: 'You', text: message }];
    outcome = { kind: 'posted' };
    statusText = 'Comment posted.';
    await shut();
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    void post();
  }

  function onFieldKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) {
      e.preventDefault();
      void post();
    }
  }

  /** Keeps Tab inside whichever layer is on top: the question, or the dialog. */
  function trapTab(e: KeyboardEvent, layer: HTMLElement | undefined) {
    if (e.key !== 'Tab' || !layer) return;
    const items = [...layer.querySelectorAll<HTMLElement>('textarea, button')];
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement as HTMLElement | null;
    // Focus can rest on the layer itself after a click on its text, which is not one of its items.
    const onItem = active !== null && items.includes(active);
    if (e.shiftKey && (active === first || !onItem)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !onItem)) {
      e.preventDefault();
      first.focus();
    }
  }

  function onDialogKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      // Escape while an input method is composing belongs to the input method.
      if (e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      // A held Escape asked once; its repeats must not answer the question as well.
      if (asking) {
        if (!e.repeat) void keepEditing();
      } else {
        void dismiss('escape');
      }
      return;
    }
    trapTab(e, asking ? askEl : dialogEl);
  }

  /**
   * Enter on a button, or Ctrl+Enter, moves focus to the field or back to Add comment. While that
   * Enter is held, its repeats would press whatever has focus next, so they are dropped until it is let go.
   */
  let heldEnter = false;

  function onStageKeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter') return;
    // A plain Enter in the field types new lines, and may repeat; every other Enter acts once.
    if (!e.repeat) heldEnter = !(e.target instanceof HTMLTextAreaElement && !e.ctrlKey && !e.metaKey);
    else if (heldEnter) e.preventDefault();
  }

  function onStageKeyup(e: KeyboardEvent) {
    if (e.key === 'Enter') heldEnter = false;
  }

  function onShadePointerDown(e: PointerEvent) {
    pressedOutside = e.target === e.currentTarget;
    touch = e.pointerType === 'touch';
  }

  function onShadeClick(e: MouseEvent) {
    const outside = pressedOutside && e.target === e.currentTarget;
    pressedOutside = false;
    if (!outside) return;
    if (asking) void keepEditing();
    else void dismiss('outside');
  }

  function onStagePointerDown(e: PointerEvent) {
    touch = e.pointerType === 'touch';
  }
</script>

<div
  class="ddg-stage ui-well"
  bind:this={stageEl}
  onpointerdown={onStagePointerDown}
  onkeydowncapture={onStageKeydown}
  onkeyupcapture={onStageKeyup}
>
  <div class="ddg-body" inert={open}>
    <div class="ddg-bar">
      <h2 class="ddg-title" id={`${uid}-task`}>{TASK}</h2>
      <span class="ddg-bar-note">{comments.length === 1 ? '1 comment' : `${comments.length} comments`}</span>
    </div>

    <ol class="ddg-log ui-scroll" aria-labelledby={`${uid}-task`} use:scrollFade>
      {#each comments as comment (comment.id)}
        <li class="ddg-comment" class:is-mine={comment.from === 'You'}>
          <span class="ddg-avatar" aria-hidden="true">{comment.from[0]}</span>
          <span class="ddg-text">
            <span class="ddg-from">{comment.from}</span>
            <span class="ddg-said">{comment.text}</span>
          </span>
        </li>
      {/each}
    </ol>

    <div class="ddg-foot">
      <button
        type="button"
        class="ui-btn ui-btn-sm ddg-add"
        aria-haspopup="dialog"
        bind:this={openerEl}
        onclick={openDialog}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9" /></svg>
        Add comment
      </button>
    </div>
  </div>

  {#if open}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="ddg-shade" onpointerdown={onShadePointerDown} onclick={onShadeClick}>
      <div
        class="ddg-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-dialog-title`}
        tabindex="-1"
        bind:this={dialogEl}
        onkeydown={onDialogKeydown}
      >
        <form class="ddg-form" onsubmit={onSubmit} inert={asking}>
          <label class="ddg-dialog-title" id={`${uid}-dialog-title`} for={`${uid}-field`}>Add a comment</label>
          <div class="ddg-field-box ui-field-box">
            <textarea
              class="ddg-field ui-scroll"
              id={`${uid}-field`}
              rows="3"
              placeholder="Write a comment"
              autocomplete="off"
              enterkeyhint="enter"
              bind:this={fieldEl}
              bind:value={text}
              use:scrollFade={text}
              onkeydown={onFieldKeydown}
            ></textarea>
          </div>
          {#if !asking}
            <div class="ddg-actions">
              <button type="button" class="ui-btn ui-btn-sm" onclick={() => dismiss('cancel')}>Cancel</button>
              <button type="submit" class="ui-btn ui-btn-sm ui-btn-primary" aria-keyshortcuts="Control+Enter Meta+Enter">
                Post
              </button>
            </div>
          {/if}
        </form>

        {#if asking}
          <div
            class="ddg-ask"
            role="alertdialog"
            aria-labelledby={`${uid}-ask-title`}
            aria-describedby={`${uid}-ask-note`}
            tabindex="-1"
            bind:this={askEl}
          >
            <p class="ddg-ask-title" id={`${uid}-ask-title`}>Discard your comment?</p>
            <p class="ddg-ask-note" id={`${uid}-ask-note`}>{characters(chars)} will be lost.</p>
            <div class="ddg-actions">
              <button type="button" class="ui-btn ui-btn-sm ddg-discard" onclick={discard}>Discard</button>
              <button type="button" class="ui-btn ui-btn-sm ui-btn-primary" bind:this={keepEl} onclick={keepEditing}>
                Keep editing
              </button>
            </div>
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

{#if guards}
  <div class="ui-meter ddg-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={open && edited}></span>
    <span class="ui-meter-label">
      {#if !open}No dialog open{:else if edited}Edited, so it asks{:else}Untouched, so it closes{/if}
    </span>
    {#if open}<span class="ui-meter-value ddg-meter-value">{characters(chars)}</span>{/if}
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Closes <span class="ui-count">{closes}</span></span>
  {#if guards}
    <span class="ui-stat">Asked first <span class="ui-count" class:is-ok={asked > 0}>{asked}</span></span>
  {:else}
    <span class="ui-stat">Characters lost <span class="ui-count" class:is-error={lost > 0}>{lost}</span></span>
  {/if}
</p>

<p
  class="ui-hint"
  class:is-hit={hint?.tone === 'hit'}
  class:is-miss={hint?.tone === 'miss'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {#if hint}
    {hint.text}
  {:else if open}
    <span class="ui-hint-pointer">Type a few words, then press Escape or click the shade.</span>
    <span class="ui-hint-touch">Type a few words, then tap the shade.</span>
  {:else}
    <span class="ui-hint-pointer">Press Add comment, type, then press Escape.</span>
    <span class="ui-hint-touch">Tap Add comment, type, then tap outside.</span>
  {/if}
</p>

<p class="vh" aria-live="polite">{statusText}</p>

<style>
  .ddg-stage {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 280px;
    overflow: hidden;
  }

  .ddg-body {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .ddg-bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 46px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .ddg-title {
    margin: 0;
    overflow: hidden;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .ddg-bar-note {
    flex: none;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
  }

  .ddg-log {
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    min-height: 96px;
    margin: 0;
    padding: var(--s-3) 14px;
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
  }

  .ddg-comment {
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }

  .ddg-avatar {
    flex: none;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-weight: 600;
  }

  .is-mine .ddg-avatar {
    background: var(--ui-accent-strong);
    box-shadow: none;
    color: var(--ui-accent-ink);
  }

  .ddg-text {
    display: grid;
    gap: 1px;
    min-width: 0;
  }

  .ddg-from {
    font-size: var(--fs-micro);
    font-weight: 600;
  }

  .ddg-said {
    font-size: var(--fs-small);
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .ddg-foot {
    flex: none;
    padding: var(--s-2) 14px;
    border-top: 1px solid var(--ui-line);
  }

  .ddg-add {
    touch-action: manipulation;
  }

  .ddg-shade {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: grid;
    place-items: safe center;
    padding: 10px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    background: rgba(16, 24, 23, 0.46);
    animation: ddg-fade var(--t-quick) ease both;
  }

  .ddg-shade::-webkit-scrollbar {
    display: none;
  }

  .ddg-dialog {
    position: relative;
    width: min(100%, 300px);
    padding: 14px;
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    animation: ddg-rise var(--t-settle) var(--ease-settle) both;
  }

  .ddg-form {
    display: grid;
  }

  .ddg-dialog-title {
    margin-bottom: var(--s-2);
    font-weight: 600;
    letter-spacing: -0.016em;
  }

  .ddg-field-box {
    border-radius: var(--r-control);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    transition: box-shadow var(--t-quick) ease;
  }

  .ddg-field {
    display: block;
    width: 100%;
    min-height: 4.2em;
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

  .ddg-field::placeholder {
    color: var(--ui-muted);
  }

  .ddg-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--s-2);
    margin-top: 12px;
  }

  .ddg-actions .ui-btn {
    padding: 0 12px;
  }

  /* The question takes the place of the dialog's buttons, so the comment it asks about stays in view. */
  .ddg-ask {
    margin-top: 10px;
    padding: 8px 10px 10px;
    border-radius: var(--r-control);
    background: var(--ui-accent-soft);
    animation: ddg-settle var(--t-settle) var(--ease-settle) both;
  }

  .ddg-ask .ddg-actions {
    margin-top: 8px;
  }

  .ddg-form[inert] .ddg-field {
    opacity: 0.72;
  }

  .ddg-ask-title {
    font-weight: 600;
    letter-spacing: -0.016em;
  }

  .ddg-ask-note {
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .ddg-discard {
    margin-right: auto;
    color: var(--ui-error);
  }

  .ddg-meter .ui-meter-label {
    flex: 1 1 auto;
    min-width: 0;
  }

  .ddg-meter-value {
    margin-left: auto;
  }

  @media (max-width: 360px) {
    .ddg-shade {
      padding: 6px;
    }

    .ddg-dialog {
      padding: 12px;
    }

    .ddg-ask {
      padding: 8px;
    }

    .ddg-actions .ui-btn {
      padding: 0 10px;
    }
  }

  @keyframes ddg-fade {
    from {
      opacity: 0;
    }
  }

  @keyframes ddg-settle {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }

  @keyframes ddg-rise {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ddg-shade,
    .ddg-dialog,
    .ddg-ask {
      animation: none;
    }
  }

  @media (forced-colors: active) {
    .ddg-dialog,
    .ddg-ask {
      border: 1px solid CanvasText;
    }
  }
</style>
