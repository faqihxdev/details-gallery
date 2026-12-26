<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { backOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { fade, fly, slide } from 'svelte/transition';
  import { playTactile } from '../../lib/tactile-audio';
  import { NOTES, UNDO_MS, type Note } from './notes';

  interface Props {
    mode: 'confirm' | 'undo';
    idPrefix: string;
  }

  interface Deleted {
    note: Note;
    index: number;
  }

  let { mode, idPrefix }: Props = $props();

  let rootEl: HTMLDivElement | undefined = $state();
  let stageEl: HTMLDivElement | undefined = $state();
  let dialogEl: HTMLDivElement | undefined = $state();
  let cancelEl: HTMLButtonElement | undefined = $state();
  let confirmEl: HTMLButtonElement | undefined = $state();
  let toastEl: HTMLDivElement | undefined = $state();
  let undoEl: HTMLButtonElement | undefined = $state();
  let resetEl: HTMLButtonElement | undefined = $state();

  let notes = $state<Note[]>([...NOTES]);
  let statusText = $state('');
  let statusTone = $state<'hit' | 'miss' | null>(null);
  let isMac = $state(false);

  // Without: one question per delete.
  let asking = $state(false);
  let askedNote = $state<Note>(NOTES[0]);
  let openerEl: HTMLButtonElement | null = null;

  // With: deletions wait here until the countdown runs out.
  let trash = $state<Deleted[]>([]);
  let toastTitle = $state('');
  let remaining = $state(0);
  let hovering = $state(false);
  let focusInside = $state(false);
  let frame = 0;
  let lastFrameAt = 0;

  const isUndo = $derived(mode === 'undo');
  const removedCount = $derived(NOTES.length - notes.length);
  const shortcut = $derived(isMac ? '⌘Z' : 'Ctrl+Z');
  const timerFraction = $derived(
    prefersReducedMotion.current
      ? (Math.ceil(remaining / 1000) * 1000) / UNDO_MS
      : remaining / UNDO_MS,
  );

  const deleteId = (note: Note) => `${idPrefix}-delete-${note.id}`;
  const ms = (duration: number) => (prefersReducedMotion.current ? 0 : duration);

  function focusInRoot(): boolean {
    const active = document.activeElement;
    return !active || active === document.body || Boolean(rootEl?.contains(active));
  }

  function stopTimer() {
    cancelAnimationFrame(frame);
    frame = 0;
    hovering = false;
    focusInside = false;
  }

  function stepTimer(now: number) {
    // A background tab stops sending frames; the cap keeps the window from expiring unseen.
    const elapsed = Math.min(now - lastFrameAt, 100);
    lastFrameAt = now;
    if (!hovering && !focusInside) remaining = Math.max(0, remaining - elapsed);
    if (remaining <= 0) {
      trash = [];
      stopTimer();
      statusText = 'Undo window closed.';
      statusTone = null;
      return;
    }
    frame = requestAnimationFrame(stepTimer);
  }

  function startTimer() {
    remaining = UNDO_MS;
    if (frame) return;
    lastFrameAt = performance.now();
    frame = requestAnimationFrame(stepTimer);
  }

  async function remove(note: Note, moveFocus: boolean) {
    const index = notes.findIndex((item) => item.id === note.id);
    if (index === -1) return;
    notes = notes.filter((item) => item.id !== note.id);

    if (isUndo) {
      trash.push({ note, index });
      toastTitle = note.title;
      startTimer();
      statusText = `Deleted “${note.title}”. Undo or press ${shortcut}.`;
      statusTone = 'hit';
    } else {
      statusText = `Deleted “${note.title}” for good.`;
      statusTone = 'miss';
    }

    await tick();
    if (isUndo && stageEl) playTactile(stageEl, 'sheet', { level: -6 });
    if (isUndo) toastEl?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    if (!moveFocus) return;
    const neighbour = notes[index] ?? notes[index - 1];
    if (neighbour) document.getElementById(deleteId(neighbour))?.focus();
    else resetEl?.focus();
  }

  async function undo() {
    const last = trash.pop();
    if (!last) return;
    const keepFocusOnUndo = trash.length > 0 && document.activeElement === undoEl;
    const moveFocus = !keepFocusOnUndo && focusInRoot();

    notes.splice(Math.min(last.index, notes.length), 0, last.note);
    statusText = `Restored “${last.note.title}”.`;
    statusTone = 'hit';
    const previous = trash.at(-1);
    if (previous) {
      toastTitle = previous.note.title;
      startTimer();
    } else {
      stopTimer();
    }
    if (stageEl) playTactile(stageEl, 'tidy', { level: -6 });

    await tick();
    if (moveFocus) document.getElementById(deleteId(last.note))?.focus();
  }

  async function ask(note: Note, opener: HTMLButtonElement) {
    askedNote = note;
    openerEl = opener;
    asking = true;
    await tick();
    cancelEl?.focus();
    if (stageEl) playTactile(stageEl, 'sheet', { level: -6.9 });
  }

  async function cancel() {
    const refocus = Boolean(dialogEl?.contains(document.activeElement));
    asking = false;
    statusText = `Kept “${askedNote.title}”.`;
    statusTone = null;
    if (stageEl) playTactile(stageEl, 'tidy', { level: -6.9 });
    await tick();
    if (refocus) openerEl?.focus();
  }

  function confirmDelete() {
    asking = false;
    void remove(askedNote, true);
  }

  function onDelete(e: MouseEvent, note: Note) {
    const button = e.currentTarget as HTMLButtonElement;
    const fromKeyboard = e.detail === 0 || button.matches(':focus-visible');
    if (isUndo) void remove(note, fromKeyboard);
    else void ask(note, button);
  }

  async function reset() {
    const refocus = document.activeElement === resetEl;
    notes = [...NOTES];
    trash = [];
    asking = false;
    stopTimer();
    statusText = 'List reset.';
    statusTone = null;
    await tick();
    if (refocus) document.getElementById(deleteId(NOTES[0]))?.focus();
  }

  function onDialogKeydown(e: KeyboardEvent) {
    if (!asking) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      void cancel();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (document.activeElement === cancelEl) confirmEl?.focus();
      else cancelEl?.focus();
    }
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (asking) {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        void cancel();
      }
      return;
    }
    if (!isUndo || trash.length === 0) return;
    if (e.key.toLowerCase() !== 'z' || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) {
      return;
    }
    e.preventDefault();
    void undo();
  }

  onMount(() => {
    isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);
  });

  onDestroy(() => {
    if (frame) cancelAnimationFrame(frame);
  });
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div class="notes-root" bind:this={rootEl}>
  <div class="notes-stage" style:--rows={NOTES.length} bind:this={stageEl}>
    <ul class="notes ui-well" aria-label="Notes" inert={asking}>
      {#each notes as note (note.id)}
        <li class="note" transition:slide={{ duration: ms(240) }}>
          <div class="note-text">
            <span class="note-title">{note.title}</span>
            <span class="note-meta">{note.meta}</span>
          </div>
          <button
            type="button"
            class="note-delete"
            id={deleteId(note)}
            aria-label={`Delete ${note.title}`}
            aria-haspopup={isUndo ? undefined : 'dialog'}
            onclick={(e) => onDelete(e, note)}
          >
            <span class="ui-btn ui-btn-icon note-delete-face" aria-hidden="true">
              <svg viewBox="0 0 16 16">
                <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M6.9 7v3.8M9.1 7v3.8" />
              </svg>
            </span>
          </button>
        </li>
      {/each}
    </ul>

    {#if notes.length === 0}
      <p class="notes-empty">No notes left.</p>
    {/if}

    {#if trash.length > 0}
      <div
        class="toast"
        role="group"
        aria-label="Undo delete"
        bind:this={toastEl}
        transition:fly={{ y: 14, duration: ms(300), easing: backOut }}
        onpointerenter={() => (hovering = true)}
        onpointerleave={() => (hovering = false)}
        onfocusin={() => (focusInside = true)}
        onfocusout={() => (focusInside = false)}
      >
        <span class="toast-text">
          <span class="toast-label">
            {trash.length > 1 ? `Deleted · ${trash.length} to undo` : 'Deleted'}
          </span>
          <span class="toast-title">{toastTitle}</span>
        </span>
        <button
          type="button"
          class="toast-undo"
          aria-keyshortcuts="Control+Z Meta+Z"
          bind:this={undoEl}
          onclick={undo}
        >
          <span class="ui-btn toast-undo-face">
            Undo
            <kbd class="toast-kbd">{shortcut}</kbd>
          </span>
        </button>
        <span class="toast-timer" aria-hidden="true">
          <span class="toast-timer-fill" style:transform={`scaleX(${timerFraction.toFixed(4)})`}
          ></span>
        </span>
      </div>
    {/if}
  </div>

  <div class="notes-foot" class:has-removed={removedCount > 0} inert={asking}>
    <p
      class="ui-hint notes-status"
      class:is-hit={statusTone === 'hit'}
      class:is-miss={statusTone === 'miss'}
      aria-hidden={(isUndo && trash.length > 0) || Boolean(statusText) ? 'true' : undefined}
    >
      {#if isUndo && trash.length > 0}
        Undo window open.
      {:else if statusText}
        {statusText}
      {:else if isUndo}
        <span class="ui-hint-pointer">Delete a note, then restore with Undo or {shortcut}.</span>
        <span class="ui-hint-touch">Delete a note, then restore it with Undo.</span>
      {:else}
        Delete a note to see the confirmation dialog.
      {/if}
    </p>
    {#if removedCount > 0}
      <button type="button" class="ui-btn ui-btn-sm notes-reset" bind:this={resetEl} onclick={reset}>
        Reset list
      </button>
    {/if}
  </div>

  <p class="vh" aria-live="polite">{statusText}</p>

  {#if asking}
    <div class="confirm-scrim" transition:fade={{ duration: ms(140) }}>
      <div
        class="confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${idPrefix}-confirm-title`}
        aria-describedby={`${idPrefix}-confirm-body`}
        tabindex="-1"
        bind:this={dialogEl}
        onkeydown={onDialogKeydown}
        in:fly={{ y: 10, duration: ms(280), easing: backOut }}
      >
        <p class="confirm-title" id={`${idPrefix}-confirm-title`}>Delete this note?</p>
        <p class="confirm-body" id={`${idPrefix}-confirm-body`}>
          “{askedNote.title}” will be gone for good.
        </p>
        <div class="confirm-actions">
          <button type="button" class="ui-btn" bind:this={cancelEl} onclick={cancel}>Cancel</button>
          <button type="button" class="ui-btn ui-btn-danger" bind:this={confirmEl} onclick={confirmDelete}>
            Delete
          </button>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .notes-root {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  /* Holding the full list height leaves a free slot below the rows for the Undo bar. */
  .notes-stage {
    --note-h: 54px;
    position: relative;
    flex: 1 1 auto;
    min-height: calc(var(--note-h) * var(--rows));
  }

  .notes {
    overflow: hidden;
  }

  .notes:empty {
    display: none;
  }

  .note {
    display: flex;
    align-items: center;
    gap: 6px;
    height: var(--note-h);
    padding: 0 2px 0 14px;
  }

  .note + .note {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .note-text {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 0;
  }

  .note-title,
  .note-meta {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .note-title {
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .note-meta {
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    line-height: 1.2;
  }

  .note-delete {
    flex: none;
    display: inline-grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--ui-muted);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .note-delete-face {
    color: inherit;
    pointer-events: none;
  }

  .note-delete:focus-visible {
    outline: none;
  }

  .note-delete:focus-visible .note-delete-face {
    outline: 2px solid var(--ui-focus);
    outline-offset: 2px;
    color: var(--ui-error);
  }

  @media (hover: hover) and (pointer: fine) {
    .note-delete:hover .note-delete-face {
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-error) 45%, transparent);
      color: var(--ui-error);
    }
  }

  .note-delete:active .note-delete-face {
    transform: scale(0.92);
    transition: transform var(--t-press) var(--ease-press);
  }

  .notes-empty {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: var(--ui-muted);
  }

  .confirm-scrim {
    position: absolute;
    inset: calc(-1 * var(--s-4));
    z-index: 2;
    display: grid;
    place-items: center;
    padding: 12px;
    border-radius: var(--r-window);
    background: rgba(16, 24, 23, 0.48);
  }

  @media (max-width: 440px) {
    .confirm-scrim {
      inset: calc(-1 * var(--s-3));
    }
  }

  .confirm {
    display: grid;
    gap: 5px;
    width: min(100%, 290px);
    padding: 16px 16px 15px;
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
  }

  .confirm-title {
    font-weight: 600;
    letter-spacing: -0.016em;
  }

  .confirm-body {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.45;
    text-wrap: pretty;
  }

  .confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 11px;
  }

  .toast {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 50px;
    padding: 0 6px 3px 14px;
    border-radius: var(--r-control);
    background: var(--ui-ink);
    box-shadow: var(--ui-float);
    color: #ffffff;
    overflow: hidden;
  }

  .toast-text {
    display: grid;
    flex: 1;
    gap: 1px;
    min-width: 0;
  }

  .toast-label,
  .toast-title {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .toast-label {
    color: rgba(255, 255, 255, 0.68);
    font-size: var(--fs-micro);
    line-height: 1.2;
  }

  .toast-title {
    font-size: var(--fs-small);
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .toast-undo {
    flex: none;
    display: inline-flex;
    align-items: center;
    min-width: 44px;
    min-height: 44px;
    padding: 4px 2px;
    border: 0;
    border-radius: var(--r-control);
    background: transparent;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .toast-undo-face {
    gap: 7px;
    min-height: 32px;
    padding: 0 6px 0 12px;
    border-radius: 7px;
    background: #ffffff;
    box-shadow: none;
    color: #17191c;
    font-size: var(--fs-small);
    pointer-events: none;
  }

  .toast-undo:focus-visible {
    outline: none;
  }

  .toast-undo:focus-visible .toast-undo-face {
    outline: 2px solid #ffffff;
    outline-offset: 2px;
  }

  .toast-undo:active .toast-undo-face {
    transform: scale(0.95);
    transition: transform var(--t-press) var(--ease-press);
  }

  .toast-kbd {
    padding: 3px 6px;
    border-radius: 4px;
    background: #e6eaef;
    color: #4a5562;
    font-family: var(--font-mono);
    font-size: 0.6875rem;
    font-weight: 500;
    line-height: 1.1;
    letter-spacing: 0;
  }

  @media (hover: none) {
    .toast-undo-face {
      padding-right: 12px;
    }

    .toast-kbd {
      display: none;
    }
  }

  .toast-timer {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 3px;
    background: rgba(255, 255, 255, 0.16);
    pointer-events: none;
  }

  .toast-timer-fill {
    display: block;
    height: 100%;
    background: var(--ui-accent-vivid);
    transform-origin: left center;
  }

  .notes-foot {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    gap: 10px 12px;
    margin-top: auto;
    padding-top: 10px;
    border-top: 1px solid var(--ui-line);
  }

  .notes-foot.has-removed {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .notes-status {
    margin-top: 0;
    min-height: 2.8em;
    padding-top: 0;
    border-top: 0;
  }

  .notes-foot.has-removed .notes-status {
    align-self: center;
    min-height: 0;
  }

  .notes-reset {
    justify-self: end;
  }

  @media (forced-colors: active) {
    .note + .note {
      border-top: 1px solid CanvasText;
    }

    .confirm,
    .toast,
    .toast-undo-face,
    .toast-kbd {
      border: 1px solid CanvasText;
    }
  }
</style>
