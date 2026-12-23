<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { GIFT_PRICE, ITEM, PRESSES, pounds, quoted } from './basket';

  interface Props {
    /** button: only the buttons refuse selection. group: the whole stepper and the label do, and the number does not. */
    mode: 'button' | 'group';
    showState?: boolean;
    /** Called when a visitor acts in this window. */
    ontake: () => void;
  }

  type Zone = 'plus' | 'minus' | 'gap' | 'gift' | 'text';

  let { mode, showState = false, ontake }: Props = $props();

  const uid = $props.id();

  let stageEl: HTMLDivElement | undefined = $state();
  let stepperEl: HTMLDivElement | undefined = $state();
  let minusEl: HTMLButtonElement | undefined = $state();
  let plusEl: HTMLButtonElement | undefined = $state();
  let leftEl: HTMLSpanElement | undefined = $state();

  let quantity = $state<number>(ITEM.start);
  let gift = $state(false);
  /** What is selected in this window right now, read from the browser. */
  let picked = $state('');
  /** The selection came from pressing a control, not from choosing the text. */
  let stray = $state(false);
  let note = $state<{ text: string; tone?: 'hit' | 'miss' }>({ text: '' });
  let said = $state('');
  let ghost = $state<{ x: number; y: number; down: boolean } | null>(null);

  const atMin = $derived(quantity <= ITEM.min);
  const atMax = $derived(quantity >= ITEM.max);
  const total = $derived(quantity * ITEM.price + (gift ? GIFT_PRICE : 0));

  /** Two quick taps are no double-click, so touch is not judged as one. */
  let touch = false;
  let press: { zone: Zone; off: boolean; before: string; count: number } | null = null;
  let sayTimer: ReturnType<typeof setTimeout> | undefined;
  /** Each run of the tray has a number, so a newer one or a reset ends it. */
  let plays = 0;
  let playing = false;

  const refuses = (el: Element) => {
    const style = getComputedStyle(el);
    return (style.userSelect || style.webkitUserSelect) === 'none';
  };

  /** Only the part in this window, without what cannot be selected: a selection can run on past it. */
  function selectedText(): string {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !stageEl) return '';
    const range = selection.getRangeAt(0);
    if (!range.intersectsNode(stageEl)) return '';
    let text = '';
    if (stageEl.contains(range.startContainer) && stageEl.contains(range.endContainer)) {
      text = selection.toString();
    } else {
      const nodes = document.createTreeWalker(stageEl, NodeFilter.SHOW_TEXT);
      while (nodes.nextNode()) {
        const node = nodes.currentNode as Text;
        if (!range.intersectsNode(node) || !node.parentElement || refuses(node.parentElement)) continue;
        const start = node === range.startContainer ? range.startOffset : 0;
        const end = node === range.endContainer ? range.endOffset : node.length;
        text += ` ${node.data.slice(start, end)}`;
      }
    }
    return text.replace(/\s+/g, ' ').trim();
  }

  /** Read out once the presses stop. The tray reads both results out itself, so a run stays quiet. */
  function tell(text: string, tone?: 'hit' | 'miss') {
    if (tone && text !== note.text && stageEl) playTactile(stageEl, tone === 'miss' ? 'miss' : 'select', 0.5);
    note = { text, tone };
    clearTimeout(sayTimer);
    said = '';
    if (!playing && text) sayTimer = setTimeout(() => (said = text), 600);
  }

  function step(by: number) {
    quantity = Math.min(ITEM.max, Math.max(ITEM.min, quantity + by));
  }

  function onStep(e: MouseEvent, by: number) {
    step(by);
    if (touch || e.detail < 2) return;
    const stopped = by > 0 ? atMax : atMin;
    tell(stopped ? `Stopped at ${quantity}. Press twice more, quickly.` : `Set to ${quantity}. Keep pressing until it stops.`);
  }

  const within = (el: Element | undefined, x: number, y: number) => {
    const box = el?.getBoundingClientRect();
    return !!box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  };

  /** A button that is off lets the press through to the group, so it is found by where it is drawn. */
  function zoneAt(e: MouseEvent): Zone {
    const target = e.target as Element;
    if (target.closest('.gift')) return 'gift';
    if (!stepperEl?.contains(target) || target.closest('.n')) return 'text';
    if (within(plusEl, e.clientX, e.clientY)) return 'plus';
    if (within(minusEl, e.clientX, e.clientY)) return 'minus';
    return 'gap';
  }

  function onMouseDown(e: MouseEvent) {
    if (touch || e.button !== 0) return;
    const zone = zoneAt(e);
    press = { zone, off: (zone === 'plus' && atMax) || (zone === 'minus' && atMin), before: selectedText(), count: e.detail };
  }

  function onMouseUp() {
    if (!press) return;
    const { zone, off, before, count } = press;
    press = null;
    const text = selectedText();
    if (zone === 'text') {
      stray = false;
      if (text && text !== before) tell(`Selected ${quoted(text)} from the text itself, ready to copy.`);
      return;
    }
    const made = text !== before ? text : '';
    if (made) stray = true;
    // More presses on a selection that presses made leave it, and the line that says so, as they are.
    if (count > 1 && (made || !stray)) report(zone, off, made, text !== '');
  }

  /** `text` is what the presses selected, or nothing. `had`: text chosen earlier is still selected. */
  function report(zone: Exclude<Zone, 'text'>, off: boolean, text: string, had = false) {
    const end = text ? `and that selected ${quoted(text)}.` : `and nothing ${had ? 'new ' : ''}was selected.`;
    const tone = text ? 'miss' : mode === 'group' ? 'hit' : undefined;
    if (zone === 'gift') tell(`Pressed Gift wrap twice, ${end}`, tone);
    else if (zone === 'gap') tell(`Pressed twice beside a button, ${end}`, tone);
    else if (off) tell(`Pressed ${zone === 'plus' ? '+' : '−'} after it stopped at ${quantity}, ${end}`, tone);
  }

  function onSelectionChange() {
    picked = selectedText();
    if (!picked) stray = false;
  }

  /** Ends the tray's run where it is. */
  export function stop() {
    plays += 1;
    playing = false;
    ghost = null;
  }

  const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

  /**
   * The tray's presses, for a screen with no mouse. A page cannot send a double-click that
   * selects, so a press the group receives selects the text a browser would, if the group's
   * own CSS lets a selection start there.
   */
  export async function play(): Promise<string> {
    stop();
    const run = plays;
    playing = true;
    quantity = ITEM.start;
    tell('');
    await tick();
    if (!stageEl || !stepperEl || !plusEl || !leftEl) return '';

    const still = prefersReducedMotion.current;
    const stage = stageEl.getBoundingClientRect();
    const plus = plusEl.getBoundingClientRect();
    const end = { x: plus.left + plus.width / 2 - stage.left, y: plus.top + plus.height / 2 - stage.top };
    const from = { x: end.x + 60, y: end.y + 70 };

    const begun = performance.now();
    for (let t = still ? 1 : 0; ; ) {
      const left = (1 - t) ** 3;
      ghost = { x: end.x + (from.x - end.x) * left, y: end.y + (from.y - end.y) * left, down: false };
      if (t >= 1) break;
      await new Promise(requestAnimationFrame);
      if (run !== plays) return '';
      t = Math.min(1, (performance.now() - begun) / 480);
    }

    for (let i = 0; i < PRESSES; i++) {
      await pause(120);
      if (run !== plays) return '';
      ghost = { ...end, down: true };
      if (atMax) {
        const quiet = refuses(stepperEl);
        if (!quiet) {
          window.getSelection()?.selectAllChildren(leftEl);
          stray = true;
        }
        report('plus', true, quiet ? '' : selectedText());
      } else {
        step(1);
      }
      await pause(90);
      if (run !== plays) return '';
      ghost = { ...end, down: false };
    }
    const result = note.text;
    playing = false;
    await pause(420);
    if (run !== plays) return '';
    ghost = null;
    return result;
  }

  onDestroy(() => {
    clearTimeout(sayTimer);
    plays += 1;
  });
</script>

<svelte:document onselectionchange={onSelectionChange} onmouseup={onMouseUp} />

<div
  class="stage ui-well is-{mode}"
  class:is-shown={showState}
  role="presentation"
  bind:this={stageEl}
  onkeydown={ontake}
  onpointerdowncapture={(e) => {
    touch = e.pointerType === 'touch';
    ontake();
  }}
  onmousedowncapture={onMouseDown}
>
  <div class="item">
    <span class="tile" aria-hidden="true">
      <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.2" /><path d="M9 9.2h.01M14.6 8.6h.01M12 12.4h.01M8.8 15h.01M15.2 14.6h.01" /></svg>
    </span>
    <span class="what">
      <span class="name" id={`${uid}-name`}>{ITEM.name}</span>
      <span class="muted">{pounds(ITEM.price)} a box</span>
    </span>
    <span class="sum">{pounds(quantity * ITEM.price)}</span>
  </div>

  <div class="buy">
    <div class="stepper" role="group" aria-labelledby={`${uid}-name`} bind:this={stepperEl}>
      <!-- aria-disabled, not disabled, so a button that reaches its limit keeps focus. -->
      <button type="button" class="ui-btn round" aria-label="One fewer" aria-disabled={atMin} bind:this={minusEl} onclick={(e) => onStep(e, -1)}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9" /></svg>
      </button>
      <output class="n">{quantity}</output>
      <button
        type="button"
        class="ui-btn round"
        aria-label="One more"
        aria-disabled={atMax}
        aria-describedby={`${uid}-left`}
        bind:this={plusEl}
        onclick={(e) => onStep(e, 1)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9" /></svg>
      </button>
    </div>
    <span class="muted left" id={`${uid}-left`} bind:this={leftEl}>Only {ITEM.max} left</span>
  </div>

  <label class="gift">
    <input type="checkbox" class="box" bind:checked={gift} />
    Gift wrap for {pounds(GIFT_PRICE)}
  </label>

  <p class="total"><span>Total</span> <span>{pounds(total)}</span></p>

  {#if ghost}
    <svg class="ghost" class:is-down={ghost.down} viewBox="0 0 24 24" aria-hidden="true" style:left={`${ghost.x}px`} style:top={`${ghost.y}px`}>
      <path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z" />
    </svg>
  {/if}
</div>

{#if mode === 'group'}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="swatch" aria-hidden="true"></span>
    <span class="ui-meter-label">Presses here select nothing</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">
    Selected
    <span class="ui-count picked" class:is-error={stray && picked !== ''} class:is-ok={note.tone === 'hit' && picked === ''}>{picked || 'none'}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={note.tone === 'hit'} class:is-miss={note.tone === 'miss'} aria-hidden={said ? 'true' : undefined}>
  {#if note.text}
    <span>{note.text}</span>
  {:else}
    <span class="ui-hint-pointer">Press + quickly until it stops, and then twice more. Then double-click Gift wrap.</span>
    <span class="ui-hint-touch">Press the + button below the cards. Two quick taps select nothing here, so this needs a mouse.</span>
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .stage {
    position: relative;
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    justify-content: space-between;
    gap: 18px;
    padding: 14px;
    overflow: hidden;
  }

  /* The browser's own selection colour, in both cards. */
  .stage ::selection {
    background: Highlight;
    color: HighlightText;
  }

  .item,
  .buy,
  .total {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .tile {
    display: grid;
    flex: none;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 9px;
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
  }

  .tile svg {
    width: 28px;
    height: 28px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .what {
    display: grid;
    flex: 1 1 auto;
    min-width: 0;
    line-height: 1.35;
  }

  .name,
  .sum,
  .total {
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .sum,
  .total {
    font-variant-numeric: tabular-nums;
  }

  .muted {
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .stepper {
    display: flex;
    align-items: center;
    gap: 10px;
    border-radius: 14px;
  }

  .n {
    min-width: 28px;
    font-size: 1.25rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  /* Both cards: the button as component libraries ship it. Off, it lets presses through to what is behind it. */
  .round {
    width: 44px;
    padding: 0;
    touch-action: manipulation;
    -webkit-user-select: none;
    user-select: none;
  }

  .round[aria-disabled='true'] {
    opacity: 0.45;
    pointer-events: none;
  }

  /* The detail: the group and the label refuse selection, gaps included, and the number does not. */
  .is-group .stepper,
  .is-group .gift {
    -webkit-user-select: none;
    user-select: none;
  }

  .is-group .n {
    -webkit-user-select: text;
    user-select: text;
  }

  .stepper,
  .gift {
    outline: 1.5px dashed transparent;
    outline-offset: 4px;
    transition: outline-color var(--t-quick) ease;
  }

  .is-shown .stepper,
  .is-shown .gift {
    outline-color: var(--ui-accent-vivid);
  }

  .gift {
    display: flex;
    align-items: center;
    align-self: flex-start;
    gap: 10px;
    min-height: 44px;
    padding-right: 10px;
    border-radius: var(--r-control);
    font-weight: 500;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .box {
    -webkit-appearance: none;
    appearance: none;
    flex: none;
    width: 20px;
    height: 20px;
    margin: 0 0 0 2px;
    border-radius: var(--r-chip);
    background: var(--ui-surface) center / 14px 14px no-repeat;
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ui-muted) 80%, transparent);
    cursor: pointer;
  }

  .box:checked {
    background-color: var(--ui-accent);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 14'%3E%3Cpath d='M3 7.3 5.7 10 11 4.4' fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    box-shadow: none;
  }

  .total {
    justify-content: space-between;
    padding-top: 12px;
    border-top: 1px solid var(--ui-line);
  }

  .swatch {
    flex: none;
    width: 18px;
    height: 14px;
    border: 1.5px dashed var(--ui-accent-vivid);
    border-radius: 5px;
  }

  .picked {
    min-width: 7em;
    max-width: 16em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ghost {
    position: absolute;
    z-index: 3;
    width: 24px;
    height: 24px;
    margin: -2px 0 0 -4px;
    fill: #111922;
    stroke: #fff;
    stroke-width: 1.8;
    stroke-linejoin: round;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
    pointer-events: none;
    transform-origin: 4px 2px;
    transition: transform var(--t-press) var(--ease-press);
  }

  .ghost.is-down {
    transform: scale(0.86);
  }
</style>
