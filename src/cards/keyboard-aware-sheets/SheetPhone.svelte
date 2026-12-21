<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import SheetKeys from './SheetKeys.svelte';
  import { COMMENTS, KEYBOARD, PAN, SCREEN, type Mode } from './sheet';

  interface Props {
    mode: Mode;
    showViewport?: boolean;
    /** Called when the visitor takes over while the tray is typing. */
    ontakeover?: () => void;
  }

  type Tone = 'hit' | 'miss';

  let { mode, showViewport = false, ontakeover }: Props = $props();

  const uid = $props.id();
  const titleId = `ks-title-${uid}`;
  const riding = $derived(mode === 'riding');

  let stageEl: HTMLDivElement | undefined = $state();
  let rigEl: HTMLDivElement | undefined = $state();
  let fieldEl: HTMLTextAreaElement | undefined = $state();
  let postEl: HTMLButtonElement | undefined = $state();

  let value = $state('');
  let focused = $state(false);
  /** The tray holds the keyboard open while it types, without moving focus. */
  let held = $state(false);
  let driven = $state(false);
  let lit = $state('');
  /** The keyboard closed while there was text to post. */
  let closedToPost = false;
  let comments = $state(COMMENTS.map((c, i) => ({ ...c, id: i, fresh: false })));
  let nextId = COMMENTS.length;
  let outcome = $state<{ text: string; tone?: Tone } | null>(null);
  let said = $state('');

  let litTimer = 0;
  let sayTimer = 0;

  const open = $derived(focused || held);
  const covered = $derived(open && !riding);

  const hint = $derived.by((): { text: string; tone?: Tone } => {
    if (outcome) return outcome;
    if (value.trim() !== '') return { text: 'Press Post.' };
    if (open) return { text: 'Type a comment.' };
    return { text: '' };
  });

  function sayNow(text: string) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function light(key: string) {
    clearTimeout(litTimer);
    lit = key;
    litTimer = window.setTimeout(() => (lit = ''), 150);
  }

  function selection(): [number, number] {
    if (!fieldEl || document.activeElement !== fieldEl) return [value.length, value.length];
    return [fieldEl.selectionStart ?? value.length, fieldEl.selectionEnd ?? value.length];
  }

  function write(next: string, at: number) {
    value = next;
    if (!fieldEl) return;
    fieldEl.value = next;
    if (document.activeElement === fieldEl) fieldEl.setSelectionRange(at, at);
    fieldEl.scrollTop = fieldEl.scrollHeight;
  }

  function insert(text: string) {
    const [start, end] = selection();
    write(value.slice(0, start) + text + value.slice(end), start + text.length);
    outcome = null;
  }

  function erase() {
    const [start, end] = selection();
    if (start === end && start === 0) return;
    const from = start === end ? start - 1 : start;
    write(value.slice(0, from) + value.slice(end), from);
    outcome = null;
  }

  function closeKeyboard() {
    if (value.trim() !== '') closedToPost = true;
    held = false;
    if (fieldEl && document.activeElement === fieldEl) fieldEl.blur();
  }

  /** wasOpen: whether the keyboard was up when Post was pressed, read before a takeover closes it. */
  function post(wasOpen = open) {
    const text = value.trim();
    if (text === '') {
      outcome = { text: 'Posted nothing, since the field was empty.' };
      if (!driven) sayNow('Nothing posted. Type a comment first.');
      if (postEl) playTactile(postEl, 'miss', 0.8);
      return;
    }
    comments = [...comments.map((c) => ({ ...c, fresh: false })), { id: nextId++, name: 'You', text, fresh: true }];
    outcome =
      wasOpen
        ? { text: 'Posted with the keyboard still open.', tone: 'hit' }
        : closedToPost && !riding
          ? { text: 'Posted, after closing the keyboard to reach Post.', tone: 'miss' }
          : { text: 'Posted.', tone: 'hit' };
    if (!driven) sayNow(`${outcome.text} The comment reads: ${text}.`);
    closedToPost = false;
    write('', 0);
    if (postEl) playTactile(postEl, 'select');
  }

  function key(k: string) {
    light(k);
    if (k === 'hide') return closeKeyboard();
    if (k === 'back') return erase();
    insert(k === 'return' ? '\n' : k);
  }

  function onDrawnKey(k: string) {
    if (driven) {
      ontakeover?.();
      fieldEl?.focus();
    }
    key(k);
  }

  function onInput() {
    if (driven) ontakeover?.();
    value = fieldEl?.value ?? '';
    outcome = null;
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Backspace') light('back');
    else if (e.key === 'Enter') light('return');
    else if (e.key === ' ') light(' ');
    else if (/^[a-z]$/i.test(e.key)) light(e.key.toLowerCase());
  }

  function onFocus() {
    if (driven) ontakeover?.();
    focused = true;
    held = false;
    sayNow(riding ? 'The keyboard opened, and the sheet rose above it.' : 'The keyboard opened over the sheet and covers Post.');
  }

  function onBlur() {
    focused = false;
    if (value.trim() !== '') closedToPost = true;
  }

  /** A press on Post keeps focus in the field, so the keyboard stays up for the next comment. */
  function keepFocus(e: MouseEvent) {
    if (focused) e.preventDefault();
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    const wasOpen = open;
    if (driven) ontakeover?.();
    post(wasOpen);
  }

  /** Taps on the page above the sheet close the keyboard, as they do on a phone. */
  function tapAbove() {
    if (driven) ontakeover?.();
    closeKeyboard();
  }

  /** The tray's hand: opens the keyboard, types one key, closes it or presses Post. */
  export function drive(step: 'open' | 'close' | 'post' | string) {
    driven = true;
    if (step === 'open') {
      held = true;
      outcome = null;
    } else if (step === 'close') {
      light('hide');
      closeKeyboard();
    } else if (step === 'post') post();
    else key(step);
  }

  /** Hands the phone back. letGo also drops the keyboard the tray held open. */
  export function release(letGo = false) {
    driven = false;
    if (letGo) held = false;
  }

  export function clear() {
    clearTimeout(sayTimer);
    clearTimeout(litTimer);
    lit = '';
    driven = false;
    held = false;
    closedToPost = false;
    outcome = null;
    said = '';
    comments = COMMENTS.map((c, i) => ({ ...c, id: i, fresh: false }));
    if (fieldEl && document.activeElement === fieldEl) fieldEl.blur();
    write('', 0);
  }

  onMount(() => {
    const fit = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const u = Math.min(width / (SCREEN.width + 24), height / (SCREEN.height + 16));
      rigEl?.style.setProperty('--u', `${u}px`);
      rigEl?.style.setProperty('--fk', String(Math.min(1, (u * 11) / 16)));
    });
    if (stageEl) fit.observe(stageEl);
    /** A keyboard the tray left open closes on a press anywhere off the phone, as one held by focus would. */
    const away = (e: PointerEvent) => {
      if (held && !driven && stageEl && !stageEl.contains(e.target as Node)) held = false;
    };
    window.addEventListener('pointerdown', away);
    return () => {
      fit.disconnect();
      window.removeEventListener('pointerdown', away);
      clearTimeout(litTimer);
      clearTimeout(sayTimer);
    };
  });
</script>

<div class="ks-stage" bind:this={stageEl}>
  <div class="ks-rig" bind:this={rigEl} style:--pan={PAN} style:--kb={KEYBOARD}>
    <div class="ks-phone">
      <div class="ks-screen">
        <div class="ks-view" class:is-panned={covered}>
          <div class="ks-app" aria-hidden="true">
            <p class="ks-head">
              <svg viewBox="0 0 16 16"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>
              Lisbon trip
            </p>
            <div class="ks-photo">
              <svg viewBox="0 0 156 92" preserveAspectRatio="xMidYMax slice">
                <path class="ks-hill" d="M0 92V62Q30 44 58 58T112 52Q136 46 156 56V92Z" />
                <path class="ks-tram" d="M50 38h52q6 0 6 6v22q0 4-4 4H48q-4 0-4-4V44q0-6 6-6Z" />
                <path class="ks-glass" d="M52 44h12v10H52Z M70 44h12v10H70Z M88 44h12v10H88Z" />
              </svg>
            </div>
            <ul class="ks-comments">
              {#each comments.slice(-2) as c (c.id)}
                <li class:is-fresh={c.fresh}><b>{c.name}</b> {c.text}</li>
              {/each}
            </ul>
          </div>
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div class="ks-scrim" onclick={tapAbove}></div>
          <form class="ks-sheet" class:is-riding={riding && open} novalidate aria-labelledby={titleId} onsubmit={onSubmit}>
            <i class="ks-handle" aria-hidden="true"></i>
            <p class="ks-title" id={titleId}>Add a comment</p>
            <textarea
              class="ks-field"
              class:is-driven={driven && held}
              rows="2"
              aria-labelledby={titleId}
              placeholder="Say something nice"
              enterkeyhint="enter"
              bind:this={fieldEl}
              oninput={onInput}
              onkeydown={onKeydown}
              onfocus={onFocus}
              onblur={onBlur}
            ></textarea>
            <button type="submit" class="ui-btn ui-btn-primary ks-post" bind:this={postEl} onmousedown={keepFocus}>Post</button>
          </form>
        </div>

        {#if riding && showViewport}
          <div class="ks-vv" class:is-open={open} aria-hidden="true"><span>Visual viewport</span></div>
        {/if}

        <SheetKeys {open} {lit} onkey={onDrawnKey} />
        <i class="ks-notch" aria-hidden="true"></i>
        <i class="ks-home" aria-hidden="true"></i>
      </div>
    </div>
  </div>
</div>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Click the comment field and type.</span>
    <span class="ui-hint-touch">Tap the comment field and type.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .ks-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 260px;
    container-type: size;
  }

  /* Before the script measures the stage, its size alone sets the scale. */
  .ks-rig {
    --u: min(calc(100cqw / 200), calc(100cqh / 380));
    --ks-move: 260ms;
    --ks-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
  }

  .ks-phone {
    width: calc(var(--u) * 188);
    height: calc(var(--u) * 376);
    padding: calc(var(--u) * 6);
    border-radius: calc(var(--u) * 26);
    background: #1f2429;
    box-shadow: 0 calc(var(--u) * 8) calc(var(--u) * 20) rgba(24, 39, 62, 0.16);
  }

  .ks-screen {
    position: relative;
    height: 100%;
    overflow: hidden;
    border-radius: calc(var(--u) * 20);
    background: var(--ui-surface);
    color: var(--ui-ink);
    isolation: isolate;
  }

  .ks-view {
    position: absolute;
    inset: 0;
    transition: translate var(--ks-move) var(--ks-ease);
  }

  .ks-view.is-panned {
    translate: 0 calc(var(--u) * var(--pan) * -1);
  }

  .ks-notch {
    position: absolute;
    z-index: 5;
    left: 50%;
    top: calc(var(--u) * 6);
    width: calc(var(--u) * 40);
    height: calc(var(--u) * 9);
    translate: -50% 0;
    border-radius: 999px;
    background: #1f2429;
  }

  .ks-home {
    position: absolute;
    z-index: 5;
    left: 50%;
    bottom: calc(var(--u) * 6);
    width: calc(var(--u) * 56);
    height: calc(var(--u) * 4);
    translate: -50% 0;
    border-radius: 999px;
    background: var(--ui-ink);
    opacity: 0.8;
  }

  .ks-app {
    position: absolute;
    inset: 0;
  }

  .ks-head {
    display: flex;
    align-items: center;
    gap: calc(var(--u) * 4);
    height: calc(var(--u) * 34);
    margin: calc(var(--u) * 22) 0 0;
    padding: 0 calc(var(--u) * 10);
    font-size: calc(var(--u) * 13);
    font-weight: 700;
    line-height: 1;
  }

  .ks-head svg {
    width: calc(var(--u) * 14);
    height: calc(var(--u) * 14);
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .ks-photo {
    height: calc(var(--u) * 92);
    margin: calc(var(--u) * 4) calc(var(--u) * 10) 0;
    overflow: hidden;
    border-radius: calc(var(--u) * 10);
    background: var(--ui-sunken);
  }

  .ks-photo svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  .ks-hill {
    fill: #d5dbe2;
  }

  .ks-tram {
    fill: #f2c84b;
  }

  .ks-glass {
    fill: #fff;
    opacity: 0.85;
  }

  .ks-comments {
    margin: calc(var(--u) * 6) 0 0;
    padding: 0 calc(var(--u) * 10);
    list-style: none;
    font-size: calc(var(--u) * 10);
    line-height: 1.3;
  }

  .ks-comments li {
    overflow: hidden;
    padding: calc(var(--u) * 4) calc(var(--u) * 4);
    border-radius: calc(var(--u) * 6);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .ks-comments li.is-fresh {
    animation: ks-fresh 1.6s ease-out both;
  }

  .ks-scrim {
    position: absolute;
    inset: 0;
    background: rgba(23, 25, 28, 0.2);
  }

  .ks-sheet {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 1;
    height: calc(var(--u) * 150);
    margin: 0;
    padding: 0 calc(var(--u) * 10);
    border-radius: calc(var(--u) * 16) calc(var(--u) * 16) 0 0;
    background: var(--ui-surface);
    box-shadow: 0 calc(var(--u) * -4) calc(var(--u) * 14) rgba(24, 39, 62, 0.12);
    transition: translate var(--ks-move) var(--ks-ease);
  }

  .ks-sheet.is-riding {
    translate: 0 calc(var(--u) * var(--kb) * -1);
  }

  .ks-handle {
    position: absolute;
    left: 50%;
    top: calc(var(--u) * 6);
    width: calc(var(--u) * 28);
    height: calc(var(--u) * 4);
    translate: -50% 0;
    border-radius: 999px;
    background: #c9d0d8;
  }

  .ks-title {
    position: absolute;
    left: calc(var(--u) * 12);
    top: calc(var(--u) * 17);
    margin: 0;
    font-size: calc(var(--u) * 12);
    font-weight: 700;
    line-height: calc(var(--u) * 16);
  }

  .ks-field {
    position: absolute;
    left: calc(var(--u) * 10);
    right: calc(var(--u) * 10);
    top: calc(var(--u) * 40);
    height: calc(var(--u) * 50);
    padding: calc(var(--u) * 6) calc(var(--u) * 8);
    border: 0;
    border-radius: calc(var(--u) * 8);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-ink);
    font: inherit;
    font-size: calc(var(--u) * 11);
    line-height: 1.35;
    resize: none;
  }

  .ks-field::placeholder {
    color: var(--ui-muted);
  }

  .ks-field:focus-visible,
  .ks-field.is-driven {
    outline: none;
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 3px var(--ui-accent-soft);
  }

  .ks-post {
    position: absolute;
    left: calc(var(--u) * 10);
    right: calc(var(--u) * 10);
    top: calc(var(--u) * 98);
    height: calc(var(--u) * 32);
    min-height: 0;
    padding: 0;
    font-size: calc(var(--u) * 12);
  }

  /* The button stays 44 px to a finger, however small the drawn phone is. */
  .ks-post::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: max(44px, 100%);
  }

  .ks-view.is-panned .ks-post {
    pointer-events: none;
  }

  .ks-vv {
    position: absolute;
    z-index: 6;
    left: calc(var(--u) * 3);
    right: calc(var(--u) * 3);
    top: calc(var(--u) * 3);
    height: calc(100% - var(--u) * 6);
    border: 1.5px dashed var(--ui-accent);
    border-radius: calc(var(--u) * 18);
    pointer-events: none;
    transition: height var(--ks-move) var(--ks-ease);
  }

  .ks-vv.is-open {
    height: calc(100% - var(--u) * (var(--kb) + 6));
  }

  .ks-vv span {
    position: absolute;
    right: calc(var(--u) * 6);
    top: calc(100% + var(--u) * 4);
    padding: 0 calc(var(--u) * 5);
    border-radius: 999px;
    background: var(--ui-accent);
    color: #fff;
    font-size: max(10px, calc(var(--u) * 8.5));
    font-weight: 600;
    line-height: 1.5;
    white-space: nowrap;
    opacity: 0;
    transition: opacity var(--t-quick) var(--ease-settle);
  }

  .ks-vv.is-open span {
    opacity: 1;
  }

  @keyframes ks-fresh {
    from {
      background: var(--ui-accent-strong);
    }
    to {
      background: transparent;
    }
  }

  /* Phones zoom in on a field with text under 16 px, so on touch the field is set at 16 px and drawn smaller. */
  @media (pointer: coarse) {
    .ks-field {
      right: auto;
      width: calc((100% - var(--u) * 20) / var(--fk, 0.75));
      height: calc(var(--u) * 50 / var(--fk, 0.75));
      padding: calc(var(--u) * 6 / var(--fk, 0.75)) calc(var(--u) * 8 / var(--fk, 0.75));
      border-radius: calc(var(--u) * 8 / var(--fk, 0.75));
      font-size: 16px;
      transform: scale(var(--fk, 0.75));
      transform-origin: 0 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ks-rig {
      --ks-move: 0s;
    }

    .ks-comments li.is-fresh {
      animation: none;
      background: var(--ui-accent-soft);
    }
  }
</style>
