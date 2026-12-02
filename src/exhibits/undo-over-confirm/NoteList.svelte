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
    modalOpen?: boolean;
    externalModalOpen?: boolean;
  }

  interface Deleted {
    note: Note;
    index: number;
  }

  let {
    mode,
    idPrefix,
    modalOpen = $bindable(false),
    externalModalOpen = false,
  }: Props = $props();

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
    } else {
      statusText = `Deleted “${note.title}” for good.`;
    }

    await tick();
    if (isUndo && stageEl) playTactile(stageEl, 'drawer-open', 0.5);
    if (isUndo && toastEl) {
      const rect = toastEl.getBoundingClientRect();
      if (rect.bottom > window.innerHeight - 12 || rect.top < 12) {
        toastEl.scrollIntoView({ block: 'nearest', behavior: 'auto' });
      }
    }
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
    const previous = trash.at(-1);
    if (previous) {
      toastTitle = previous.note.title;
      startTimer();
    } else {
      stopTimer();
    }
    if (stageEl) playTactile(stageEl, 'drawer-close', 0.5);

    await tick();
    if (moveFocus) document.getElementById(deleteId(last.note))?.focus();
  }

  async function ask(note: Note, opener: HTMLButtonElement) {
    askedNote = note;
    openerEl = opener;
    asking = true;
    modalOpen = true;
    await tick();
    cancelEl?.focus();
    if (stageEl) playTactile(stageEl, 'drawer-open', 0.45);
  }

  async function cancel() {
    const refocus = Boolean(dialogEl?.contains(document.activeElement));
    asking = false;
    modalOpen = false;
    statusText = `Kept “${askedNote.title}”.`;
    await tick();
    if (refocus) openerEl?.focus();
  }

  function confirmDelete() {
    asking = false;
    modalOpen = false;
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
    modalOpen = false;
    stopTimer();
    statusText = 'List reset.';
    await tick();
    if (refocus) document.getElementById(deleteId(NOTES[0]))?.focus();
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (asking) {
      const active = document.activeElement;
      if (e.key === 'Escape') {
        e.preventDefault();
        void cancel();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        if (active === cancelEl) confirmEl?.focus();
        else cancelEl?.focus();
      }
      return;
    }

    if (externalModalOpen) return;
    if (!isUndo || trash.length === 0) return;
    if (e.key.toLowerCase() !== 'z' || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) {
      return;
    }
    e.preventDefault();
    void undo();
  }

  function onWindowFocusIn(e: FocusEvent) {
    if (!asking || !dialogEl) return;
    if (e.target instanceof Node && !dialogEl.contains(e.target)) {
      cancelEl?.focus();
    }
  }

  onMount(() => {
    isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);
  });

  onDestroy(() => {
    if (frame) cancelAnimationFrame(frame);
    modalOpen = false;
  });
</script>

<svelte:window onkeydown={onWindowKeydown} onfocusin={onWindowFocusIn} />

<div class="notes-root" bind:this={rootEl}>
  <div class="notes-stage" style:--rows={NOTES.length} bind:this={stageEl}>
    <ul class="notes" aria-label="Notes" inert={asking}>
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
            <span class="key key-round note-delete-cap" aria-hidden="true">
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
          <span class="key toast-undo-cap">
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
      class="status notes-status"
      aria-hidden={(isUndo && trash.length > 0) || Boolean(statusText) ? 'true' : undefined}
    >
      {#if isUndo && trash.length > 0}
        Undo window open.
      {:else if statusText}
        {statusText}
      {:else if isUndo}
        <span class="status-idle-pointer">Delete a note, then restore with Undo or {shortcut}.</span>
        <span class="status-idle-touch">Delete a note, then restore it with Undo.</span>
      {:else}
        Delete a note to see the confirmation dialog.
      {/if}
    </p>
    {#if removedCount > 0}
      <button type="button" class="key key-small notes-reset" bind:this={resetEl} onclick={reset}>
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
        bind:this={dialogEl}
        in:fly={{ y: 10, duration: ms(280), easing: backOut }}
      >
        <p class="confirm-title" id={`${idPrefix}-confirm-title`}>Delete this note?</p>
        <p class="confirm-body" id={`${idPrefix}-confirm-body`}>
          “{askedNote.title}” will be gone for good.
        </p>
        <div class="confirm-actions">
          <button type="button" class="key" bind:this={cancelEl} onclick={cancel}>Cancel</button>
          <button type="button" class="key key-danger" bind:this={confirmEl} onclick={confirmDelete}>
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
    display: grid;
    gap: 14px;
    min-width: 0;
  }

  /* Holding the full list height leaves a free slot below the rows for the Undo bar. */
  .notes-stage {
    --note-h: 48px;
    position: relative;
    min-height: calc(var(--note-h) * var(--rows));
  }

  .notes {
    border-radius: 12px;
    background: linear-gradient(180deg, #dfdbd1 0%, #e6e2da 32%, #ebe8e0 100%);
    box-shadow: var(--fn-shadow-well-shallow);
    overflow: hidden;
  }

  :global(.specimen-with) .notes {
    background: linear-gradient(180deg, #e8e4db 0%, #efece5 32%, #f3f0e9 100%);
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
    box-shadow:
      inset 0 1px 0 hsl(var(--fn-shadow-hue) / 0.085),
      inset 0 2px 0 rgb(255 255 255 / 0.4);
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
    font-size: 0.9375rem;
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .note-meta {
    color: var(--muted);
    font-family: var(--fn-mono);
    font-size: 0.72rem;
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
    color: var(--muted);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .note-delete:focus-visible {
    outline: none;
  }

  .note-delete:focus-visible .note-delete-cap {
    outline: 2px solid var(--aim);
    outline-offset: 2px;
  }

  @media (hover: hover) and (pointer: fine) {
    .note-delete:hover .note-delete-cap {
      color: var(--error);
    }
  }

  .note-delete:focus-visible .note-delete-cap {
    color: var(--error);
  }

  .note-delete:active .note-delete-cap {
    transform: translateY(1.5px);
    box-shadow: var(--fn-shadow-keycap-press);
  }

  .note-delete-cap {
    color: inherit;
    pointer-events: none;
  }

  .notes-empty {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: var(--muted);
    font-size: 0.9375rem;
  }

  .confirm-scrim {
    position: absolute;
    inset: -8px;
    z-index: 2;
    display: grid;
    place-items: center;
    padding: 12px;
    border-radius: 18px;
    background: rgb(228 224 215 / 0.8);
    -webkit-backdrop-filter: blur(2px);
    backdrop-filter: blur(2px);
  }

  .confirm {
    display: grid;
    gap: 5px;
    width: min(100%, 290px);
    padding: 16px 16px 15px;
    border: 1px solid transparent;
    border-radius: 18px;
    background:
      var(--fn-module-bg) padding-box,
      var(--fn-bevel-rim) border-box;
    box-shadow: var(--fn-shadow-module);
  }

  .confirm-title {
    font-family: var(--font-display);
    font-weight: 600;
    letter-spacing: -0.016em;
  }

  .confirm-body {
    color: var(--muted);
    font-size: 0.9rem;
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
    height: 48px;
    padding: 0 4px 3px 14px;
    border-radius: 12px;
    background: var(--fn-keycap-dark-bg);
    box-shadow: var(--fn-shadow-keycap-dark);
    color: #fcfbf8;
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
    color: #bdb9b0;
    font-family: var(--fn-mono);
    font-size: 0.6875rem;
    line-height: 1.2;
  }

  .toast-title {
    font-size: 0.875rem;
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
    border-radius: 10px;
    background: transparent;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .toast-undo:focus-visible {
    outline: none;
  }

  .toast-undo:focus-visible .toast-undo-cap {
    outline: 2px solid var(--aim);
    outline-offset: 2px;
  }

  .toast-undo:active .toast-undo-cap {
    transform: translateY(1.5px);
    box-shadow: var(--fn-shadow-keycap-press);
  }

  .toast-undo-cap {
    gap: 7px;
    min-height: 32px;
    padding: 0 6px 0 12px;
    border-radius: 8px;
    font-size: 0.84rem;
    pointer-events: none;
  }

  .toast-kbd {
    padding: 3px 6px;
    border-radius: 5px;
    background: linear-gradient(180deg, #e3dfd5 0%, #efece5 100%);
    box-shadow:
      inset 0 1px 1.5px hsl(var(--fn-shadow-hue) / 0.2),
      0 1px 0 rgb(255 255 255 / 0.9);
    color: var(--muted);
    font-family: var(--fn-mono);
    font-size: 0.6875rem;
    font-weight: 500;
    line-height: 1.1;
    letter-spacing: 0;
  }

  @media (hover: none) {
    .toast-undo-cap {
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
    background: rgb(0 0 0 / 0.42);
    pointer-events: none;
  }

  .toast-timer-fill {
    display: block;
    height: 100%;
    background: linear-gradient(180deg, #ff7a61 0%, var(--dot) 100%);
    box-shadow: 0 0 6px rgb(220 59 36 / 0.65);
    transform-origin: left center;
  }

  .notes-foot {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    gap: 10px 12px;
    min-height: 44px;
  }

  .notes-foot.has-removed {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .notes-status {
    margin-top: 0;
    min-height: 44px;
    color: var(--muted);
    font-size: 0.875rem;
    line-height: 1.35;
  }

  .notes-reset {
    justify-self: end;
  }
</style>
