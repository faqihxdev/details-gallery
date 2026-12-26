<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { MESSAGES, type Message, type Pointer } from './mail';

  interface Props {
    /** Without shows a row's buttons only under the mouse; With also on focus and on touch. */
    reachable: boolean;
    pointer: Pointer;
  }

  let { reachable, pointer }: Props = $props();

  const uid = $props.id();
  const openId = (m: Message) => `ah-${uid}-open-${m.id}`;

  let messages = $state<Message[]>(MESSAGES.map((m) => ({ ...m })));
  let result = $state<{ text: string; tone?: 'hit' | 'miss' } | null>(null);
  let spoken = $state('');
  let emptyEl: HTMLParagraphElement | undefined = $state();

  // A new way of pointing starts the result line over, so it never reports the old one.
  $effect.pre(() => {
    void pointer;
    result = null;
  });

  const PIN = 'M6 2.5h4M7 2.5v4L4.5 9.5h7L9 6.5v-4M8 9.5v4';
  const BIN = 'M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M6.9 7v3.8M9.1 7v3.8';

  /** Whether the row's buttons can be seen now, by the same rules the styles below follow. */
  function shown(button: HTMLElement): boolean {
    const row = button.closest('.ah-row');
    if (!row) return true;
    if (pointer === 'mouse' && row.matches(':hover')) return true;
    if (!reachable) return false;
    return pointer === 'touch' || row.matches(':focus-within') || matchMedia('(hover: none)').matches;
  }

  function say(text: string, tone?: 'hit' | 'miss', speak = true) {
    result = { text, tone };
    if (speak) {
      spoken = '';
      void tick().then(() => (spoken = text));
    }
  }

  function outcome(done: string, button: HTMLElement) {
    if (!shown(button)) say(`${done} with a button you could not see.`, 'miss');
    else say(`${done}.`, reachable ? 'hit' : undefined);
  }

  function open(m: Message) {
    m.unread = false;
    if (!reachable && pointer === 'touch') {
      say(`Opened ${m.first}’s message. Its Pin and Delete never showed.`, 'miss');
    } else {
      say(`Opened ${m.first}’s message.`);
    }
  }

  function pin(m: Message, event: MouseEvent) {
    const button = event.currentTarget as HTMLElement;
    m.pinned = !m.pinned;
    playTactile(button, m.pinned ? 'check-on' : 'check-off');
    outcome(`${m.pinned ? 'Pinned' : 'Unpinned'} ${m.first}’s message`, button);
  }

  async function remove(m: Message, event: MouseEvent) {
    const button = event.currentTarget as HTMLElement;
    // A mouse click focuses the button too; only a key press should carry focus on.
    const fromKeyboard = event.detail === 0 || button.matches(':focus-visible');
    const wasShown = shown(button);
    const index = messages.indexOf(m);
    playTactile(button, 'press');
    messages = messages.filter((x) => x !== m);
    if (!wasShown) say(`Deleted ${m.first}’s message with a button you could not see.`, 'miss');
    else say(`Deleted ${m.first}’s message.`, reachable ? 'hit' : undefined);
    await tick();
    if (!fromKeyboard) return;
    const next = messages[index] ?? messages[index - 1];
    if (next) document.getElementById(openId(next))?.focus();
    else emptyEl?.focus();
  }

  /** Tab onto a row's button: say whether the person can see where they are. */
  function onFocusIn(event: FocusEvent) {
    const button = event.target as HTMLElement;
    if (!button.matches('.ah-act:focus-visible')) return;
    const where = `${button.dataset.name} on ${button.dataset.first}’s message`;
    if (!shown(button)) say(`Tab moved to ${where}, out of sight.`, 'miss', false);
    else if (reachable) say(`Tab moved to ${where}, shown with its row.`, 'hit', false);
    else say(`Tab moved to ${where}, in sight only while the mouse stays on its row.`, undefined, false);
  }
</script>

<div class="ah-root" class:is-with={reachable} data-pointer={pointer}>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <ul class="ah-list ui-well" aria-label="Inbox" onfocusin={onFocusIn}>
    {#each messages as m (m.id)}
      <li class="ah-row" class:is-unread={m.unread}>
        <button type="button" class="ah-open ui-row-focus" id={openId(m)} onclick={() => open(m)}>
          {#if m.unread}<i class="ah-dot" aria-hidden="true"></i>{/if}
          <span class="ah-from">
            {#if m.unread}<span class="vh">Unread, </span>{/if}
            {m.from}
            {#if m.pinned}
              <svg class="ah-pinned" viewBox="0 0 16 16" aria-hidden="true"><path d={PIN} /></svg>
              <span class="vh">, pinned</span>
            {/if}
          </span>
          <span class="ah-subject">{m.subject}</span>
        </button>
        <span class="ah-actions">
          <button
            type="button"
            class="ah-act"
            data-name="Pin"
            data-first={m.first}
            aria-label={`Pin ${m.first}’s message`}
            aria-pressed={m.pinned}
            onclick={(e) => pin(m, e)}
          >
            <span class="ui-btn ui-btn-icon ah-face" aria-hidden="true">
              <svg viewBox="0 0 16 16"><path d={PIN} /></svg>
            </span>
          </button>
          <button
            type="button"
            class="ah-act ah-delete"
            data-name="Delete"
            data-first={m.first}
            aria-label={`Delete ${m.first}’s message`}
            onclick={(e) => remove(m, e)}
          >
            <span class="ui-btn ui-btn-icon ah-face" aria-hidden="true">
              <svg viewBox="0 0 16 16"><path d={BIN} /></svg>
            </span>
          </button>
        </span>
      </li>
    {/each}
  </ul>

  {#if messages.length === 0}
    <p class="ah-empty" tabindex="-1" bind:this={emptyEl}>No messages left. Reset both to bring them back.</p>
  {/if}
</div>

<p class="ui-hint" class:is-hit={result?.tone === 'hit'} class:is-miss={result?.tone === 'miss'}>
  {#if result}
    {result.text}
  {:else if pointer === 'touch'}
    Tap to pin or delete a message.
  {:else}
    <span class="ui-hint-pointer">Press Tab to reach a message’s buttons, or point at the message.</span>
    <span class="ui-hint-touch">Tap to pin or delete a message.</span>
  {/if}
</p>
<p class="vh" role="status">{spoken}</p>

<style>
  .ah-root {
    position: relative;
    flex: 1 1 auto;
    min-height: calc(var(--row-h) * 5);
    --row-h: 60px;
  }

  /* A neutral touch ring stands in for the finger when the visitor points with a mouse. */
  .ah-root[data-pointer="touch"],
  .ah-root[data-pointer="touch"] :global(*) {
    cursor:
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='34' height='34' viewBox='0 0 34 34'%3E%3Ccircle cx='17' cy='17' r='15' fill='rgba(23,25,28,0.16)' stroke='rgba(23,25,28,0.55)'/%3E%3C/svg%3E")
        17 17,
      pointer;
  }

  .ah-list {
    position: relative;
    margin: 0;
    padding: 0;
    overflow: hidden;
    list-style: none;
  }

  .ah-list::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px var(--ui-line);
    pointer-events: none;
  }

  .ah-row {
    --row-bg: var(--ui-sunken);
    position: relative;
    height: var(--row-h);
    background: var(--row-bg);
  }

  .ah-row + .ah-row {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  [data-pointer="mouse"] .ah-row:hover {
    --row-bg: color-mix(in srgb, var(--ui-ink) 4%, var(--ui-sunken));
  }

  .is-with .ah-row:has(:focus-visible) {
    --row-bg: color-mix(in srgb, var(--ui-ink) 4%, var(--ui-sunken));
  }

  .ah-open {
    position: relative;
    display: grid;
    align-content: center;
    gap: 1px;
    width: 100%;
    height: 100%;
    padding: 0 14px 0 16px;
    border: 0;
    background: transparent;
    color: var(--ui-ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .ah-row:first-child .ah-open {
    border-top-left-radius: var(--r-well);
    border-top-right-radius: var(--r-well);
  }

  .ah-row:last-child .ah-open {
    border-bottom-left-radius: var(--r-well);
    border-bottom-right-radius: var(--r-well);
  }

  .ah-from,
  .ah-subject {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .ah-from {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .is-unread .ah-from {
    font-weight: 700;
  }

  .ah-dot {
    position: absolute;
    left: 4px;
    top: 17.5px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--ui-ink);
  }

  .ah-pinned {
    flex: none;
    width: 13px;
    height: 13px;
    fill: none;
    stroke: var(--ui-accent-ink);
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .ah-subject {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.3;
  }

  /* The buttons sit over the end of the row on its own colour, as most inboxes draw them. */
  .ah-actions {
    position: absolute;
    top: 4px;
    right: 4px;
    bottom: 4px;
    display: flex;
    align-items: center;
    padding-left: 4px;
    background: var(--row-bg);
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--t-quick) ease;
  }

  [data-pointer="mouse"] .ah-row:hover .ah-actions,
  .is-with .ah-row:focus-within .ah-actions,
  .is-with[data-pointer="touch"] .ah-actions {
    opacity: 1;
    pointer-events: auto;
  }

  /* A real touch screen has no hover, so With shows the buttons all the time there. */
  @media (hover: none) {
    .is-with .ah-actions {
      opacity: 1;
      pointer-events: auto;
    }
  }

  /* Where the buttons always show, the subject stops short of them. */
  .is-with[data-pointer="touch"] .ah-open {
    padding-right: 96px;
  }

  @media (hover: none) {
    .is-with .ah-open {
      padding-right: 96px;
    }
  }

  .ah-act {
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

  .ah-face {
    width: 34px;
    min-height: 34px;
    color: inherit;
    pointer-events: none;
  }

  .ah-act:focus-visible {
    outline: none;
  }

  .ah-act:focus-visible .ah-face {
    outline: 2px solid var(--ui-focus);
    outline-offset: 2px;
    color: var(--ui-ink);
  }

  .ah-act[aria-pressed="true"] .ah-face {
    background: var(--ui-accent-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
    color: var(--ui-accent-ink);
  }

  @media (hover: hover) and (pointer: fine) {
    [data-pointer="mouse"] .ah-act:hover .ah-face {
      color: var(--ui-ink);
    }

    [data-pointer="mouse"] .ah-delete:hover .ah-face {
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-error) 45%, transparent);
      color: var(--ui-error);
    }
  }

  .ah-act:active .ah-face {
    transform: scale(0.92);
    transition: transform var(--t-press) var(--ease-press);
  }

  .ah-empty {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 0 16px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    text-align: center;
  }

  @media (prefers-reduced-motion: reduce) {
    .ah-actions {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .ah-row + .ah-row {
      border-top: 1px solid CanvasText;
    }

    .ah-act[aria-pressed='true'] .ah-face {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
      color: HighlightText;
    }
  }
</style>
