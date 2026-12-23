<script lang="ts">
  import { onDestroy } from 'svelte';
  import { flip } from 'svelte/animate';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { INBOX, REPLY, anyPress, isTyping, safePress, type Action } from './shortcuts';

  interface Props {
    mode: 'any' | 'safe';
    /** Single-key shortcuts are on, as a setting in a real app would have it. */
    shortcuts: boolean;
    showState?: boolean;
    /** Called when the visitor steps in, which stops the tray if it is typing. */
    ontakeover?: () => void;
  }

  let { mode, shortcuts, showState = false, ontakeover }: Props = $props();

  const safe = $derived(mode === 'safe');
  const id = $derived(`tss-${mode}`);

  let inputEl: HTMLInputElement | undefined = $state();
  let listEl: HTMLUListElement | undefined = $state();
  let messages = $state(INBOX.map((m) => ({ ...m })));
  let at = $state(0);
  let value = $state('');
  let place = $state<'reply' | 'inbox' | 'app' | null>(null);
  let driven = $state(false);
  let lit = $state<Action | null>(null);
  let said = $state('');

  /** What letters typed into the reply did, and how many of them were left alone. */
  let typed = $state({ archive: 0, star: 0, unstar: 0, spared: 0 });
  /** The last thing done on purpose. Null once typing is the latest thing that happened. */
  let deed = $state<{ text: string; tone?: 'hit' | 'miss' } | null>(null);

  let litTimer = 0;
  let sayTimer = 0;

  const current = $derived(messages.at(at));
  const fired = $derived(typed.archive + typed.star + typed.unstar);
  const typing = $derived(driven || place === 'reply');

  const typedResult = $derived.by((): { text: string; tone?: 'hit' | 'miss' } | null => {
    if (fired) {
      const counts: [string, number][] = [['archived', typed.archive], ['starred', typed.star], ['unstarred', typed.unstar]];
      const parts = counts
        .filter(([, n]) => n > 0)
        .map(([did, n], i) => `${did} ${n}${i > 0 ? '' : n === 1 ? ' message' : ' messages'}`);
      const last = parts.pop();
      return { text: `Typing the reply ${parts.length ? `${parts.join(', ')} and ${last}` : last}.`, tone: 'miss' };
    }
    if (typed.spared) return { text: 'Typed the reply, and the inbox stayed as it was.', tone: 'hit' };
    return null;
  });
  const hint = $derived(deed ?? typedResult);

  /** Said after a pause, so typing is not interrupted. Quiet while the tray types: it reads out both cards. */
  function sayLater(text: string, wait = 60) {
    clearTimeout(sayTimer);
    if (driven) return;
    said = '';
    sayTimer = window.setTimeout(() => (said = text), wait);
  }

  function light(action: Action) {
    clearTimeout(litTimer);
    lit = action;
    litTimer = window.setTimeout(() => (lit = null), 170);
  }

  function act(action: Action, fromTyping: boolean) {
    const message = messages.at(at);
    if (!message) return;
    light(action);
    let text: string;
    if (action === 'archive') {
      messages.splice(at, 1);
      at = Math.max(0, Math.min(at, messages.length - 1));
      if (fromTyping) typed.archive += 1;
      text = `Archived the message from ${message.from}.`;
      if (listEl) playTactile(listEl, 'drop', 0.6);
    } else {
      message.starred = !message.starred;
      if (fromTyping) typed[message.starred ? 'star' : 'unstar'] += 1;
      text = `${message.starred ? 'Starred' : 'Unstarred'} the message from ${message.from}.`;
      if (listEl) playTactile(listEl, message.starred ? 'like-on' : 'like-off', 0.6);
    }
    if (fromTyping) {
      deed = null;
      sayLater(typedResult?.text ?? '', 700);
    } else {
      deed = { text };
      sayLater(text);
    }
  }

  function onKeydown(e: KeyboardEvent) {
    // The tray's keys are for this window, not for the page around it.
    if (e.isTrusted) ontakeover?.();
    else e.stopPropagation();
    if (!shortcuts) return;
    const plain = !e.ctrlKey && !e.altKey && !e.metaKey;
    const intoReply = isTyping(e) && plain;
    const pressed = anyPress(e);
    const action = safe ? safePress(e) : pressed;
    if (action) act(action, intoReply);
    else if (pressed && intoReply) {
      typed.spared += 1;
      deed = null;
      if (typedResult) sayLater(typedResult.text, 700);
    }
  }

  function onListKeydown(e: KeyboardEvent) {
    const last = messages.length - 1;
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: last }[e.key];
    if (to === undefined || last < 0) return;
    e.preventDefault();
    at = Math.max(0, Math.min(to, last));
  }

  function send(e: SubmitEvent) {
    e.preventDefault();
    if (!value.trim()) {
      deed = { text: 'Nothing sent, since the reply was empty.' };
    } else if (!current) {
      deed = { text: 'Nothing sent. The message being answered was archived.', tone: 'miss' };
    } else {
      deed = { text: `Sent the reply to ${current.from}.` };
      value = '';
      typed = { archive: 0, star: 0, unstar: 0, spared: 0 };
    }
    sayLater(deed.text);
    inputEl?.focus();
  }

  function onFocusin(e: FocusEvent) {
    ontakeover?.();
    place = e.target === inputEl ? 'reply' : e.target === listEl ? 'inbox' : 'app';
  }

  function onFocusout(e: FocusEvent) {
    if (!(e.relatedTarget instanceof Node && (e.currentTarget as Element).contains(e.relatedTarget))) place = null;
  }

  /** One key from the tray, sent through the same listener as a real one. */
  export function press(key: string) {
    driven = true;
    inputEl?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    value += key;
  }

  export function release() {
    driven = false;
  }

  export const result = (): string => typedResult?.text ?? 'Shortcuts are off, so the letters were only text.';

  export function clear() {
    clearTimeout(litTimer);
    clearTimeout(sayTimer);
    messages = INBOX.map((m) => ({ ...m }));
    at = 0;
    value = '';
    driven = false;
    lit = null;
    said = '';
    typed = { archive: 0, star: 0, unstar: 0, spared: 0 };
    deed = null;
  }

  onDestroy(() => {
    clearTimeout(litTimer);
    clearTimeout(sayTimer);
  });
</script>

{#snippet command(action: Action, label: string, key: string)}
  <button
    type="button"
    class="ui-btn ui-btn-sm command"
    class:is-lit={lit === action}
    aria-keyshortcuts={shortcuts ? key : undefined}
    aria-disabled={!current}
    onclick={() => act(action, false)}
  >
    {label}
    <kbd class:is-off={!shortcuts} aria-hidden="true">{key}</kbd>
  </button>
{/snippet}

<!-- The listener sits on the app's own window, so the demo never hears keys meant for the page. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex -->
<div
  class="mail"
  role="group"
  aria-label="Mail"
  tabindex="-1"
  onkeydown={onKeydown}
  onfocusin={onFocusin}
  onfocusout={onFocusout}
  onpointerdown={() => ontakeover?.()}
>
  <div class="head">
    <span class="ui-label" id="{id}-inbox">Inbox</span>
    {@render command('archive', 'Archive', 'E')}
    {@render command('star', 'Star', 'S')}
  </div>

  <ul
    class="list ui-well"
    style:--rows={INBOX.length}
    role="listbox"
    tabindex="0"
    aria-labelledby="{id}-inbox"
    aria-activedescendant={current ? `${id}-${current.id}` : undefined}
    bind:this={listEl}
    onkeydown={onListKeydown}
  >
    {#each messages as message, i (message.id)}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <li
        class="row"
        class:is-current={i === at}
        id="{id}-{message.id}"
        role="option"
        aria-selected={i === at}
        onclick={() => (at = i)}
        animate:flip={{ duration: prefersReducedMotion.current ? 0 : 200 }}
      >
        <svg class="star" class:is-on={message.starred} viewBox="0 0 16 16" aria-hidden="true">
          <path d="m8 2 1.8 3.8 4.1.5-3 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1-3-2.9 4.1-.5Z" />
        </svg>
        <span class="from">{message.from}</span>
        <span class="subject">{message.subject}</span>
        {#if message.starred}<span class="vh">Starred</span>{/if}
      </li>
    {:else}
      <li class="empty" role="presentation">No messages left.</li>
    {/each}
  </ul>

  <form class="reply" novalidate onsubmit={send}>
    <label class="vh" for="{id}-reply">{current ? `Reply to ${current.from}` : 'Reply'}</label>
    <input
      class="ui-field"
      class:is-driven={driven}
      id="{id}-reply"
      type="text"
      autocomplete="off"
      enterkeyhint="send"
      placeholder={current ? `Reply to ${current.from}` : 'Reply'}
      bind:value
      bind:this={inputEl}
    />
    <button type="submit" class="ui-btn ui-btn-primary send" aria-label="Send">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3.5M3.8 7.6 8 3.4l4.2 4.2" /></svg>
    </button>
  </form>
</div>

{#if safe}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={typing || place !== null}></span>
    <span class="ui-meter-label">{typing ? 'In the reply' : place === 'inbox' ? 'In the inbox' : place ? 'Outside the reply' : 'Not in this window'}</span>
    <span class="spacer"></span>
    <span class="ui-meter-note">E and S</span>
    <span class="ui-meter-value">{typing ? 'type' : place && shortcuts ? 'archive, star' : 'do nothing'}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">In the inbox <span class="ui-count">{messages.length}</span></span>
  <span class="ui-stat">
    Fired while typing
    <span class="ui-count" class:is-error={fired > 0} class:is-ok={fired === 0 && typed.spared > 0}>{fired}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint?.tone === 'hit'} class:is-miss={hint?.tone === 'miss'}>
  {#if hint}
    {hint.text}
  {:else if !shortcuts}
    Type in the reply. E and S are only letters now.
  {:else}
    <span class="ui-hint-pointer">Type “{REPLY}” in the reply.</span>
    <span class="ui-hint-touch">Tap Type it for me.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .mail {
    flex: none;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--s-2);
  }

  .head {
    display: flex;
    align-items: center;
    gap: var(--s-2);
  }

  .head .ui-label {
    margin-right: auto;
  }

  .command {
    gap: 7px;
    padding: 0 8px 0 11px;
  }

  .command[aria-disabled='true'],
  .command[aria-disabled='true'] kbd {
    color: var(--ui-muted);
  }

  .command[aria-disabled='true'] {
    background: none;
    box-shadow: inset 0 0 0 1px var(--ui-line);
    cursor: default;
    transform: none;
  }

  .command.is-lit {
    background: var(--ui-accent-strong);
    transition-duration: 0ms;
  }

  kbd {
    min-width: 22px;
    padding: 2px 5px;
    border-radius: var(--r-chip);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-ink);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    font-weight: 500;
    line-height: 1.4;
    text-align: center;
  }

  kbd.is-off {
    color: var(--ui-muted);
    text-decoration: line-through;
  }

  /* The list keeps its full height, so the reply stays put as messages leave. */
  .list {
    height: calc(var(--rows) * 44px);
    overflow: hidden;
  }

  .row {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    height: 44px;
    padding: 0 var(--s-3);
    border-radius: var(--r-well);
    font-size: var(--fs-small);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .row.is-current {
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
  }

  .star {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: var(--ui-muted);
    stroke-width: 1.3;
    stroke-linejoin: round;
  }

  .star.is-on {
    fill: var(--ui-accent-vivid);
    stroke: var(--ui-accent-vivid);
  }

  .from {
    flex: none;
    font-weight: 600;
  }

  .subject {
    min-width: 0;
    overflow: hidden;
    color: var(--ui-muted);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .empty {
    height: 100%;
    display: grid;
    place-items: center;
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .reply {
    display: flex;
    gap: var(--s-2);
  }

  .reply .ui-field {
    flex: 1;
    min-width: 0;
  }

  .ui-field.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  .send {
    flex: none;
    width: 48px;
    min-height: 48px;
    padding: 0;
  }

  .spacer {
    flex: 1;
  }

  .ui-meter-value {
    font-family: inherit;
    font-size: var(--fs-small);
    font-weight: 600;
  }
</style>
