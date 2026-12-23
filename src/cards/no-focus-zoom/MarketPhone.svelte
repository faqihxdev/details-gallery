<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile } from '../../lib/tactile-audio';
  import { LEGIBLE, MARGIN, MARKETS, PACE, PAGE, SAMPLE, times, zoomFor } from './zoom';

  interface Props {
    /** With keeps the field's text at 16 px or more on the phone, whatever size the design asks for. */
    legible: boolean;
    /** The text size the design asks for, in px. */
    text: number;
    showSize?: boolean;
    /** Called when the visitor takes over while the tray is driving. */
    ontakeover?: () => void;
  }

  type Tone = 'hit' | 'miss';

  /** How long Safari may take to open the keyboard and zoom before the page counts as left alone. */
  const SETTLE_MS = 1500;
  /** A mouse has to move this far, in px, before a press is a drag of the page. */
  const SLOP = 4;

  let { legible, text, showSize = false, ontakeover }: Props = $props();

  const uid = $props.id();
  const fieldId = `fz-field-${uid}`;
  const size = $derived(legible ? Math.max(LEGIBLE, text) : text);

  let stageEl: HTMLDivElement | undefined = $state();
  let screenEl: HTMLDivElement | undefined = $state();
  let fieldEl: HTMLInputElement | undefined = $state();
  let findEl: HTMLButtonElement | undefined = $state();

  let value = $state('');
  let near = $state('');
  let zoom = $state(1);
  let driven = $state(false);
  /** The tray's finger tapped the field, which wears its focus ring without taking the visitor's focus. */
  let typing = $state(false);
  let finger = $state<{ x: number; y: number; down: boolean } | null>(null);
  let outcome = $state<{ text: string; tone?: Tone } | null>(null);
  let said = $state('');
  let dragging = $state(false);
  /** The furthest the page was slid sideways since it zoomed, in the drawn phone's px. */
  let slid = 0;

  /** On an iPhone the field is real enough for Safari to zoom this very page, so the drawing leaves it to Safari. */
  let iphone = false;
  let pageScale = $state(1);
  let scaleAtFocus = 1;

  let sayTimer = 0;
  let settleTimer = 0;
  let run = 0;

  /** One or the other: the tray draws its zoom even on an iPhone, where a tap is left to Safari. */
  const shownZoom = $derived(zoom > 1 ? zoom : pageScale);
  const isZoomed = $derived(shownZoom > 1.02);

  function say(line: string, tone?: Tone) {
    outcome = { text: line, tone };
    if (driven) return;
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = line), 60);
  }

  // ---------- The zoom ----------

  /** How much of Find is past the right edge of the screen once the page is at `scale`, from 0 to 1. */
  function hiddenShare(scale: number): number {
    if (!findEl) return 0;
    const right = (PAGE - MARGIN) * scale;
    return Math.min(1, Math.max(0, (right - PAGE) / (findEl.offsetWidth * scale)));
  }

  function zoomIn() {
    const to = zoomFor(size);
    zoom = to;
    slid = 0;
    if (to === 1) {
      say(`The page stayed at 1×, since the field’s text is ${size}\u00a0px.`, 'hit');
      return;
    }
    const hidden = Math.round(hiddenShare(to) * 100);
    say(
      hidden > 0
        ? `The page zoomed to ${times(to)}, and ${hidden}% of Find went off the side. Drag the page to reach it.`
        : `The page zoomed to ${times(to)}, and its right edge went off the side.`,
      'miss',
    );
    if (stageEl) playTactile(stageEl, 'miss', 0.7);
  }

  const safariScale = () => window.visualViewport?.scale ?? 1;

  /** Reads what Safari did to this page after the tap, in place of drawing it. */
  function readPageScale() {
    const now = safariScale();
    pageScale = now;
    if (now > scaleAtFocus * 1.02) say(`Safari zoomed this page to ${times(now)}. Pinch to go back.`, 'miss');
    else if (now < scaleAtFocus * 0.98) say(`Safari took this page back to ${times(now)}.`, 'hit');
    else say(`Safari left this page at ${times(now)}.`, size >= LEGIBLE && now <= 1.02 ? 'hit' : undefined);
  }

  function onFocus() {
    if (driven) ontakeover?.();
    if (!iphone) {
      if (zoom === 1) zoomIn();
      return;
    }
    zoom = 1;
    scaleAtFocus = safariScale();
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(readPageScale, SETTLE_MS);
  }

  function find() {
    clearTimeout(settleTimer);
    // A press can come before the scroll event for the slide that led to it.
    onScroll();
    if (iphone && !driven) pageScale = safariScale();
    const town = value.trim();
    if (town === '') {
      say('Found nothing, since the field was empty.');
      if (findEl) playTactile(findEl, 'miss', 0.8);
      return;
    }
    near = town;
    const away = Math.round(slid);
    if (away > 0) say(`Found ${MARKETS.length} markets, after sliding the page ${away}\u00a0px sideways.`, 'miss');
    else if (isZoomed) say(`Found ${MARKETS.length} markets, with the page still at ${times(shownZoom)}.`, 'miss');
    else say(`Found ${MARKETS.length} markets, and the page never moved.`, 'hit');
    if (findEl) playTactile(findEl, 'select');
  }

  function onSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (driven) ontakeover?.();
    find();
  }

  function onInput() {
    if (driven) ontakeover?.();
    value = fieldEl?.value ?? '';
  }

  // ---------- Sliding the zoomed page ----------

  /** The drawn phone's px per px on screen. */
  const ratio = () => PAGE / (screenEl?.clientWidth || PAGE);

  function onScroll() {
    if (screenEl) slid = Math.max(slid, screenEl.scrollLeft * ratio());
  }

  /** Tab to Find brings all of it into view. A press leaves the page still, so the button stays under the pointer. */
  function onFindFocus() {
    if (driven) ontakeover?.();
    if (screenEl && findEl?.matches(':focus-visible')) screenEl.scrollLeft = screenEl.scrollWidth;
  }

  /** A finger, a wheel and the keyboard scroll the page already. This gives a mouse the same slide. */
  function onPointerDown(event: PointerEvent) {
    if (driven) ontakeover?.();
    const from = event.target as Element;
    if (event.pointerType !== 'mouse' || event.button !== 0 || zoom === 1 || from.closest('input')) return;
    const start = event.clientX;
    const left = screenEl?.scrollLeft ?? 0;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return;
      if (!dragging && Math.abs(e.clientX - start) < SLOP) return;
      dragging = true;
      if (screenEl) screenEl.scrollLeft = left + start - e.clientX;
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      // The click that ends a drag arrives next, and must not press Find.
      if (dragging) setTimeout(() => (dragging = false));
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  function onClickCapture(event: MouseEvent) {
    if (!dragging || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
  }

  // ---------- The tray's finger ----------

  function wait(ms: number, mine: number): Promise<boolean> {
    return new Promise((done) => setTimeout(() => done(mine === run), ms));
  }

  function fingerOn(el: HTMLElement | undefined, down: boolean) {
    if (!el || !stageEl) return;
    const box = el.getBoundingClientRect();
    const stage = stageEl.getBoundingClientRect();
    finger = {
      x: Math.min(box.left + box.width / 2, stage.right - 40) - stage.left,
      y: box.top + box.height / 2 - stage.top,
      down,
    };
  }

  async function tap(el: HTMLElement | undefined, mine: number): Promise<boolean> {
    fingerOn(el, false);
    if (!(await wait(PACE.tap, mine))) return false;
    fingerOn(el, true);
    if (!(await wait(PACE.tap / 2, mine))) return false;
    return true;
  }

  async function slideToFind(mine: number): Promise<boolean> {
    const screen = screenEl;
    if (!screen) return false;
    const to = screen.scrollWidth - screen.clientWidth;
    if (to < 1 || hiddenShare(zoom) === 0) return true;
    if (prefersReducedMotion.current) screen.scrollLeft = to;
    else {
      const start = performance.now();
      while (mine === run) {
        const t = Math.min(1, (performance.now() - start) / (PACE.slide / 2));
        screen.scrollLeft = to * (1 - (1 - t) ** 3);
        if (t === 1) break;
        await new Promise(requestAnimationFrame);
      }
    }
    onScroll();
    return wait(PACE.slide / 2, mine);
  }

  /** Taps the field, types and presses Find through the same code a visitor uses. Gives back the result line. */
  export async function play(): Promise<string> {
    clear();
    driven = true;
    const mine = run;
    if (!(await wait(PACE.start, mine)) || !(await tap(fieldEl, mine))) return '';
    typing = true;
    zoomIn();
    finger = null;
    if (!(await wait(PACE.look, mine))) return '';
    for (const letter of SAMPLE) {
      value += letter;
      if (!(await wait(PACE.key, mine))) return '';
    }
    if (!(await wait(PACE.find, mine)) || !(await slideToFind(mine)) || !(await tap(findEl, mine))) return '';
    find();
    release();
    return outcome?.text ?? '';
  }

  /** Hands the phone back to the visitor as it stands. */
  export function release() {
    run += 1;
    driven = false;
    typing = false;
    finger = null;
  }

  export function clear() {
    release();
    clearTimeout(sayTimer);
    clearTimeout(settleTimer);
    zoom = 1;
    // Resetting the drawing cannot undo a zoom Safari made.
    if (pageScale > 1) pageScale = safariScale();
    slid = 0;
    value = '';
    near = '';
    outcome = null;
    said = '';
    if (fieldEl && document.activeElement === fieldEl) fieldEl.blur();
    if (screenEl) screenEl.scrollLeft = 0;
    // Shrinking the page fires a last scroll event, which is not a slide.
    void tick().then(() => (slid = 0));
  }

  onMount(() => {
    iphone = /iPhone|iPod/.test(navigator.userAgent);
    const viewport = window.visualViewport;
    const onResize = () => {
      if (!viewport) return;
      if (document.activeElement !== fieldEl) {
        // A pinch back after Safari zoomed for this field. Another phone's zoom is not this one's.
        if (pageScale > 1) pageScale = viewport.scale;
        return;
      }
      if (Math.abs(viewport.scale / scaleAtFocus - 1) < 0.02) return;
      clearTimeout(settleTimer);
      settleTimer = window.setTimeout(readPageScale, 200);
    };
    if (iphone) viewport?.addEventListener('resize', onResize);
    return () => {
      run += 1;
      viewport?.removeEventListener('resize', onResize);
      clearTimeout(sayTimer);
      clearTimeout(settleTimer);
    };
  });
</script>

<div class="fz-stage ui-well" bind:this={stageEl}>
  <div class="fz-phone" style:--page={`${PAGE}px`} style:--margin={`${MARGIN}px`}>
    <!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
    <div
      class="fz-screen"
      class:is-zoomed={zoom > 1}
      class:is-dragging={dragging}
      style:--zoom={zoom}
      bind:this={screenEl}
      onscroll={onScroll}
      onpointerdown={onPointerDown}
      onclickcapture={onClickCapture}
    >
      <div class="fz-room">
        <div class="fz-page">
          <p class="fz-top" aria-hidden="true">
            <svg class="fz-mark" viewBox="0 0 24 24"><path d="M4 10.5V20h16v-9.5M3 6.5 5 3h14l2 3.5v1.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z" /></svg>
            Market days
            <svg class="fz-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </p>
          <form class="fz-form" novalidate onsubmit={onSubmit}>
            <label class="fz-label" for={fieldId}>Find a market near you</label>
            <div class="fz-line">
              <div class="fz-field" class:is-driven={typing}>
                <input
                  id={fieldId}
                  type="text"
                  placeholder="Town or postcode"
                  autocomplete="off"
                  enterkeyhint="search"
                  style:font-size={`${size}px`}
                  {value}
                  bind:this={fieldEl}
                  oninput={onInput}
                  onfocus={onFocus}
                />
              </div>
              <button type="submit" class="ui-btn ui-btn-primary fz-find" bind:this={findEl} onfocus={onFindFocus}>Find</button>
              {#if legible}
                <span class="fz-size" class:is-off={!showSize} aria-hidden="true"><span>{size} px text, no zoom</span></span>
              {/if}
            </div>
          </form>
          <p class="fz-near">{near ? `Near ${near}` : 'This week'}</p>
          <ul class="fz-list">
            {#each MARKETS as market (market.name)}
              <li><b>{market.name}</b> <span>{near ? market.far : market.day}</span></li>
            {/each}
          </ul>
        </div>
      </div>
    </div>
    <p class="fz-status" aria-hidden="true">
      <span>9:41</span>
      <i class="fz-island"></i>
      <svg viewBox="0 0 28 14"><rect x="1" y="1" width="23" height="12" rx="4" /><path d="M26.5 5v4" /><rect class="fz-charge" x="3.5" y="3.5" width="15" height="7" rx="2" /></svg>
    </p>
  </div>
  {#if finger}
    <i class="fz-finger" class:is-down={finger.down} style:left={`${finger.x}px`} style:top={`${finger.y}px`} aria-hidden="true"></i>
  {/if}
</div>

<p class="ui-stats">
  <span class="ui-stat">Field text <span class="ui-count">{size} px</span></span>
  <span class="ui-stat">
    Page zoom
    <span class="ui-count" class:is-error={isZoomed} class:is-ok={!isZoomed && outcome?.tone === 'hit'}>{times(shownZoom)}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    {outcome.text}
  {:else}
    <span class="ui-hint-pointer">Click the field, type a town and press Find.</span>
    <span class="ui-hint-touch">Tap the field, type a town and press Find.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  /* The phone runs out of the foot of the stage, so its page is large enough to read. The page is laid
     out at an iPhone's own width and drawn at --s, so the text sizes in it are the real ones. */
  .fz-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 316px;
    overflow: clip;
    container-type: size;
  }

  .fz-phone {
    --s: tan(atan2(100cqw, 440px));
    position: absolute;
    left: calc(var(--s) * 13px);
    top: calc(var(--s) * 14px);
    width: calc(var(--s) * 414px);
    height: calc(var(--s) * 860px);
    padding: calc(var(--s) * 12px);
    border-radius: calc(var(--s) * 58px);
    background: #1f2429;
  }

  .fz-screen {
    width: 100%;
    height: 100%;
    overflow: auto hidden;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    border-radius: calc(var(--s) * 46px);
    background: var(--ui-surface);
  }

  .fz-screen.is-zoomed {
    cursor: grab;
    -webkit-user-select: none;
    user-select: none;
  }

  .fz-screen.is-dragging {
    cursor: grabbing;
  }

  .fz-room {
    width: calc(var(--s) * var(--zoom) * var(--page));
    height: 100%;
    overflow: clip;
  }

  .fz-page {
    width: var(--page);
    padding: 54px var(--margin) 0;
    transform: scale(calc(var(--s) * var(--zoom)));
    transform-origin: 0 0;
    transition: transform 300ms var(--ease-settle);
  }

  .fz-status {
    position: absolute;
    left: calc(var(--s) * 12px);
    top: calc(var(--s) * 12px);
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: calc(var(--page) - 1px);
    height: 50px;
    margin: 0;
    padding: 4px 30px 0 40px;
    border-radius: 46px 46px 0 0;
    background: var(--ui-surface);
    font-size: 16px;
    font-weight: 600;
    line-height: 1;
    transform: scale(var(--s));
    transform-origin: 0 0;
    pointer-events: none;
  }

  .fz-island {
    position: absolute;
    left: 50%;
    top: 11px;
    width: 116px;
    height: 32px;
    border-radius: 999px;
    background: #1f2429;
    translate: -50% 0;
  }

  .fz-status svg {
    width: 28px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
  }

  .fz-status .fz-charge {
    fill: currentColor;
    stroke: none;
  }

  .fz-top {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 52px;
    margin: 0;
    font-size: 19px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  .fz-top svg {
    width: 26px;
    height: 26px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .fz-top .fz-mark {
    color: var(--ui-accent);
  }

  .fz-top .fz-menu {
    margin-left: auto;
  }

  .fz-form {
    margin: 8px 0 0;
  }

  .fz-label {
    display: block;
    margin-bottom: 8px;
    font-size: 17px;
    font-weight: 600;
    line-height: 24px;
  }

  .fz-line {
    position: relative;
    display: flex;
    gap: 8px;
  }

  .fz-field {
    position: relative;
    flex: 1;
    min-width: 0;
    height: 48px;
    border-radius: var(--r-control);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  /* However small the phone is drawn, the field and Find are 44 px to a finger. */
  .fz-field input,
  .fz-find::after {
    position: absolute;
    inset: min(0px, (48px - 44px / var(--s)) / 2) 0;
  }

  .fz-field input {
    width: 100%;
    padding: 0 14px;
    border: 0;
    background: none;
    outline: none;
    color: var(--ui-ink);
    caret-color: var(--ui-accent);
    cursor: text;
    -webkit-user-select: text;
    user-select: text;
  }

  .fz-field input::placeholder {
    color: var(--ui-muted);
    opacity: 1;
  }

  .fz-field:has(input:focus-visible),
  .fz-field.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  .fz-find {
    flex: none;
    width: 84px;
    min-height: 48px;
    font-size: 17px;
  }

  .fz-find::after {
    content: "";
  }

  .fz-size {
    position: absolute;
    left: -7px;
    top: -7px;
    width: calc(100% - 78px);
    height: 62px;
    border: 2px dashed var(--ui-accent);
    border-radius: 17px;
    pointer-events: none;
    transition: opacity var(--t-quick) ease;
  }

  .fz-size span {
    position: absolute;
    right: 0;
    top: calc(100% + 6px);
    padding: 0 10px;
    border-radius: 999px;
    background: var(--ui-accent);
    color: #fff;
    font-size: 14px;
    font-weight: 600;
    line-height: 22px;
    white-space: nowrap;
  }

  .fz-size.is-off {
    opacity: 0;
  }

  .fz-near {
    margin: 38px 0 2px;
    overflow: hidden;
    color: var(--ui-muted);
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .fz-list {
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 17px;
  }

  .fz-list li {
    display: flex;
    justify-content: space-between;
    padding: 11px 0;
    border-bottom: 1px solid var(--ui-line);
    line-height: 24px;
  }

  .fz-list b {
    font-weight: 600;
  }

  .fz-list span {
    color: var(--ui-muted);
    font-variant-numeric: tabular-nums;
  }

  .fz-finger {
    position: absolute;
    z-index: 2;
    width: 34px;
    height: 34px;
    margin: -17px 0 0 -17px;
    border: 1px solid #a27d68;
    border-radius: 50%;
    background: rgb(237 203 179 / 72%);
    transform: scale(1.25);
    opacity: 0.5;
    pointer-events: none;
    transition:
      transform var(--t-quick) var(--ease-press),
      opacity var(--t-quick) ease;
  }

  .fz-finger.is-down {
    transform: none;
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .fz-page,
    .fz-finger {
      transition: none;
    }
  }
</style>
