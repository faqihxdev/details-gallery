<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { BLANK, CALENDARS, EVENTS, FILLED, type DayEvent, type Draft, type Mode, type Outcome } from './day';

  interface Props {
    mode: Mode;
    showState?: boolean;
  }

  let { mode, showState = false }: Props = $props();

  // A card keeps its mode for its whole life; Reset both mounts a new one.
  // svelte-ignore state_referenced_locally
  const layered = mode === 'top';
  const uid = layered ? 'le-with' : 'le-without';

  let rootEl: HTMLDivElement | undefined = $state();
  let stageEl: HTMLDivElement | undefined = $state();
  let newEl: HTMLButtonElement | undefined = $state();
  let titleEl: HTMLInputElement | undefined = $state();
  let calendarEl: HTMLButtonElement | undefined = $state();
  let menuEl: HTMLDivElement | undefined = $state();
  let shadeEl: HTMLDivElement | undefined = $state();

  let events = $state<DayEvent[]>(EVENTS.map((event) => ({ ...event })));
  let draft = $state<Draft>({ ...FILLED });
  let dialogOpen = $state(true);
  let menuOpen = $state(false);
  let presses = $state(0);
  let settled = $state(0);
  let outcome = $state<Outcome | null>(null);
  let statusText = $state('');
  let keyDown = $state(false);
  let keyTimer: ReturnType<typeof setTimeout> | undefined;

  /** Whether the last press was on this card, so Escape still finds it when nothing in it has focus. */
  let inUse = false;

  const topLayer = $derived(menuOpen ? 'Menu' : dialogOpen ? 'Dialog' : 'None');

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } | null => {
    if (!outcome) return null;
    switch (outcome.kind) {
      case 'both':
        return { text: 'One Escape closed the menu and the dialog, and the event you were making is gone.', tone: 'miss' };
      case 'menu':
        return { text: 'Escape closed the menu. The dialog is still open, and one more Escape closes it.', tone: 'hit' };
      case 'dialog':
        return { text: 'Escape closed the dialog, the only layer open.' };
      case 'nothing':
        return { text: 'No dialog was open here, so Escape closed nothing. Press New event.' };
      case 'cancelled':
        return { text: 'Cancel closed the dialog.' };
      case 'picked':
        return { text: `Picked ${outcome.calendar}. Open Calendar again, then press Escape.` };
      case 'saved':
        return { text: `Saved ${outcome.title}.` };
    }
  });

  function sound(voice: Parameters<typeof playTactile>[1], gain?: number) {
    if (stageEl) playTactile(stageEl, voice, gain);
  }

  async function openDialog() {
    draft = { ...BLANK };
    dialogOpen = true;
    outcome = null;
    statusText = '';
    await tick();
    titleEl?.focus({ preventScroll: true });
    sound('panel-open', 0.45);
  }

  async function closeDialog() {
    menuOpen = false;
    dialogOpen = false;
    await tick();
    newEl?.focus({ preventScroll: true });
  }

  async function openMenu() {
    menuOpen = true;
    outcome = null;
    statusText = '';
    await tick();
    focusItem(CALENDARS.indexOf(draft.calendar));
    sound('panel-open', 0.35);
  }

  function closeMenu(refocus = true) {
    menuOpen = false;
    if (refocus) calendarEl?.focus({ preventScroll: true });
  }

  function focusItem(index: number) {
    const items = menuEl?.querySelectorAll<HTMLElement>('[role="menuitemradio"]');
    items?.[(index + CALENDARS.length) % CALENDARS.length]?.focus({ preventScroll: true });
  }

  function pick(calendar: string) {
    draft.calendar = calendar;
    outcome = { kind: 'picked', calendar };
    closeMenu();
    sound('select', 0.5);
  }

  /** The detail: With closes the top layer and stops there, Without closes every layer that is open. */
  async function escape() {
    dip();
    if (!dialogOpen) {
      outcome = { kind: 'nothing' };
      statusText = 'No dialog was open here.';
      return;
    }
    presses += 1;
    const hadMenu = menuOpen;
    if (hadMenu) settled += 1;
    if (hadMenu && layered) {
      outcome = { kind: 'menu' };
      statusText = 'Escape closed the menu. The dialog is still open.';
      closeMenu();
      sound('panel-close', 0.45);
      return;
    }
    outcome = { kind: hadMenu ? 'both' : 'dialog' };
    statusText = hadMenu ? 'One Escape closed the menu and the dialog.' : 'Escape closed the dialog.';
    await closeDialog();
    sound(hadMenu ? 'miss' : 'panel-close', 0.5);
  }

  function dip() {
    keyDown = true;
    clearTimeout(keyTimer);
    keyTimer = setTimeout(() => (keyDown = false), 140);
  }

  async function cancel() {
    outcome = { kind: 'cancelled' };
    statusText = '';
    await closeDialog();
    sound('panel-close', 0.45);
  }

  async function save(e: SubmitEvent) {
    e.preventDefault();
    const title = draft.title.trim();
    if (!title) {
      titleEl?.focus();
      return;
    }
    events = [...events, { id: events.length + 1, title, time: draft.time.trim() || 'All day' }];
    outcome = { kind: 'saved', title };
    statusText = `Saved ${title}.`;
    await closeDialog();
    sound('panel-close', 0.45);
  }

  const cardEl = () => rootEl?.closest('.pm-pair-card');

  function onDocumentKeydown(e: KeyboardEvent) {
    // Escape while an input method is composing belongs to the input method.
    if (e.key !== 'Escape' || e.isComposing || e.keyCode === 229) return;
    const card = cardEl();
    if (!card || !(e.target instanceof Node)) return;
    // A click on plain text leaves focus on whatever holds the card, such as the page.
    const here = card.contains(e.target);
    if (!here && !(inUse && e.target.contains(card))) return;
    if (!dialogOpen) {
      // Nothing here to close, so the key also goes on to the page.
      if (here && !e.repeat) void escape();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    // A held key would go on to close the dialog, which is not what the first press meant.
    if (!e.repeat) void escape();
  }

  function onDocumentPointerDown(e: PointerEvent) {
    const target = e.target as Node;
    inUse = cardEl()?.contains(target) ?? false;
    if (!menuOpen || !stageEl?.contains(target) || menuEl?.contains(target) || calendarEl?.contains(target)) return;
    // The shade takes no focus, so a press there sends it back to Calendar.
    closeMenu(target === shadeEl);
  }

  function onMenuKeydown(e: KeyboardEvent) {
    const at = CALENDARS.indexOf((e.target as HTMLElement).dataset.calendar ?? '');
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: CALENDARS.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      focusItem(to);
    } else if (e.key === 'Tab') {
      // Back to the button first, so the browser moves on from there.
      closeMenu();
    }
  }

  function onCalendarKeydown(e: KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    if (!menuOpen) void openMenu();
  }

  // Opening and closing move focus to another button, which a held Enter would press in turn.
  function onStageKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && e.repeat) e.preventDefault();
  }

  function keepFocus(e: MouseEvent) {
    if (e.target === e.currentTarget) e.preventDefault();
  }

  onDestroy(() => clearTimeout(keyTimer));
</script>

<svelte:document onkeydowncapture={onDocumentKeydown} onpointerdown={onDocumentPointerDown} />

<div class="le" class:is-marking={layered && showState} bind:this={rootEl}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="le-stage ui-well" bind:this={stageEl} onkeydowncapture={onStageKeydown}>
    <div class="le-page" inert={dialogOpen}>
      <div class="le-bar">
        <h2 class="le-day" id={`${uid}-day`}>Friday</h2>
        <button type="button" class="ui-btn ui-btn-sm" aria-haspopup="dialog" bind:this={newEl} onclick={openDialog}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9" /></svg>
          New event
        </button>
      </div>
      <ul class="le-events" aria-labelledby={`${uid}-day`}>
        {#each events as event (event.id)}
          <li class="le-event">
            <span class="le-event-title">{event.title}</span>
            <span class="le-event-time">{event.time}</span>
          </li>
        {/each}
      </ul>
    </div>

    {#if dialogOpen}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="le-shade" bind:this={shadeEl} onmousedown={keepFocus}>
        <div
          class="le-dialog"
          class:is-top={!menuOpen}
          role="dialog"
          aria-labelledby={`${uid}-title`}
          tabindex="-1"
        >
          <form onsubmit={save}>
            <p class="le-dialog-title" id={`${uid}-title`}>New event</p>
            <div class="le-fields">
              <label class="le-label" for={`${uid}-name`}>Title</label>
              <input
                class="ui-field le-field"
                id={`${uid}-name`}
                type="text"
                placeholder="Add a title"
                autocomplete="off"
                enterkeyhint="done"
                bind:this={titleEl}
                bind:value={draft.title}
              />

              <span class="le-label" id={`${uid}-calendar`}>Calendar</span>
              <div class="le-pick">
                <button
                  type="button"
                  class="ui-field le-field le-calendar"
                  id={`${uid}-calendar-btn`}
                  aria-labelledby={`${uid}-calendar ${uid}-calendar-btn`}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-controls={menuOpen ? `${uid}-menu` : undefined}
                  bind:this={calendarEl}
                  onkeydown={onCalendarKeydown}
                  onclick={() => (menuOpen ? closeMenu() : openMenu())}
                >
                  {draft.calendar}
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6.25 8 10.25l4-4" /></svg>
                </button>
                {#if menuOpen}
                  <div
                    class="le-menu is-top"
                    id={`${uid}-menu`}
                    role="menu"
                    tabindex="-1"
                    aria-labelledby={`${uid}-calendar`}
                    bind:this={menuEl}
                    onkeydown={onMenuKeydown}
                  >
                    {#each CALENDARS as calendar (calendar)}
                      <button
                        type="button"
                        class="le-item"
                        role="menuitemradio"
                        tabindex="-1"
                        aria-checked={calendar === draft.calendar}
                        data-calendar={calendar}
                        onclick={() => pick(calendar)}
                      >
                        {calendar}
                        {#if calendar === draft.calendar}
                          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4 6.6 11.5 12.5 4.8" /></svg>
                        {/if}
                      </button>
                    {/each}
                  </div>
                {/if}
              </div>

              <label class="le-label" for={`${uid}-time`}>Time</label>
              <input
                class="ui-field le-field"
                id={`${uid}-time`}
                type="text"
                placeholder="Add a time"
                autocomplete="off"
                enterkeyhint="done"
                bind:value={draft.time}
              />
            </div>
            <div class="le-actions">
              <button type="button" class="ui-btn ui-btn-sm" onclick={cancel}>Cancel</button>
              <button type="submit" class="ui-btn ui-btn-sm ui-btn-primary">Save event</button>
            </div>
          </form>
        </div>
      </div>
    {/if}
  </div>

  <div class="le-keyrow">
    <button
      type="button"
      class="ui-btn ui-btn-sm le-esc"
      class:is-down={keyDown}
      aria-label="Esc key"
      onmousedown={(e) => e.preventDefault()}
      onclick={escape}
    >
      Esc
    </button>
    {#if layered}
      <div class="ui-meter le-meter" class:is-off={!showState}>
        <span class="ui-meter-dot" class:is-lit={dialogOpen}></span>
        <span class="ui-meter-label">Top layer</span>
        <span class="le-top">{topLayer}</span>
      </div>
    {/if}
  </div>

  <p class="ui-stats">
    <span class="ui-stat">Escapes <span class="ui-count">{presses}</span></span>
    <span class="ui-stat">
      {layered ? 'Dialog kept' : 'Dialog lost'}
      <span class="ui-count" class:is-ok={layered && settled > 0} class:is-error={!layered && settled > 0}>{settled}</span>
    </span>
  </p>

  <p
    class="ui-hint"
    class:is-hit={hint?.tone === 'hit'}
    class:is-miss={hint?.tone === 'miss'}
    aria-hidden={statusText ? 'true' : undefined}
  >
    {#if hint}
      <span>{hint.text}</span>
    {:else if menuOpen}
      <span class="ui-hint-pointer">Press Escape to leave it on {draft.calendar}.</span>
      <span class="ui-hint-touch">Tap Esc to leave it on {draft.calendar}.</span>
    {:else if dialogOpen}
      <span class="ui-hint-pointer">Open Calendar, then press Escape to close its menu.</span>
      <span class="ui-hint-touch">Open Calendar, then tap Esc to close its menu.</span>
    {/if}
  </p>

  <p class="vh" aria-live="polite">{statusText}</p>
</div>

<style>
  .le {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .le-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 294px;
    overflow: hidden;
  }

  .le-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 54px;
    padding: 0 var(--s-2) 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .le-day {
    margin: 0;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .le-events {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .le-event {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 48px;
    padding: 0 14px;
  }

  .le-event + .le-event {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .le-event-title {
    min-width: 0;
    overflow: hidden;
    font-weight: 500;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .le-event-time {
    flex: none;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
  }

  .le-shade {
    position: absolute;
    inset: 0;
    z-index: 1;
    display: grid;
    /* Near the top, so the open menu has room below it. */
    place-items: start center;
    padding: 8px 10px;
    background: rgba(16, 24, 23, 0.46);
    animation: le-fade var(--t-quick) ease both;
  }

  .le-dialog {
    width: min(100%, 300px);
    padding: 12px 14px 14px;
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    animation: le-rise var(--t-settle) var(--ease-settle) both;
  }

  .le-dialog:focus,
  .le-menu:focus {
    outline: none;
  }

  .le-dialog-title {
    font-weight: 600;
    letter-spacing: -0.016em;
  }

  .le-fields {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    gap: 4px var(--s-3);
    margin-top: 4px;
  }

  .le-label {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-weight: 500;
  }

  .le-field {
    height: 44px;
    padding: 0 12px;
  }

  .le-field::placeholder {
    color: var(--ui-muted);
  }

  .le-pick {
    position: relative;
  }

  .le-calendar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: var(--ui-ink);
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }

  .le-calendar svg,
  .le-item svg {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.65;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .le-menu {
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    right: 0;
    z-index: 2;
    padding: 4px;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    animation: le-settle var(--t-settle) var(--ease-settle) both;
  }

  .le-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    height: 44px;
    padding: 0 8px;
    border: 0;
    border-radius: var(--r-chip);
    background: none;
    color: var(--ui-ink);
    font: inherit;
    font-size: 1rem;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }

  .le-item[aria-checked='true'] {
    color: var(--ui-accent-ink);
    font-weight: 600;
  }

  .le-item:focus {
    background: var(--ui-accent-soft);
  }

  @media (hover: hover) {
    .le-item:hover {
      background: var(--ui-accent-soft);
    }
  }

  .pm-window .le-item:focus-visible {
    outline-offset: -2px;
  }

  /* Show the top layer: a dashed line round the layer the next Escape closes. */
  .is-marking .is-top {
    outline: 1.5px dashed var(--ui-accent);
    outline-offset: 3px;
  }

  .le-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--s-2);
    margin-top: 12px;
  }

  .le-actions .ui-btn {
    padding: 0 12px;
  }

  .le-keyrow {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    min-height: 40px;
  }

  .le-esc {
    flex: none;
    min-width: 56px;
    font-family: var(--font-mono);
    font-weight: 500;
    touch-action: manipulation;
  }

  .le-esc.is-down {
    background: var(--ui-accent-strong);
    transform: translateY(1px);
  }

  .le-meter {
    flex: 1 1 auto;
    min-width: 0;
  }

  .le-top {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  @keyframes le-fade {
    from {
      opacity: 0;
    }
  }

  @keyframes le-rise {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
  }

  @keyframes le-settle {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .le-shade,
    .le-dialog,
    .le-menu {
      animation: none;
    }

    .le-esc.is-down {
      transform: none;
    }
  }
</style>
