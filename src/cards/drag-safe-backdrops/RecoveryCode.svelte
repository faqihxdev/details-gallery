<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { CODE, quoted } from './code';

  interface Props {
    /** `click` closes on any click the shade receives; `press` only when the press began on the shade too. */
    mode: 'click' | 'press';
    showState?: boolean;
  }

  type Outcome =
    | { kind: 'dropped'; picked: string }
    | { kind: 'spared' }
    | { kind: 'kept'; picked: string }
    | { kind: 'shade' }
    | { kind: 'done' }
    | { kind: 'escape' };

  interface Point {
    x: number;
    y: number;
  }

  let { mode, showState = false }: Props = $props();

  const safe = $derived(mode === 'press');
  const prefix = $derived(`dsb-${mode}`);

  let stageEl: HTMLDivElement | undefined = $state();
  let scrimEl: HTMLDivElement | undefined = $state();
  let dialogEl: HTMLDivElement | undefined = $state();
  let codeEl: HTMLElement | undefined = $state();
  let wellEl: HTMLElement | undefined = $state();
  let stageWidth = $state(0);
  let showEl: HTMLButtonElement | undefined = $state();

  let open = $state(true);
  let outcome = $state<Outcome | null>(null);
  let drags = $state(0);
  let settled = $state(0);
  let statusText = $state('');
  let press = $state<{ from: Point; to: Point | null; inside: boolean } | null>(null);

  /** Where the current press began. The click that follows a release is judged by it. */
  let downOnShade = false;
  let downInDialog = false;
  let upOnShade = false;
  /** The drag already settled at pointerup, so the click after it (if any) is ignored. */
  let settledByDrag = false;
  /** A finger drawing a selection along the code, which a touch screen would otherwise scroll. */
  let fingerSelect: { id: number; anchor: number } | null = null;
  /** What was selected when a mouse let go on the shade, for the click that follows. */
  let pendingPick = '';

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } | null => {
    if (!outcome) return null;
    switch (outcome.kind) {
      case 'dropped':
        return outcome.picked
          ? { text: `Closed when you let go on the shade, before ${quoted(outcome.picked)} could be copied.`, tone: 'miss' }
          : { text: 'Closed when you let go on the shade.', tone: 'miss' };
      case 'spared':
        return { text: 'Still open: this browser sent the shade no click for that drag.' };
      case 'kept':
        return outcome.picked
          ? { text: `Kept open, with ${quoted(outcome.picked)} still selected.`, tone: 'hit' }
          : { text: 'Kept open: the press began in the dialog.', tone: 'hit' };
      case 'shade':
        return safe
          ? { text: 'Closed: the click began and ended on the shade.', tone: 'hit' }
          : { text: 'Closed by a click on the shade.' };
      case 'done':
        return { text: 'Closed with Done.' };
      case 'escape':
        return { text: 'Closed with Escape.' };
    }
  });

  function picked(): string {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !dialogEl?.contains(selection.anchorNode)) return '';
    return selection.toString().replace(/\s+/g, ' ').trim().slice(0, 32);
  }

  function pointIn(e: PointerEvent): Point {
    const box = stageEl?.getBoundingClientRect();
    return { x: e.clientX - (box?.left ?? 0), y: e.clientY - (box?.top ?? 0) };
  }

  function say(text: string) {
    statusText = '';
    void tick().then(() => (statusText = text));
  }

  async function close(why: Outcome) {
    if (!open) return;
    const active = document.activeElement;
    const hadFocus = !active || active === document.body || !!dialogEl?.contains(active);
    open = false;
    outcome = why;
    if (why.kind === 'dropped') settled += 1;
    // Only a click on the shade leaves a press worth marking over the closed dialog.
    if (why.kind !== 'shade') press = null;
    window.getSelection()?.removeAllRanges();
    fingerSelect = null;
    if (stageEl) playTactile(stageEl, why.kind === 'dropped' ? 'miss' : 'panel-close', 0.5);
    say(hint ? `Dialog closed. ${hint.text}` : 'Dialog closed.');
    await tick();
    if (hadFocus) showEl?.focus();
  }

  async function reopen() {
    if (open) return;
    open = true;
    outcome = null;
    press = null;
    statusText = '';
    if (stageEl) playTactile(stageEl, 'panel-open', 0.45);
    await tick();
    dialogEl?.focus();
  }

  function keep(text: string) {
    outcome = { kind: 'kept', picked: text };
    settled += 1;
    if (stageEl) playTactile(stageEl, 'select', 0.4);
    say(hint?.text ?? '');
  }

  /** Character offset in the code under a clientX, clamped to its ends. The code is monospaced and on one line. */
  function offsetAt(x: number): number {
    const text = codeEl?.firstChild;
    if (!text) return 0;
    const range = document.createRange();
    range.selectNodeContents(text);
    const box = range.getBoundingClientRect();
    const each = box.width / CODE.length;
    return Math.max(0, Math.min(CODE.length, Math.round((x - box.left) / each)));
  }

  function selectTo(x: number) {
    const text = codeEl?.firstChild;
    if (!fingerSelect || !text) return;
    window.getSelection()?.setBaseAndExtent(text, fingerSelect.anchor, text, offsetAt(x));
  }

  /** A right or middle button opens a menu or scrolls; neither selects or dismisses. */
  const otherButton = (e: PointerEvent) => e.pointerType === 'mouse' && e.button !== 0;

  function onPointerDown(e: PointerEvent) {
    if (!e.isPrimary || otherButton(e) || !scrimEl || !dialogEl) return;
    const target = e.target as Node;
    downOnShade = target === scrimEl;
    downInDialog = dialogEl.contains(target);
    upOnShade = false;
    settledByDrag = false;
    press = { from: pointIn(e), to: null, inside: downInDialog };

    // Touch screens scroll on a drag rather than select, so a finger in the code's box draws the selection itself.
    if (e.pointerType === 'touch' && wellEl?.contains(target) && target instanceof Element) {
      if (target.hasPointerCapture(e.pointerId)) target.releasePointerCapture(e.pointerId);
      fingerSelect = { id: e.pointerId, anchor: offsetAt(e.clientX) };
      selectTo(e.clientX);
    }
  }

  function onWindowPointerMove(e: PointerEvent) {
    if (fingerSelect && e.pointerId === fingerSelect.id) selectTo(e.clientX);
  }

  function onPointerUp(e: PointerEvent) {
    if (!e.isPrimary || otherButton(e) || !scrimEl || !press) return;
    upOnShade = e.target === scrimEl;
    press = { ...press, to: pointIn(e) };
    const finger = fingerSelect !== null && e.pointerId === fingerSelect.id;
    fingerSelect = null;
    if (!downInDialog || !upOnShade) return;

    drags += 1;
    const text = picked();
    if (safe) {
      settledByDrag = true;
      keep(text);
    } else if (finger) {
      // A lifted finger is not a click, so stand in for the click a mouse release here would send.
      settledByDrag = true;
      void close({ kind: 'dropped', picked: text });
    } else {
      // The click a mouse sends next, aimed at the shade, closes the dialog; until then it stands.
      outcome = { kind: 'spared' };
      pendingPick = text;
    }
  }

  function onWindowPointerUp(e: PointerEvent) {
    if (fingerSelect && e.pointerId === fingerSelect.id) fingerSelect = null;
  }

  function onScrimClick(e: MouseEvent) {
    if (e.target !== e.currentTarget || settledByDrag) return;
    if (!safe) {
      void close(downInDialog && upOnShade ? { kind: 'dropped', picked: pendingPick } : { kind: 'shade' });
      return;
    }
    if (downOnShade && upOnShade) void close({ kind: 'shade' });
  }

  function onDialogKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    void close({ kind: 'escape' });
  }

  // Chrome on Android starts its own selection on a long press, which would fight the finger's.
  onMount(() => {
    const stop = (e: TouchEvent) => {
      if (wellEl?.contains(e.target as Node)) e.preventDefault();
    };
    const el = stageEl;
    el?.addEventListener('touchstart', stop, { passive: false });
    return () => el?.removeEventListener('touchstart', stop);
  });
</script>

<svelte:window onpointermove={onWindowPointerMove} onpointerup={onWindowPointerUp} onpointercancel={onWindowPointerUp} />

<div class="dsb" class:is-marking={safe && showState}>
  <div class="dsb-stage ui-well" bind:this={stageEl} bind:clientWidth={stageWidth}>
    <div class="dsb-page" inert={open}>
      <div class="dsb-bar">
        <h2 class="dsb-title">Security</h2>
      </div>
      <div class="dsb-row">
        <span class="dsb-text">
          <span class="dsb-name">Two-step sign-in</span>
          <span class="dsb-meta">Text message to ••• 482</span>
        </span>
        <span class="dsb-on">On</span>
      </div>
      <div class="dsb-row">
        <span class="dsb-text">
          <span class="dsb-name">Recovery code</span>
          <span class="dsb-meta">Made 2 Dec</span>
        </span>
        <button
          type="button"
          class="ui-btn ui-btn-sm dsb-show"
          aria-haspopup="dialog"
          bind:this={showEl}
          onclick={reopen}
        >
          Show code
        </button>
      </div>
    </div>

    {#if open}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div
        class="dsb-scrim"
        bind:this={scrimEl}
        onpointerdown={onPointerDown}
        onpointerup={onPointerUp}
        onclick={onScrimClick}
      >
        <div
          class="dsb-dialog"
          role="dialog"
          aria-labelledby={`${prefix}-dialog-title`}
          aria-describedby={`${prefix}-dialog-note`}
          tabindex="-1"
          bind:this={dialogEl}
          onkeydown={onDialogKeydown}
        >
          <p class="dsb-dialog-title" id={`${prefix}-dialog-title`}>Recovery code</p>
          <p class="dsb-note" id={`${prefix}-dialog-note`}>Keep it somewhere safe. It signs you in if you lose your phone.</p>
          <p class="dsb-well" bind:this={wellEl}><code class="dsb-code" bind:this={codeEl}>{CODE}</code></p>
          <div class="dsb-actions">
            <button
              type="button"
              class="ui-btn ui-btn-sm ui-btn-primary"
              aria-keyshortcuts="Escape"
              onclick={() => close({ kind: 'done' })}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    {/if}

    {#if safe && showState && press?.to}
      <svg class="dsb-marks" aria-hidden="true">
        <line x1={press.from.x} y1={press.from.y} x2={press.to.x} y2={press.to.y} />
        <circle class="dsb-from" cx={press.from.x} cy={press.from.y} r="4" />
        <circle class="dsb-to" cx={press.to.x} cy={press.to.y} r="7" />
      </svg>
      {@const stageBox = stageEl?.getBoundingClientRect()}
      {@const wellBox = press.inside && open ? wellEl?.getBoundingClientRect() : undefined}
      {@const right = press.from.x > stageWidth / 2}
      <span
        class="dsb-mark-label"
        class:is-in-strip={Boolean(wellBox && stageBox)}
        class:is-right={!wellBox && right}
        class:is-below={!wellBox && press.from.y < 36}
        aria-hidden="true"
        style:left={`${wellBox && stageBox ? wellBox.left - stageBox.left : right ? Math.min(press.from.x, stageWidth - 16) : Math.max(press.from.x, 16)}px`}
        style:top={`${wellBox && stageBox ? wellBox.bottom - stageBox.top + 22 : press.from.y}px`}
      >
        {press.inside ? 'Pressed in the dialog' : 'Pressed on the shade'}
      </span>
    {/if}
  </div>

  <p class="ui-stats">
    <span class="ui-stat">Drags off the dialog <span class="ui-count">{drags}</span></span>
    <span class="ui-stat">
      {safe ? 'Kept open' : 'Closed'}
      <span class="ui-count" class:is-ok={safe && settled > 0} class:is-error={!safe && settled > 0}>{settled}</span>
    </span>
  </p>

  <p class="ui-hint" class:is-hit={hint?.tone === 'hit'} class:is-miss={hint?.tone === 'miss'}>
    {#if hint}
      <span>{hint.text}</span>
    {:else if open}
      <span class="ui-hint-pointer">Drag across the code and past its end, then let go on the shade.</span>
      <span class="ui-hint-touch">Drag a finger along the code and past its end, then lift it on the shade.</span>
    {:else}
      <span>Press Show code to open it again.</span>
    {/if}
  </p>

  <p class="vh" aria-live="polite">{statusText}</p>
</div>

<style>
  .dsb {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .dsb-stage {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 262px;
    overflow: hidden;
    user-select: none;
    -webkit-user-select: none;
  }

  .dsb-bar {
    display: flex;
    align-items: center;
    min-height: 46px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .dsb-title {
    margin: 0;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .dsb-row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 58px;
    padding: 0 var(--well-pad) 0 14px;
  }

  .dsb-row + .dsb-row {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .dsb-text {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 0;
  }

  .dsb-name {
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .dsb-meta {
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    line-height: 1.2;
  }

  .dsb-on {
    padding-right: 6px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .dsb-show {
    flex: none;
    touch-action: manipulation;
  }

  .dsb-scrim {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: grid;
    place-items: center;
    padding: 10px 28px;
    background: rgba(16, 24, 23, 0.46);
    animation: dsb-fade var(--t-quick) ease both;
  }

  .dsb-dialog {
    width: min(100%, 268px);
    padding: 14px;
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    cursor: auto;
    user-select: text;
    -webkit-user-select: text;
    animation: dsb-rise var(--t-settle) var(--ease-settle) both;
  }

  .dsb-dialog-title {
    font-weight: 600;
    letter-spacing: -0.016em;
  }

  .dsb-note {
    margin-top: 4px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.4;
  }

  .dsb-well {
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: var(--r-chip);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  .dsb-well,
  .dsb-code {
    touch-action: none;
    -webkit-touch-callout: none;
  }

  .dsb-code {
    display: block;
    font-family: var(--font-mono);
    font-size: 16px;
    font-weight: 500;
    letter-spacing: 0.04em;
    white-space: nowrap;
  }

  .dsb-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 14px;
  }

  .dsb-actions .ui-btn {
    padding: 0 16px;
  }

  .dsb-marks {
    position: absolute;
    inset: 0;
    z-index: 3;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }

  .dsb-marks line {
    stroke: var(--ui-accent-vivid);
    stroke-width: 2;
    stroke-dasharray: 4 4;
    stroke-linecap: round;
  }

  .dsb-from {
    fill: var(--ui-accent-vivid);
    stroke: #fff;
    stroke-width: 2;
  }

  .dsb-to {
    fill: none;
    stroke: var(--ui-accent-vivid);
    stroke-width: 2;
    stroke-dasharray: 3 3;
  }

  .dsb-mark-label {
    position: absolute;
    z-index: 3;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--ui-accent-ink);
    color: #fff;
    font-size: var(--fs-micro);
    font-weight: 600;
    white-space: nowrap;
    pointer-events: none;
    transform: translate(-12px, calc(-100% - 9px));
  }

  .dsb-mark-label.is-right {
    transform: translate(calc(-100% + 12px), calc(-100% - 9px));
  }

  .dsb-mark-label.is-below {
    transform: translate(-12px, 9px);
  }

  .dsb-mark-label.is-right.is-below {
    transform: translate(calc(-100% + 12px), 9px);
  }

  .dsb-mark-label.is-in-strip {
    transform: none;
  }

  @keyframes dsb-fade {
    from {
      opacity: 0;
    }
  }

  @keyframes dsb-rise {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .dsb-scrim,
    .dsb-dialog {
      animation: none;
    }
  }

  @media (forced-colors: active) {
    .dsb-row + .dsb-row {
      border-top: 1px solid CanvasText;
    }

    .dsb-dialog,
    .dsb-well {
      border: 1px solid CanvasText;
    }
  }
</style>
