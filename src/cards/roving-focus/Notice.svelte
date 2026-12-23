<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { SIZES, START_SIZE, TEXT, TITLE, TOOLS, nextTool, type ToolId } from './tools';

  interface Props {
    mode: 'every' | 'roving';
  }

  /** Whether Tab presses are being counted. A run goes from the title to the text. */
  type Run = 'on' | 'over' | 'off';

  type Outcome =
    | { kind: 'title' }
    | { kind: 'button'; n: number; run: Run }
    | { kind: 'toolbar'; n: number; back: boolean; run: Run }
    | { kind: 'arrow'; n: number }
    | { kind: 'no-arrows' }
    | { kind: 'not-yet' }
    | { kind: 'reached'; tabs: number; stops: number }
    | { kind: 'uncounted' }
    | { kind: 'refused'; text: string };

  let { mode }: Props = $props();

  const roving = $derived(mode === 'roving');
  const count = TOOLS.length;

  let rootEl: HTMLDivElement | undefined = $state();
  let editorEl: HTMLDivElement | undefined = $state();
  let toolEls: HTMLButtonElement[] = $state([]);

  let title = $state(TITLE);
  let text = $state(TEXT);
  let on = $state<ToolId[]>([]);
  let size = $state(START_SIZE);

  /** The one button Tab reaches in With. It stays where it was left, so Tab comes back to it. */
  let current = $state(0);
  let used = false;

  let tabs = $state(0);
  let stops = $state(0);
  let reached = $state(false);
  let counting = $state(false);
  /** The Tab press that first reached each stop, drawn on it. */
  let visits = $state<Record<string, number>>({});
  let outcome = $state<Outcome | null>(null);
  const NOWHERE = 'Elsewhere';
  let where = $state(NOWHERE);
  let statusText = $state('');

  /** What last held focus, so the keys under the notice carry on from it. */
  let lastEl: HTMLElement | null = null;
  /** What is about to move focus: a key, or a button under the notice handing it back. Otherwise it was a click or came from outside. */
  let by: 'tab' | 'arrow' | 'back' | null = null;
  /** True after the whole browser window loses focus, which it gives back to the same place. */
  let away = false;

  const quoted = (n: number): string => `‘${TOOLS[n].name}’`;
  const place = (n: number): string => `button ${n + 1} of ${count}`;

  const hint = $derived.by((): { text: string; keys?: [string, string]; tone?: 'hit' | 'miss' } => {
    if (!outcome) {
      return {
        text: '',
        keys: ['Click the title, then press Tab until focus is in the text.', 'Tap Tab under the notice until focus is in the text.'],
      };
    }
    switch (outcome.kind) {
      case 'title':
        return { text: 'Focus is on the title.', keys: ['Press Tab until it is in the text.', 'Tap Tab until it is in the text.'] };
      case 'button':
        return {
          text: `Focus is on ${quoted(outcome.n)}, ${place(outcome.n)}.${outcome.run === 'off' ? ' The count starts at the title.' : ''}`,
          keys: outcome.run === 'on' ? ['Keep pressing Tab.', 'Keep tapping Tab.'] : undefined,
        };
      case 'toolbar':
        return {
          text: outcome.back
            ? `Came back to ${quoted(outcome.n)}, the button you left.`
            : `Focus is on ${quoted(outcome.n)}, the toolbar’s one stop.`,
          keys:
            outcome.run === 'off'
              ? ['The count starts at the title.', 'The count starts at the title.']
              : ['Press an arrow key to move along it, or Tab to go on.', 'Tap an arrow to move along it, or Tab to go on.'],
        };
      case 'arrow':
        return { text: `Moved to ${quoted(outcome.n)}, ${place(outcome.n)}.`, keys: ['One Tab still leaves the toolbar.', 'One Tab still leaves the toolbar.'] };
      case 'no-arrows':
        return { text: 'The arrow key did nothing. Only Tab moves between these buttons.' };
      case 'not-yet':
        return { text: 'Focus is not in the toolbar, so the arrow moved nothing.' };
      case 'reached':
        return roving
          ? { text: `Reached the text on Tab press ${outcome.tabs}. The toolbar took one.`, tone: 'hit' }
          : { text: `Reached the text on Tab press ${outcome.tabs}, after ${outcome.stops} ${outcome.stops === 1 ? 'button' : 'buttons'}.`, tone: 'miss' };
      case 'uncounted':
        return { text: 'The count starts at the title.', keys: ['Click it, then press Tab.', 'Tap it, then tap Tab under the notice.'] };
      case 'refused':
        return { text: outcome.text };
    }
  });

  const style = $derived(
    [
      `font-size:${SIZES[size]}px`,
      `font-weight:${on.includes('bold') ? 700 : 400}`,
      `font-style:${on.includes('italic') ? 'italic' : 'normal'}`,
      `text-decoration:${[on.includes('underline') && 'underline', on.includes('strike') && 'line-through'].filter(Boolean).join(' ') || 'none'}`,
      `text-align:${on.includes('centre') ? 'center' : 'start'}`,
      `line-height:${on.includes('space') ? 2 : 1.45}`,
    ].join(';'),
  );

  /** Why a button has nothing to do right now, or undefined when it has. */
  function idle(id: ToolId): string | undefined {
    if (id === 'smaller' && size === 0) return 'The text is already at its smallest.';
    if (id === 'larger' && size === SIZES.length - 1) return 'The text is already at its largest.';
    if (id === 'clear' && !on.length && size === START_SIZE) return 'There are no styles to clear.';
  }

  /** Clears the live region first, so the same words said again are announced again. */
  async function announce(words: string) {
    statusText = '';
    await tick();
    statusText = words;
  }

  function newRun() {
    tabs = 0;
    stops = 0;
    reached = false;
    counting = true;
    visits = {};
    outcome = { kind: 'title' };
    statusText = '';
  }

  function onFocusIn(e: FocusEvent) {
    const el = e.target;
    if (!(el instanceof HTMLElement)) return;
    const how = by;
    by = null;
    const returned = away && el === lastEl;
    away = false;
    lastEl = el;
    where = el.dataset.name ?? NOWHERE;
    if (returned || how === 'back') return;

    const stop = el.dataset.stop ?? '';
    if (stop === 'title') {
      newRun();
      return;
    }
    const n = TOOLS.findIndex((tool) => tool.id === stop);
    const back = used;
    if (n >= 0) {
      current = n;
      used = true;
    }
    if (how === 'arrow') {
      outcome = { kind: 'arrow', n };
      return;
    }
    if (how === null) {
      counting = false;
      if (!reached) outcome = { kind: 'uncounted' };
      return;
    }

    if (counting && !reached) {
      tabs += 1;
      if (!(stop in visits)) {
        visits = { ...visits, [stop]: tabs };
        if (n >= 0) stops += 1;
      }
    }
    if (n >= 0) {
      const run = reached ? 'over' : counting ? 'on' : 'off';
      outcome = roving ? { kind: 'toolbar', n, back, run } : { kind: 'button', n, run };
    } else if (counting && !reached) {
      reached = true;
      outcome = { kind: 'reached', tabs, stops };
      void announce(`Reached the text in ${tabs} Tab ${tabs === 1 ? 'press' : 'presses'}.`);
    } else if (reached) {
      outcome = { kind: 'reached', tabs, stops };
    } else {
      outcome = { kind: 'uncounted' };
    }
  }

  function onFocusOut(e: FocusEvent) {
    if (e.target instanceof HTMLElement) e.target.removeAttribute('inputmode');
    // The element keeps being the active one when it is the browser window that lost focus.
    away = document.activeElement === e.target;
    const to = e.relatedTarget;
    if (to instanceof Node && editorEl?.contains(to)) return;
    by = null;
    if (!away) where = NOWHERE;
  }

  /** Once focus is on something beyond this notice and its keys, they start from the title. */
  function onLeave(e: FocusEvent) {
    const to = e.relatedTarget;
    if (to instanceof Node && !rootEl?.contains(to)) lastEl = null;
  }

  function onKeyDown(e: KeyboardEvent) {
    by = e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey ? 'tab' : null;
  }

  /** Focuses from a button under the notice. A field keeps a phone's keyboard down until it is tapped itself. */
  function focusFromKeys(el: HTMLElement, how: 'tab' | 'back') {
    if (!(el instanceof HTMLButtonElement)) el.setAttribute('inputmode', 'none');
    by = how;
    el.focus({ preventScroll: true });
  }

  function moveTo(n: number) {
    by = 'arrow';
    toolEls[n]?.focus({ preventScroll: true });
  }

  /** The fix: arrow keys, Home and End move inside the toolbar, and take its one Tab stop along. */
  function onToolKey(e: KeyboardEvent) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    const n = nextTool(e.key, current);
    if (n === undefined) return;
    if (!roving) {
      if (e.key.startsWith('Arrow')) outcome = { kind: 'no-arrows' };
      return;
    }
    e.preventDefault();
    moveTo(n);
  }

  function press(id: ToolId, n: number, el: HTMLElement) {
    current = n;
    const why = idle(id);
    if (why) {
      outcome = { kind: 'refused', text: why };
      void announce(why);
      playTactile(el, 'miss', 0.4);
      return;
    }
    if (id === 'smaller') size -= 1;
    else if (id === 'larger') size += 1;
    else if (id === 'clear') {
      on = [];
      size = START_SIZE;
    } else on = on.includes(id) ? on.filter((other) => other !== id) : [...on, id];
    playTactile(el, 'select', 0.4);
  }

  const isStep = (id: ToolId): boolean => id === 'smaller' || id === 'larger' || id === 'clear';

  /** The Tab under the notice: the next stop in it, and after the text the title again. */
  function pressTab() {
    if (!editorEl) return;
    const all = [...editorEl.querySelectorAll<HTMLElement>('[data-stop]')].filter((el) => el.tabIndex >= 0);
    focusFromKeys(all[(lastEl ? all.indexOf(lastEl) : -1) + 1] ?? all[0], 'tab');
  }

  function pressArrow(key: 'ArrowLeft' | 'ArrowRight') {
    const from = toolEls.findIndex((el) => el === lastEl);
    if (roving && from >= 0) {
      moveTo(nextTool(key, from) ?? from);
      return;
    }
    outcome = { kind: from < 0 ? 'not-yet' : 'no-arrows' };
    if (lastEl) focusFromKeys(lastEl, 'back');
  }

  function onFieldPointer(e: PointerEvent) {
    if (e.currentTarget instanceof HTMLElement) e.currentTarget.removeAttribute('inputmode');
  }
</script>

{#snippet badge(stop: string)}
  {#if visits[stop]}<span class="rf-badge" aria-hidden="true">{visits[stop]}</span>{/if}
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="rf" class:is-roving={roving} bind:this={rootEl} onfocusout={onLeave}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="rf-editor"
    bind:this={editorEl}
    onfocusin={onFocusIn}
    onfocusout={onFocusOut}
    onkeydown={onKeyDown}
    onpointerdown={() => (by = null)}
  >
    <div class="rf-title">
      <input
        type="text"
        aria-label="Title"
        autocomplete="off"
        data-stop="title"
        data-name="Title"
        bind:value={title}
        onpointerdown={onFieldPointer}
      />
    </div>
    <!-- svelte-ignore a11y_interactive_supports_focus -->
    <div class="rf-tools" role={roving ? 'toolbar' : 'group'} aria-label="Text formatting" onkeydown={onToolKey}>
      {#each TOOLS as tool, n (tool.id)}
        <button
          type="button"
          class="rf-tool"
          aria-label={tool.name}
          title={tool.name}
          aria-pressed={isStep(tool.id) ? undefined : on.includes(tool.id)}
          aria-disabled={idle(tool.id) ? 'true' : undefined}
          tabindex={roving && n !== current ? -1 : 0}
          data-stop={tool.id}
          data-name={tool.name}
          bind:this={toolEls[n]}
          onclick={(e) => press(tool.id, n, e.currentTarget)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d={tool.icon} /></svg>
          {@render badge(tool.id)}
        </button>
      {/each}
    </div>
    <div class="rf-text" class:is-lit={on.includes('highlight')}>
      <textarea
        aria-label="Text"
        rows="4"
        data-stop="text"
        data-name="Text"
        {style}
        bind:value={text}
        onpointerdown={onFieldPointer}
      ></textarea>
      {@render badge('text')}
    </div>
  </div>

  <div class="rf-row">
    <div class="ui-meter rf-meter">
      <span class="ui-meter-dot" class:is-lit={where !== NOWHERE}></span>
      <span class="ui-meter-label">Focus</span>
      <span class="rf-where">{where}</span>
    </div>
    <div class="rf-keys">
      <button type="button" class="ui-btn ui-btn-sm" aria-label="Press Tab" onclick={pressTab}>Tab</button>
      <button type="button" class="ui-btn ui-btn-sm rf-arrow" aria-label="Press Left Arrow" onclick={() => pressArrow('ArrowLeft')}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7 4 3 8l4 4" /></svg>
      </button>
      <button type="button" class="ui-btn ui-btn-sm rf-arrow" aria-label="Press Right Arrow" onclick={() => pressArrow('ArrowRight')}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
      </button>
    </div>
  </div>

  <p class="ui-stats">
    <span class="ui-stat">
      Tab presses
      <span class="ui-count" class:is-ok={reached && roving} class:is-error={reached && !roving}>{tabs}</span>
    </span>
    <span class="ui-stat">
      Stops in the toolbar
      <span class="ui-count" class:is-ok={reached && roving} class:is-error={reached && !roving}>{stops}</span>
    </span>
  </p>

  <p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
    <span>
      {hint.text}
      {#if hint.keys}
        <span class="ui-hint-pointer">{hint.keys[0]}</span>
        <span class="ui-hint-touch">{hint.keys[1]}</span>
      {/if}
    </span>
  </p>

  <p class="vh" aria-live="polite">{statusText}</p>
</div>

<style>
  .rf {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .rf-editor {
    flex: 1 0 auto;
    display: flex;
    flex-direction: column;
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  .rf-title,
  .rf-text {
    position: relative;
    display: flex;
  }

  .rf-title input,
  .rf-text textarea {
    width: 100%;
    min-width: 0;
    border: 0;
    border-radius: var(--r-control);
    background: none;
    color: var(--ui-ink);
    font-family: inherit;
    caret-color: var(--ui-accent);
  }

  .rf-title input {
    height: 46px;
    padding: 0 14px;
    font-size: 1rem;
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .rf-text {
    flex: 1;
    border-radius: 0 0 var(--r-well) var(--r-well);
  }

  .rf-text textarea {
    min-height: 116px;
    padding: 12px 14px;
    resize: none;
  }

  .rf-text.is-lit textarea {
    background: var(--ui-accent-strong);
  }

  .rf-tools {
    display: flex;
    padding: 0 4px;
    background: var(--ui-sunken);
    box-shadow:
      inset 0 1px 0 var(--ui-line),
      inset 0 -1px 0 var(--ui-line),
      inset 1px 0 0 var(--ui-line),
      inset -1px 0 0 var(--ui-line);
  }

  /* The whole toolbar lights up while focus is in it, which says the arrow keys work here. */
  .is-roving .rf-tools:focus-within {
    background: var(--ui-accent-soft);
    box-shadow: inset 0 0 0 1px var(--ui-accent);
  }

  .rf-tool {
    position: relative;
    flex: 1 1 0;
    display: grid;
    place-items: center;
    min-width: 0;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: var(--r-control);
    background: none;
    color: var(--ui-ink);
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  /* The face is smaller than the button, so neighbours do not touch and the press is 44 px tall. */
  .rf-tool::before {
    content: '';
    position: absolute;
    inset: 7px 1px;
    border-radius: 8px;
    transition: background-color var(--t-quick) ease;
  }

  .rf-tool svg {
    position: relative;
    width: 17px;
    height: 17px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (hover: hover) {
    .rf-tool:hover::before {
      background: var(--ui-line);
    }
  }

  .rf-tool:active svg {
    transform: scale(0.92);
  }

  .rf-tool[aria-pressed='true'] {
    color: var(--ui-accent);
  }

  .rf-tool[aria-pressed='true']::before {
    background: var(--ui-accent-strong);
  }

  .rf-tool[aria-disabled='true'] {
    cursor: default;
  }

  .rf-tool[aria-disabled='true'] svg {
    opacity: 0.4;
  }

  /* A ring however focus arrived: browsers draw none on a button focused from a click, as the keys below do. */
  .rf-editor :focus {
    outline: none;
  }

  .rf-tool:focus::before {
    outline: 3px solid var(--ui-accent);
    outline-offset: -1px;
  }

  .rf-title input:focus,
  .rf-text textarea:focus {
    box-shadow: inset 0 0 0 3px var(--ui-accent);
  }

  .rf-badge {
    position: absolute;
    top: -3px;
    left: 50%;
    z-index: 2;
    display: grid;
    place-items: center;
    min-width: 17px;
    height: 17px;
    padding: 0 4px;
    border-radius: var(--r-pill);
    background: var(--ui-ink);
    box-shadow: 0 0 0 2px var(--ui-surface);
    color: var(--ui-surface);
    font-size: 10px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    translate: -50% 0;
    pointer-events: none;
  }

  .rf-text .rf-badge {
    top: auto;
    right: 10px;
    bottom: 10px;
    left: auto;
    translate: none;
  }

  .is-roving .rf-badge {
    background: var(--ui-accent);
    color: #fff;
  }

  .rf-row {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-width: 0;
  }

  .rf-meter {
    flex: 1;
    min-width: 0;
  }

  .rf-where {
    min-width: 0;
    overflow: hidden;
    color: var(--ui-ink);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .rf-keys {
    flex: none;
    display: flex;
    gap: 6px;
  }

  .rf-keys .ui-btn {
    touch-action: manipulation;
  }

  .rf-arrow {
    width: 40px;
    padding: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .rf-tool:active svg {
      transform: none;
    }
  }
</style>
