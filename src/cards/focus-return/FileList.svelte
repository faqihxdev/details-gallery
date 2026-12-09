<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { FILES, presses, quoted, stemLength, type FileItem } from './files';

  interface Props {
    mode: 'forget' | 'restore';
    showState?: boolean;
  }

  type Close = 'cancel' | 'rename' | 'delete';
  type Place = 'card' | 'page' | 'outside';

  type Outcome =
    | { kind: 'returned'; name: string }
    | { kind: 'moved'; gone: string; name: string; way: 'next' | 'previous' }
    | { kind: 'heading'; gone: string }
    | { kind: 'lost'; name: string; deleted: boolean }
    | { kind: 'found'; name: string; tabs: number };

  /** After focus is lost: which row the visitor is finding their way back to, and how many Tabs so far. */
  interface Search {
    id: number;
    name: string;
    tabs: number;
  }

  let { mode, showState = false }: Props = $props();

  let rootEl: HTMLDivElement | undefined = $state();
  let stageEl: HTMLDivElement | undefined = $state();
  let dialogEl: HTMLDivElement | undefined = $state();
  let inputEl: HTMLInputElement | undefined = $state();
  let headingEl: HTMLHeadingElement | undefined = $state();

  let files = $state<FileItem[]>(FILES.map((file) => ({ ...file })));
  let openId = $state<number | null>(null);
  let draft = $state('');
  let closes = $state(0);
  let settled = $state(0);
  let outcome = $state<Outcome | null>(null);
  let search = $state<Search | null>(null);
  let where = $state('Page, nothing focused');
  let place = $state<Place>('page');
  let statusText = $state('');

  const restores = $derived(mode === 'restore');
  const opened = $derived(files.find((file) => file.id === openId) ?? null);
  const prefix = $derived(`fr-${mode}`);
  const lostNow = $derived(!restores && place === 'page' && outcome !== null && outcome.kind === 'lost');

  const editId = (id: number) => `${prefix}-edit-${id}`;
  const editName = (name: string) => `Edit ${quoted(name)}`;
  const editButton = (id: number) => document.getElementById(editId(id));

  /** `keys` is advice for keyboard users, left off on touch screens. */
  const hint = $derived.by((): { text: string; keys?: string; tone?: 'hit' | 'miss' } | null => {
    if (opened) return null;
    if (!outcome) return null;
    switch (outcome.kind) {
      case 'returned':
        return { text: `Focus went back to ${editName(outcome.name)}, which opened the dialog.`, tone: 'hit' };
      case 'moved':
        return {
          text: `${quoted(outcome.gone)} is gone, so focus moved to the ${outcome.way} file, ${editName(outcome.name)}.`,
          tone: 'hit',
        };
      case 'heading':
        return { text: `${quoted(outcome.gone)} was the last file, so focus moved to the list’s heading.`, tone: 'hit' };
      case 'lost':
        return outcome.deleted
          ? { text: `${quoted(outcome.name)} is gone, and focus fell to the page.`, keys: 'Press Tab to find your place.', tone: 'miss' }
          : { text: `Focus fell to the page, not back to ${editName(outcome.name)}.`, keys: 'Press Tab to find it.', tone: 'miss' };
      case 'found':
        return { text: `Took ${presses(outcome.tabs)} to get back to ${quoted(outcome.name)}.`, tone: 'miss' };
    }
  });

  function readFocus() {
    const el = document.activeElement;
    if (!el || el === document.body || el === document.documentElement) {
      where = 'Page, nothing focused';
      place = 'page';
    } else if (rootEl?.contains(el)) {
      where = el instanceof HTMLElement && el.dataset.focusName ? el.dataset.focusName : 'This card';
      place = 'card';
    } else {
      where = 'Outside this card';
      place = 'outside';
    }
  }

  async function open(file: FileItem) {
    if (openId !== null) return;
    openId = file.id;
    draft = file.name;
    outcome = null;
    search = null;
    statusText = '';
    await tick();
    inputEl?.focus();
    inputEl?.setSelectionRange(0, stemLength(file.name));
    if (stageEl) playTactile(stageEl, 'panel-open', 0.45);
  }

  async function close(how: Close) {
    const file = opened;
    if (!file || !dialogEl) return;
    const active = document.activeElement;
    const hadFocus = !active || active === document.body || dialogEl.contains(active);
    const index = files.findIndex((item) => item.id === file.id);
    const name = how === 'rename' && draft.trim() ? draft.trim() : file.name;

    openId = null;
    closes += 1;
    if (how === 'rename') {
      files[index].name = name;
      statusText = name === file.name ? '' : `Renamed to ${quoted(name)}.`;
    } else if (how === 'delete') {
      files = files.filter((item) => item.id !== file.id);
      statusText = files.length > 0 ? `Deleted ${quoted(file.name)}.` : `Deleted ${quoted(file.name)}. No files left.`;
    } else {
      statusText = '';
    }

    const neighbour = how === 'delete' ? (files[index] ?? files[index - 1] ?? null) : file;
    await tick();

    if (restores && hadFocus) {
      if (neighbour) editButton(neighbour.id)?.focus();
      else headingEl?.focus();
      settled += 1;
      if (how !== 'delete') outcome = { kind: 'returned', name };
      else if (neighbour) outcome = { kind: 'moved', gone: file.name, name: neighbour.name, way: files[index] ? 'next' : 'previous' };
      else outcome = { kind: 'heading', gone: file.name };
    }

    readFocus();
    if (stageEl) playTactile(stageEl, 'panel-close', 0.45);

    if (!restores && place === 'page') {
      settled += 1;
      outcome = { kind: 'lost', name: how === 'delete' ? file.name : name, deleted: how === 'delete' };
      search = neighbour ? { id: neighbour.id, name: neighbour.name, tabs: 0 } : null;
      if (stageEl) playTactile(stageEl, 'miss', 0.5);
    }
  }

  function onRename(e: SubmitEvent) {
    e.preventDefault();
    void close('rename');
  }

  function onDialogKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      void close('cancel');
      return;
    }
    // Closing returns focus to Edit, so a held Enter would open and close the dialog for as long as it repeats.
    if (e.key === 'Enter' && e.repeat) {
      e.preventDefault();
      return;
    }
    if (e.key !== 'Tab' || !restores || !dialogEl) return;
    const items = [...dialogEl.querySelectorAll<HTMLElement>('input, button')];
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !dialogEl.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function onEditKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && e.repeat) e.preventDefault();
  }

  function onScrimClick(e: MouseEvent) {
    if (e.target === e.currentTarget) void close('cancel');
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (search && e.key === 'Tab') search.tabs += 1;
  }

  function onFocusIn(e: FocusEvent) {
    readFocus();
    if (!search || search.tabs === 0) return;
    if (e.target instanceof HTMLElement && e.target.id === editId(search.id)) {
      outcome = { kind: 'found', name: search.name, tabs: search.tabs };
      search = null;
    }
  }

  // A visitor who reaches for the mouse is no longer finding their way back by keyboard.
  function onPointerDown() {
    search = null;
  }

  onMount(readFocus);
</script>

<svelte:window onkeydown={onWindowKeydown} onpointerdown={onPointerDown} />
<svelte:document onfocusin={onFocusIn} onfocusout={readFocus} />

<div class="fr" class:is-marking={restores && showState} bind:this={rootEl}>
  <div class="fr-stage ui-well" bind:this={stageEl}>
    <div class="fr-bar">
      <h2
        class="fr-title"
        id={`${prefix}-title`}
        tabindex="-1"
        data-focus-name="Files heading"
        bind:this={headingEl}
      >
        Files
      </h2>
      <span class="fr-bar-note">{files.length === 1 ? '1 file' : `${files.length} files`}</span>
    </div>

    {#if opened}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="fr-scrim" onclick={onScrimClick}>
        <div
          class="fr-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${prefix}-dialog-title`}
          tabindex="-1"
          data-focus-name="The dialog"
          bind:this={dialogEl}
          onkeydown={onDialogKeydown}
        >
          <form class="fr-form" onsubmit={onRename}>
            <p class="fr-dialog-title" id={`${prefix}-dialog-title`}>{editName(opened.name)}</p>
            <label class="ui-label fr-label" for={`${prefix}-name`}>Name</label>
            <input
              class="ui-field"
              id={`${prefix}-name`}
              type="text"
              autocomplete="off"
              spellcheck="false"
              enterkeyhint="done"
              data-focus-name="Name field, in the dialog"
              bind:this={inputEl}
              bind:value={draft}
            />
            <div class="fr-actions">
              <button
                type="button"
                class="ui-btn ui-btn-sm fr-delete"
                data-focus-name="Delete, in the dialog"
                onclick={() => close('delete')}
              >
                Delete
              </button>
              <button
                type="button"
                class="ui-btn ui-btn-sm"
                aria-keyshortcuts="Escape"
                data-focus-name="Cancel, in the dialog"
                onclick={() => close('cancel')}
              >
                Cancel
              </button>
              <button type="submit" class="ui-btn ui-btn-sm ui-btn-primary" data-focus-name="Rename, in the dialog">
                Rename
              </button>
            </div>
          </form>
        </div>
      </div>
    {/if}

    <ul class="fr-list" aria-labelledby={`${prefix}-title`} inert={openId !== null}>
      {#each files as file (file.id)}
        <li class="fr-row">
          <span class="fr-icon" aria-hidden="true">
            <svg viewBox="0 0 16 16"><path d="M4 2.5h5L12 5.5v8H4zM9 2.5v3h3" /></svg>
          </span>
          <span class="fr-text">
            <span class="fr-name">{file.name}</span>
            <span class="fr-meta">{file.meta}</span>
          </span>
          <button
            type="button"
            class="ui-btn ui-btn-sm fr-edit"
            id={editId(file.id)}
            aria-label={editName(file.name)}
            aria-haspopup="dialog"
            data-focus-name={editName(file.name)}
            onkeydown={onEditKeydown}
            onclick={() => open(file)}
          >
            Edit
          </button>
        </li>
      {/each}
    </ul>

    {#if files.length === 0}
      <p class="fr-empty">No files left.</p>
    {/if}
  </div>

  <div class="ui-meter fr-meter" class:is-off={restores && !showState}>
    <span class="ui-meter-dot" class:is-lit={place === 'card'}></span>
    <span class="ui-meter-label">Focus</span>
    <span class="fr-where" class:is-lost={lostNow}>{where}</span>
  </div>

  <p class="ui-stats">
    <span class="ui-stat">Closes <span class="ui-count">{closes}</span></span>
    <span class="ui-stat">
      {restores ? 'Focus returned' : 'Focus lost'}
      <span class="ui-count" class:is-ok={restores && settled > 0} class:is-error={!restores && settled > 0}>
        {settled}
      </span>
    </span>
  </p>

  <p class="ui-hint" class:is-hit={hint?.tone === 'hit'} class:is-miss={hint?.tone === 'miss'}>
    {#if hint}
      <span>
        {hint.text}
        {#if hint.keys}<span class="ui-hint-pointer">{hint.keys}</span>{/if}
      </span>
    {:else if opened}
      <span class="ui-hint-pointer">Close it with Cancel, Escape, Rename or Delete.</span>
      <span class="ui-hint-touch">Close it with Cancel, Rename or Delete.</span>
    {:else}
      <span class="ui-hint-pointer">Press Edit on a file, then close the dialog.</span>
      <span class="ui-hint-touch">Tap Edit on a file, then close the dialog.</span>
    {/if}
  </p>

  <p class="vh" aria-live="polite">{statusText}</p>
</div>

<style>
  .fr {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .fr-stage {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 262px;
    overflow: hidden;
  }

  .fr-bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 46px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .fr-title {
    margin: 0;
    padding: 2px 4px;
    margin-left: -4px;
    border-radius: var(--r-chip);
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .fr-bar-note {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
  }

  .fr-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .fr-row {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 54px;
    padding: 0 var(--s-2) 0 14px;
  }

  .fr-row + .fr-row {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .fr-icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: var(--r-chip);
    background: var(--ui-accent-strong);
    color: var(--ui-accent-ink);
  }

  .fr-icon svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linejoin: round;
  }

  .fr-text {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 0;
  }

  .fr-name,
  .fr-meta {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .fr-name {
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .fr-meta {
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    line-height: 1.2;
  }

  .fr-edit {
    flex: none;
    touch-action: manipulation;
  }

  .fr-empty {
    flex: 1;
    display: grid;
    place-items: center;
    color: var(--ui-muted);
  }

  .fr-scrim {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: grid;
    place-items: center;
    padding: 10px;
    background: rgba(16, 24, 23, 0.46);
    animation: fr-fade var(--t-quick) ease both;
  }

  .fr-dialog {
    width: min(100%, 300px);
    padding: 14px;
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    animation: fr-rise var(--t-settle) var(--ease-settle) both;
  }

  .fr-dialog:focus {
    outline: none;
  }

  .fr-form {
    display: grid;
  }

  .fr-dialog-title {
    overflow: hidden;
    font-weight: 600;
    letter-spacing: -0.016em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .fr-label {
    margin: 10px 0 6px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 500;
  }

  .fr-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--s-2);
    margin-top: 14px;
  }

  .fr-actions .ui-btn {
    padding: 0 12px;
  }

  .fr-delete {
    margin-right: auto;
    color: var(--ui-error);
  }

  .fr-meter {
    min-width: 0;
  }

  .fr-where {
    min-width: 0;
    overflow: hidden;
    color: var(--ui-ink);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .fr-where.is-lost {
    color: var(--ui-error);
  }

  /* Show focus: mark the focused element however it got focus. Browsers draw no ring after a mouse click. */
  .fr.is-marking :focus {
    outline: 3px solid var(--ui-accent-vivid);
    outline-offset: 3px;
  }

  @keyframes fr-fade {
    from {
      opacity: 0;
    }
  }

  @keyframes fr-rise {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .fr-scrim,
    .fr-dialog {
      animation: none;
    }
  }
</style>
