<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { ROWS, count, resultsFor, suggest } from './products';

  interface Props {
    /** `highlight` only moves a highlight; `fill` puts the suggestion in the field. */
    mode: 'highlight' | 'fill';
    showState?: boolean;
    /** Called when the visitor steps into the field while the tray is typing into it. */
    ontakeover?: () => void;
  }

  type Moment = 'arrowed' | 'restored' | 'built' | 'filled' | 'lost' | null;
  type Hint = { text: string; touch?: string; tone?: 'hit' | 'miss' };

  let { mode, showState = false, ontakeover }: Props = $props();

  const fill = $derived(mode === 'fill');
  const uid = $derived(`es-${mode}`);

  let inputEl: HTMLInputElement | undefined = $state();
  let value = $state('');
  /** What the visitor typed, which Up and Escape bring back. */
  let typed = $state('');
  /** One flag per character of the field: true where it came from a suggestion. */
  let marks = $state<boolean[]>([]);
  let typedMarks: boolean[] = [];
  let items = $state<string[]>([]);
  let open = $state(false);
  let active = $state(-1);
  let keys = $state(0);
  let moment = $state<Moment>(null);
  let lostOn = $state('');
  let lostFrom = $state('');
  let builtOn = $state('');
  let searched = $state<{ query: string; found: number; borrowed: number } | null>(null);
  let driven = $state(false);
  let said = $state('');

  let prev = '';
  let sayTimer = 0;

  const expanded = $derived(open && items.length > 0);
  const own = $derived(typed.trimStart().length);
  const borrowed = $derived(marks.filter(Boolean).length);
  const suggestionIn = $derived(fill && active >= 0);
  const optionId = (i: number) => `${uid}-opt-${i}`;

  const hint = $derived.by((): Hint => {
    if (searched) {
      if (searched.found === 0) return { text: `Searched for “${searched.query}”, which found nothing.`, tone: 'miss' };
      if (searched.borrowed > 0) {
        return { text: `Searched for “${searched.query}”, ${count(searched.borrowed, 'letter')} of it from a suggestion.`, tone: 'hit' };
      }
      return { text: `Searched for “${searched.query}”.` };
    }
    if (moment === 'lost') return { text: `You were on “${lostOn}”, but your letters went after “${lostFrom}”.`, tone: 'miss' };
    if (moment === 'built' || moment === 'filled') return { text: `You carried on from “${builtOn}”.`, tone: 'hit' };
    if (moment === 'restored') return { text: `Back to “${value.trim()}”, as you typed it.` };
    if (moment === 'arrowed' && active >= 0) {
      return fill
        ? { text: `“${items[active]}” is in the field. Keep typing from it, or press Escape for “${typed.trim()}”.` }
        : { text: `The field still says “${value.trim()}”. Type now and your letters go after that.` };
    }
    if (keys > 0 && expanded) {
      return {
        text: 'Press Down to move through the suggestions.',
        touch: fill ? 'Tap the arrow beside a suggestion to type on from it.' : 'Tap a suggestion to search for it.',
      };
    }
    return { text: '' };
  });

  /** How far two texts agree from the start, ignoring case. */
  function sharedStart(a: string, b: string) {
    let n = 0;
    while (n < a.length && n < b.length && a[n].toLowerCase() === b[n].toLowerCase()) n += 1;
    return n;
  }

  /** The text a suggestion replaced keeps its flags where it agrees; the rest came from the suggestion. */
  function marksFor(item: string) {
    const kept = sharedStart(typed, item);
    return [...typedMarks.slice(0, kept), ...Array<boolean>(item.length - kept).fill(true)];
  }

  /** What is in the field becomes what Up and Escape bring back, with suggestions for it. */
  function commit() {
    typed = value;
    typedMarks = [...marks];
    items = suggest(typed);
    active = -1;
  }

  function takeOver() {
    if (driven) ontakeover?.();
  }

  function say(text: string, wait = 0) {
    clearTimeout(sayTimer);
    if (wait) sayTimer = window.setTimeout(() => (said = text), wait);
    else said = text;
  }

  async function caretToEnd() {
    await tick();
    if (inputEl && document.activeElement === inputEl) inputEl.setSelectionRange(value.length, value.length);
  }

  function refresh() {
    commit();
    open = items.length > 0;
    if (!driven) say(items.length ? `${count(items.length, 'suggestion')}. Use Up and Down to move through them.` : '', 500);
  }

  /** The field has new text from the keyboard: count it, and keep or lose a highlighted suggestion. */
  function typedText() {
    // New letters end at the caret; whatever follows it was there before.
    const caret = driven || !inputEl ? value.length : (inputEl.selectionEnd ?? value.length);
    const end = Math.min(value.length - caret, prev.length);
    let start = 0;
    while (start < caret && start < prev.length - end && prev[start] === value[start]) start += 1;
    const added = caret - start;
    marks = [...marks.slice(0, start), ...Array<boolean>(added).fill(false), ...marks.slice(prev.length - end)];
    keys += added;
    searched = null;

    const onItem = active >= 0 ? items[active] : '';
    if (!value.trim()) {
      moment = null;
    } else if (onItem && added > 0 && !fill && sharedStart(value, prev) === prev.length) {
      lostOn = onItem;
      lostFrom = prev.trim();
      moment = 'lost';
      if (inputEl) playTactile(inputEl, 'miss', 0.6);
    } else if (onItem && added > 0 && sharedStart(value, onItem) === onItem.length) {
      builtOn = onItem;
      moment = 'built';
    } else if ((moment === 'built' || moment === 'filled') && sharedStart(value, builtOn) < builtOn.length) {
      moment = null;
    } else if (moment !== 'built' && moment !== 'filled' && moment !== 'lost') {
      moment = null;
    }
    prev = value;
    refresh();
  }

  function move(step: 1 | -1) {
    if (!items.length) return;
    if (!open) open = true;
    const n = items.length;
    let next = active + step;
    if (next >= n) next = -1;
    if (next < -1) next = n - 1;
    active = next;
    moment = active >= 0 ? 'arrowed' : fill ? 'restored' : null;
    if (fill) {
      value = active >= 0 ? items[active] : typed;
      marks = active >= 0 ? marksFor(items[active]) : [...typedMarks];
      prev = value;
      void caretToEnd();
    }
    if (inputEl) playTactile(inputEl, 'detent', 0.6);
  }

  function escape() {
    if (expanded && active >= 0) {
      if (fill) {
        value = typed;
        marks = [...typedMarks];
        prev = value;
        moment = 'restored';
        say(`Back to “${typed.trim()}”.`);
      }
      active = -1;
      open = false;
      return true;
    }
    if (expanded) {
      open = false;
      return true;
    }
    if (value) {
      clearField();
      return true;
    }
    return false;
  }

  function search(text: string) {
    const query = text.trim();
    if (!query) return;
    const found = resultsFor(query);
    searched = { query, found, borrowed };
    open = false;
    commit();
    say(found ? `${count(found, 'result')} for “${query}”.` : `No results for “${query}”.`);
    if (inputEl) playTactile(inputEl, found ? 'select' : 'miss', found ? 0.6 : 0.7);
  }

  /** A suggestion chosen with Enter or a click: it goes in the field and is searched for. */
  function pick(i: number) {
    const item = items[i];
    marks = marksFor(item);
    value = item;
    prev = value;
    search(item);
  }

  /** The arrow beside a suggestion: it goes in the field to type on from, as Down does. */
  function fillFrom(i: number) {
    const item = items[i];
    marks = marksFor(item);
    value = item;
    prev = value;
    builtOn = item;
    moment = 'filled';
    searched = null;
    refresh();
    inputEl?.focus();
    void caretToEnd();
    if (inputEl) playTactile(inputEl, 'detent', 0.6);
  }

  function enter() {
    if (!fill && expanded && active >= 0) pick(active);
    else search(value);
  }

  function clearField() {
    value = '';
    prev = '';
    typed = '';
    marks = [];
    typedMarks = [];
    items = [];
    open = false;
    active = -1;
    moment = null;
    searched = null;
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      move(e.key === 'ArrowDown' ? 1 : -1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      enter();
    } else if (e.key === 'Escape') {
      if (escape()) e.preventDefault();
    }
  }

  function onFocus() {
    takeOver();
    if (items.length && !searched) open = true;
  }

  function onBlur() {
    if (driven) return;
    open = false;
    commit();
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    enter();
  }

  /** The tray presses keys in both boxes with the same rules as the keyboard. */
  export function press(key: string) {
    driven = true;
    if (key.length === 1) {
      value += key;
      typedText();
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      move(key === 'ArrowDown' ? 1 : -1);
    } else if (key === 'Enter') {
      enter();
    } else if (key === 'Escape') {
      escape();
    }
  }

  export function release() {
    driven = false;
  }

  export function reset() {
    driven = false;
    clearField();
    keys = 0;
    lostOn = '';
    lostFrom = '';
    builtOn = '';
    said = '';
    clearTimeout(sayTimer);
  }

  onMount(() => () => clearTimeout(sayTimer));
</script>

<form class="bed" role="search" onsubmit={onSubmit}>
  <label class="ui-label" for={`${uid}-field`}>Search the shop</label>
  <div class="box">
    <svg class="box-icon" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="7" cy="7" r="4.25" />
      <path d="m10.2 10.2 3.3 3.3" />
    </svg>
    <input
      class="ui-field field"
      class:is-driven={driven}
      id={`${uid}-field`}
      type="text"
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={expanded}
      aria-controls={`${uid}-list`}
      aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
      aria-describedby={`${uid}-result`}
      autocomplete="off"
      autocapitalize="none"
      spellcheck="false"
      enterkeyhint="search"
      bind:this={inputEl}
      bind:value
      oninput={typedText}
      onkeydown={onKeydown}
      onfocus={onFocus}
      onblur={onBlur}
    />
  </div>
</form>

<div class="sugs ui-well" style:--rows={ROWS}>
  <!-- A press on a suggestion keeps focus in the field, so the list is still there when the click lands. -->
  <ul
    class="list"
    id={`${uid}-list`}
    role="listbox"
    aria-label="Suggestions"
    hidden={!expanded}
    onpointerdown={(e) => {
      e.preventDefault();
      takeOver();
    }}
  >
    {#each items as item, i (item)}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <li
        class="sug"
        class:is-active={expanded && i === active}
        id={optionId(i)}
        role="option"
        aria-selected={expanded && i === active}
        onclick={() => pick(i)}
      >
        <span class="sug-text">{item.slice(0, own)}<b>{item.slice(own)}</b></span>
        {#if fill}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <span
            class="sug-fill"
            title="Put in the field"
            aria-hidden="true"
            onclick={(e) => {
              e.stopPropagation();
              fillFrom(i);
            }}
          >
            <svg viewBox="0 0 16 16"><path d="M12 12 4.6 4.6M4.6 10V4.6H10" /></svg>
          </span>
        {/if}
      </li>
    {/each}
  </ul>
  {#if !expanded}
    <p class="sugs-empty">
      {#if searched}Suggestions close once you search.{:else}Suggestions show here as you type.{/if}
    </p>
  {/if}
</div>

<p class="ui-help result" class:is-none={searched?.found === 0} id={`${uid}-result`}>
  {#if searched}
    {#if searched.found}
      {count(searched.found, 'result')} for <q>{searched.query}</q>
    {:else}
      No results for <q>{searched.query}</q>
    {/if}
  {:else}
    Press Enter to search.
  {/if}
</p>

{#if fill}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={suggestionIn}></span>
    <span class="ui-meter-label">{suggestionIn ? 'Escape brings back' : 'Your text'}</span>
    <span class="ui-meter-value kept">{typed.trim() ? `“${typed.trim()}”` : 'nothing yet'}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Letters typed <span class="ui-count">{keys}</span></span>
  <span class="ui-stat">
    From suggestions
    <span class="ui-count" class:is-ok={borrowed > 0}>{borrowed}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.touch}
    <span class="ui-hint-pointer">{hint.text}</span>
    <span class="ui-hint-touch">{hint.touch}</span>
  {:else if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Type “run”, press Down twice, then type “ women”.</span>
    <span class="ui-hint-touch">
      {#if fill}Type, then tap the arrow beside a suggestion to type on from it.{:else}Type, then tap a suggestion, or tap Type it for me.{/if}
    </span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .bed {
    flex: none;
    display: grid;
    gap: 6px;
  }

  .box {
    position: relative;
  }

  .box-icon {
    position: absolute;
    top: 50%;
    left: 14px;
    width: 16px;
    height: 16px;
    margin-top: -8px;
    fill: none;
    stroke: var(--ui-muted);
    stroke-width: 1.6;
    stroke-linecap: round;
    pointer-events: none;
  }

  .field {
    padding-left: 40px;
  }

  .field.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  /* A fixed number of rows, so the window keeps its height whatever the list holds. */
  .sugs {
    position: relative;
    flex: 1 1 auto;
    min-height: calc(var(--rows) * 44px + 8px);
    padding: 4px;
  }

  .list {
    display: grid;
    grid-auto-rows: 44px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .list[hidden] {
    display: none;
  }

  .sug {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-width: 0;
    padding: 0 0 0 10px;
    border-radius: calc(var(--r-well) - 4px);
    color: var(--ui-muted);
    font-size: var(--fs-small);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  @media (hover: hover) {
    .sug:hover {
      background: color-mix(in srgb, var(--ui-line) 45%, transparent);
    }

    .sug-fill:hover {
      color: var(--ui-accent-ink);
    }
  }

  .sug.is-active {
    background: color-mix(in srgb, var(--ui-accent) 13%, var(--ui-surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 35%, transparent);
    color: var(--ui-ink);
  }

  .sug-text {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: pre;
    text-overflow: ellipsis;
  }

  .sug-text b {
    color: var(--ui-ink);
    font-weight: 650;
  }

  .sug-fill {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: calc(var(--r-well) - 4px);
    color: var(--ui-muted);
    -webkit-tap-highlight-color: transparent;
  }

  .sug-fill svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .sugs-empty {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 0 var(--s-3);
    color: var(--ui-muted);
    font-size: var(--fs-small);
    text-align: center;
  }

  .result {
    flex: none;
    min-height: 1.45em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .result q {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .result.is-none,
  .result.is-none q {
    color: var(--ui-error);
  }

  .kept {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
