<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { COUNTRIES, PAGE, TYPE_RESET_MS, follow, isCycling, keys, matchIndex, searchStart } from './countries';

  interface Props {
    mode: 'plain' | 'typeahead';
    showState?: boolean;
    /** Called when the visitor steps into the select while the tray is typing into it. */
    ontakeover?: () => void;
  }

  type Last =
    | { kind: 'none' }
    | { kind: 'jump'; typed: string; to: number }
    | { kind: 'cycle'; letter: string; to: number }
    | { kind: 'nomatch'; typed: string }
    | { kind: 'ignored'; typed: string; from: number; fresh: boolean }
    | { kind: 'chose'; to: number; keys: number }
    | { kind: 'moved' };

  let { mode, showState = false, ontakeover }: Props = $props();

  let comboEl: HTMLDivElement | undefined = $state();
  let popEl: HTMLDivElement | undefined = $state();
  let listEl: HTMLDivElement | undefined = $state();
  let open = $state(false);
  let active = $state(0);
  let selected = $state(-1);
  let typed = $state('');
  let typedSeq = $state(0);
  let pressed = $state(0);
  let ignored = $state(0);
  let last = $state<Last>({ kind: 'none' });
  let above = $state(false);
  let below = $state(false);
  let driven = $state(false);

  let typedTimer = 0;

  const typeahead = $derived(mode === 'typeahead');
  const id = $derived(`tts-${mode}`);
  const labelId = $derived(`${id}-label`);
  const listId = $derived(`${id}-list`);
  const optionId = (i: number) => `${id}-opt-${i}`;

  /** How much of the active option the typed letters match: all of them, or one while a letter repeats. */
  const matched = $derived.by(() => {
    if (!typeahead || !open || !typed) return 0;
    const search = typed.trimEnd().toLowerCase();
    const name = COUNTRIES[active].toLowerCase();
    if (name.startsWith(search)) return search.length;
    return isCycling(search) && name.startsWith(search[0]) ? 1 : 0;
  });

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } => {
    switch (last.kind) {
      case 'none':
        return { text: '' };
      case 'jump':
        return { text: `“${last.typed}” went straight to ${COUNTRIES[last.to]}.`, tone: 'hit' };
      case 'cycle':
        return {
          text: `Pressing ${last.letter} again went on to the next country with ${last.letter.toUpperCase()}: ${COUNTRIES[last.to]}.`,
          tone: 'hit',
        };
      case 'nomatch':
        return {
          text: `No country starts with “${last.typed}”, so ${last.typed.length === 1 ? 'the letter was' : 'those letters were'} dropped.`,
        };
      case 'ignored': {
        const target = follow(last.typed, last.from, last.fresh);
        if (target < 0) return { text: `Typing “${last.typed}” did nothing. Only the arrow keys move.`, tone: 'miss' };
        const away = Math.abs(target - last.from);
        if (away === 0) {
          return {
            text: `Typing “${last.typed}” did nothing. ${COUNTRIES[target]} was highlighted already, as it happens.`,
            tone: 'miss',
          };
        }
        return {
          text: `Typing “${last.typed}” did nothing. ${COUNTRIES[target]} is ${away} ${away === 1 ? 'press' : 'presses'} of ${target > last.from ? 'Down' : 'Up'} away.`,
          tone: 'miss',
        };
      }
      case 'chose':
        return {
          text: last.keys ? `Chose ${COUNTRIES[last.to]} with ${keys(last.keys)}.` : `Chose ${COUNTRIES[last.to]}.`,
          tone: typeahead && last.keys ? 'hit' : undefined,
        };
      case 'moved':
        return { text: typeahead ? 'Type the first letters of a country to jump to it.' : 'Only the arrow keys and the pointer move.' };
    }
  });

  function sound(voice: Parameters<typeof playTactile>[1], amount = 1) {
    if (comboEl) playTactile(comboEl, voice, amount);
  }

  function readFades() {
    if (!listEl) return;
    above = listEl.scrollTop > 1;
    below = listEl.scrollTop + listEl.clientHeight < listEl.scrollHeight - 1;
  }

  /** Keeps the active option clear of the faded edges, or puts it in the middle when the list opens. */
  function reveal(centre = false) {
    if (!listEl) return;
    const option = listEl.children[active] as HTMLElement | undefined;
    if (!option) return;
    const margin = 22;
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (centre) listEl.scrollTop = top - (listEl.clientHeight - option.offsetHeight) / 2;
    else if (top < listEl.scrollTop + margin) listEl.scrollTop = top - margin;
    else if (bottom > listEl.scrollTop + listEl.clientHeight - margin) listEl.scrollTop = bottom - listEl.clientHeight + margin;
    readFades();
  }

  async function openList(at?: number) {
    if (open) return;
    open = true;
    active = at ?? (selected >= 0 ? selected : 0);
    sound('panel-open', 0.6);
    await tick();
    reveal(true);
  }

  function forget() {
    clearTimeout(typedTimer);
    typed = '';
  }

  function closeList(choose: boolean) {
    if (!open) return;
    if (choose) {
      selected = active;
      last = { kind: 'chose', to: active, keys: pressed };
      sound('select');
    } else {
      sound('panel-close', 0.5);
    }
    open = false;
    forget();
  }

  async function move(to: number) {
    const next = Math.max(0, Math.min(COUNTRIES.length - 1, to));
    if (next !== active) sound('detent', 0.35);
    active = next;
    await tick();
    reveal();
  }

  function ignore(char: string) {
    ignored += 1;
    const going = last.kind === 'ignored' && typed !== '' ? last : null;
    typed = going ? typed + char : char;
    clearTimeout(typedTimer);
    typedTimer = window.setTimeout(() => (typed = ''), TYPE_RESET_MS);
    last = {
      kind: 'ignored',
      typed: typed.trimEnd() || char,
      from: going ? going.from : open ? active : selected >= 0 ? selected : 0,
      fresh: going ? going.fresh : !open && selected < 0,
    };
    sound('miss', 0.35);
  }

  async function typeLetter(char: string) {
    if (!typeahead) {
      ignore(char);
      return;
    }
    const wasOpen = open;
    const search = typed + char;
    const current = wasOpen ? active : selected >= 0 ? selected : 0;
    const to = matchIndex(search, searchStart(search, current, !wasOpen && selected < 0 && typed === ''));
    if (to < 0) {
      ignored += 1;
      last = { kind: 'nomatch', typed: search };
      forget();
      sound('miss', 0.35);
      return;
    }
    typed = search;
    typedSeq += 1;
    clearTimeout(typedTimer);
    typedTimer = window.setTimeout(forget, TYPE_RESET_MS);
    last = isCycling(search)
      ? { kind: 'cycle', letter: char.toLowerCase(), to }
      : { kind: 'jump', typed: search.trimEnd(), to };
    if (wasOpen) await move(to);
    else await openList(to);
  }

  /** Handles one key as the select would. Returns whether the key was the select's to use. */
  async function handle(key: string, alt = false): Promise<boolean> {
    const printable = key.length === 1;
    if (!open) {
      if (key === 'ArrowUp' && alt) return false;
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        pressed += 1;
        last = { kind: 'moved' };
        await openList();
        return true;
      }
      if (key === 'Home' || key === 'End') {
        pressed += 1;
        last = { kind: 'moved' };
        await openList(key === 'Home' ? 0 : COUNTRIES.length - 1);
        return true;
      }
      if (printable) {
        pressed += 1;
        await typeLetter(key);
        return true;
      }
      return false;
    }

    if (key === ' ' && typeahead && typed) {
      pressed += 1;
      await typeLetter(key);
      return true;
    }
    switch (key) {
      case 'ArrowDown':
      case 'ArrowUp':
        pressed += 1;
        if (alt && key === 'ArrowUp') {
          closeList(true);
          return true;
        }
        last = { kind: 'moved' };
        forget();
        await move(active + (key === 'ArrowDown' ? 1 : -1));
        return true;
      case 'Home':
      case 'End':
      case 'PageUp':
      case 'PageDown': {
        pressed += 1;
        last = { kind: 'moved' };
        forget();
        const to = { Home: 0, End: COUNTRIES.length - 1, PageUp: active - PAGE, PageDown: active + PAGE }[key];
        await move(to);
        return true;
      }
      case 'Enter':
      case ' ':
        pressed += 1;
        closeList(true);
        return true;
      case 'Escape':
        pressed += 1;
        closeList(false);
        return true;
      default:
        if (printable) {
          pressed += 1;
          await typeLetter(key);
          return true;
        }
        return false;
    }
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey) return;
    if (e.altKey && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (e.key === 'Tab') {
      if (open) closeList(true);
      return;
    }
    const mine =
      e.key.length === 1 ||
      ['ArrowDown', 'Enter', 'Home', 'End'].includes(e.key) ||
      (e.key === 'ArrowUp' && (open || !e.altKey)) ||
      (open && ['PageUp', 'PageDown', 'Escape'].includes(e.key));
    if (!mine) return;
    e.preventDefault();
    void handle(e.key, e.altKey);
  }

  function onComboClick() {
    if (open) closeList(false);
    else {
      last = { kind: 'moved' };
      void openList();
    }
  }

  function onFocus() {
    if (driven) ontakeover?.();
  }

  function onBlur(e: FocusEvent) {
    if (driven) return;
    if (e.relatedTarget instanceof Node && popEl?.contains(e.relatedTarget)) return;
    closeList(true);
  }

  function choose(i: number) {
    active = i;
    closeList(true);
    comboEl?.focus({ preventScroll: true });
  }

  /** Presses a key on the select for the tray, without moving focus. */
  export async function press(key: string) {
    driven = true;
    await handle(key);
  }

  export function release() {
    driven = false;
  }

  onMount(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!open || !(e.target instanceof Node)) return;
      if (comboEl?.contains(e.target) || popEl?.contains(e.target)) return;
      closeList(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      clearTimeout(typedTimer);
    };
  });
</script>

<div class="bed">
  <span class="ui-label" id={labelId}>Country</span>
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div
    class="ui-field combo"
    class:is-open={open}
    class:is-driven={driven}
    role="combobox"
    tabindex="0"
    aria-labelledby={labelId}
    aria-haspopup="listbox"
    aria-controls={listId}
    aria-expanded={open ? 'true' : 'false'}
    aria-activedescendant={open ? optionId(active) : undefined}
    bind:this={comboEl}
    onkeydown={onKeydown}
    onclick={onComboClick}
    onfocus={onFocus}
    onblur={onBlur}
  >
    <span class="combo-value" class:is-empty={selected < 0}>
      {selected >= 0 ? COUNTRIES[selected] : 'Choose a country'}
    </span>
    <svg class="combo-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6.25 8 10.25l4-4" /></svg>
  </div>

  <div class="slot">
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pop" class:is-open={open} bind:this={popEl} onmousedown={(e) => e.preventDefault()}>
      <div
        class="list"
        class:has-above={above}
        class:has-below={below}
        role="listbox"
        id={listId}
        tabindex="-1"
        aria-labelledby={labelId}
        bind:this={listEl}
        onscroll={readFades}
      >
        {#each COUNTRIES as country, i (country)}
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <div
            class="option"
            class:is-active={open && i === active}
            class:is-chosen={i === selected}
            role="option"
            id={optionId(i)}
            aria-selected={i === selected ? 'true' : 'false'}
            onclick={() => choose(i)}
          >
            <span class="option-name">
              {#if matched && i === active}<b>{country.slice(0, matched)}</b>{country.slice(matched)}{:else}{country}{/if}
            </span>
            {#if i === selected}
              <svg class="option-tick" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4 6.6 11.5 12.5 4.8" /></svg>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  </div>
</div>

{#if typeahead}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={typed !== ''}></span>
    <span class="ui-meter-label typed">
      {#if typed}Typed <q class="typed-text">{typed}</q>{:else}Waiting for a letter{/if}
    </span>
    <span class="ui-meter-track" aria-hidden="true">
      {#key typedSeq}
        <span class="ui-meter-fill drain" class:is-running={typed !== ''} style:--ms={`${TYPE_RESET_MS}ms`}></span>
      {/key}
    </span>
    <span class="ui-meter-value">{TYPE_RESET_MS} ms</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Keys pressed <span class="ui-count">{pressed}</span></span>
  <span class="ui-stat">
    Letters ignored
    <span class="ui-count" class:is-error={!typeahead && ignored > 0} class:is-ok={typeahead && pressed > 0 && ignored === 0}>
      {ignored}
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Open the list and type por, without the arrow keys.</span>
    <span class="ui-hint-touch">Tap Type it for me. Typing to select needs a keyboard.</span>
  {/if}
</p>

<style>
  .bed {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 240px;
  }

  .combo {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    cursor: pointer;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  .combo.is-open:not(:focus-visible) {
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ui-ink) 30%, transparent);
  }

  .combo.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  .combo-value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .combo-value.is-empty {
    color: var(--ui-muted);
  }

  .combo-chev {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: var(--ui-muted);
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: rotate var(--t-quick) ease;
  }

  .combo.is-open .combo-chev {
    rotate: 180deg;
  }

  .slot {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
  }

  /* The list floats over the window below the select, and is never taller than the room there. */
  .pop {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    max-height: min(242px, 100%);
    padding: 4px;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    visibility: hidden;
    opacity: 0;
    translate: 0 -4px;
    transition:
      opacity 140ms ease,
      translate 140ms ease,
      visibility 140ms;
  }

  .pop.is-open {
    visibility: visible;
    opacity: 1;
    translate: 0 0;
  }

  /* Scrolls without a scrollbar, and fades at an edge where there is more. */
  .list {
    --edge: 22px;
    position: relative;
    flex: 0 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    mask-image: linear-gradient(
      to bottom,
      transparent 0,
      #000 var(--pop-fade-top, 0px),
      #000 calc(100% - var(--pop-fade-bottom, 0px)),
      transparent 100%
    );
  }

  .list::-webkit-scrollbar {
    display: none;
  }

  .list.has-above {
    --pop-fade-top: var(--edge);
  }

  .list.has-below {
    --pop-fade-bottom: var(--edge);
  }

  .option {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-height: 44px;
    padding: 0 12px;
    border-radius: var(--r-chip);
    color: var(--ui-ink);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  @media (hover: hover) and (pointer: fine) {
    .option:hover {
      background: var(--ui-sunken);
    }
  }

  .option.is-active {
    background: var(--ui-accent-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 40%, transparent);
  }

  .option-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .option-name b {
    color: var(--ui-accent-ink);
    font-weight: 700;
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 3px;
  }

  .option.is-chosen {
    font-weight: 600;
  }

  .option-tick {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .typed {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .typed-text {
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    white-space: pre;
  }

  .drain {
    transform: scaleX(0);
  }

  .drain.is-running {
    animation: drain var(--ms) linear both;
  }

  @keyframes drain {
    from {
      transform: scaleX(1);
    }
    to {
      transform: scaleX(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .pop,
    .combo-chev {
      transition: none;
    }

    .drain.is-running {
      animation: none;
      transform: scaleX(1);
    }
  }
</style>
