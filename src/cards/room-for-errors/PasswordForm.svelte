<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { RULES, isStrong } from './password';

  interface Props {
    /** `push`: the message takes its room when it appears. `reserve`: the room is kept from the start. */
    mode: 'push' | 'reserve';
    showState?: boolean;
  }

  type How = 'pointer' | 'keyboard';

  type Outcome =
    | { kind: 'lost'; moved: number }
    | { kind: 'off' }
    | { kind: 'checked'; how: How; moved: number; before: boolean }
    | { kind: 'saved'; how: How };

  interface Point {
    x: number;
    y: number;
  }

  interface Marks {
    from: Point;
    to: Point | null;
    /** Where Save was when the press began. */
    was: { x: number; y: number; w: number; h: number };
    moved: number;
    on: boolean | null;
  }

  let { mode, showState = false }: Props = $props();

  const steady = $derived(mode === 'reserve');
  const prefix = $derived(`ssb-${mode}`);

  let stageEl: HTMLDivElement | undefined = $state();
  let inputEl: HTMLInputElement | undefined = $state();
  let saveEl: HTMLButtonElement | undefined = $state();

  let value = $state('');
  let shown = $state(false);
  let outcome = $state<Outcome | null>(null);
  let presses = $state(0);
  let lost = $state(0);
  let marks = $state<Marks | null>(null);
  let said = $state('');
  let statusText = $state('');

  /** The press on Save that is still down: its pointer, and where it and Save's top were, in the stage. */
  let down: { id: number; at: Point; top: number } | null = null;
  /** The press on Save ended on it, so the submit that follows came from a pointer, not a key. */
  let pointerClick = false;
  /** Where the pointer came up, while the click that follows has yet to say where it went. */
  let lifted: Point | null = null;
  let noClickTimer = 0;
  /** Whether the message showed when Save was pressed, and how far Save moved before the click. */
  let shownAtPress = false;
  let lastMoved = 0;

  const missing = $derived(RULES.filter((rule) => !rule.test(value)).map((rule) => rule.label.toLowerCase()));

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } | null => {
    if (!outcome) return null;
    switch (outcome.kind) {
      case 'lost':
        return {
          text: `No click: Save moved ${Math.abs(outcome.moved)}\u00a0px ${outcome.moved > 0 ? 'down' : 'up'} as you pressed, so the click went to the form.`,
          tone: 'miss',
        };
      case 'off':
        return { text: 'No click: you let go off Save.' };
      case 'checked':
        if (outcome.how === 'keyboard') return { text: 'Checked from the keyboard, which does not aim at where Save is.' };
        if (steady) return { text: 'Clicked: Save stayed put, so it checked the password.', tone: 'hit' };
        if (outcome.moved !== 0) return { text: 'Clicked: you followed Save to where it moved.' };
        return outcome.before
          ? { text: 'Clicked: the message was already showing, so Save did not move.' }
          : { text: 'Clicked: the field was empty, so no message showed until Save checked it.' };
      case 'saved':
        if (outcome.how === 'keyboard') return { text: 'Saved from the keyboard.' };
        return steady
          ? { text: 'Saved: Save stayed put and the click landed.', tone: 'hit' }
          : { text: 'Saved: there was no message, so Save did not move.' };
    }
  });

  function say(text: string) {
    statusText = '';
    void tick().then(() => (statusText = text));
  }

  /** Where an element is laid out in the stage, leaving out transforms such as a button's press. */
  function rect(el: HTMLElement) {
    let x = 0;
    let y = 0;
    let at: HTMLElement | null = el;
    while (at && at !== stageEl) {
      x += at.offsetLeft;
      y += at.offsetTop;
      at = at.offsetParent as HTMLElement | null;
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }

  function stagePoint(clientX: number, clientY: number): Point {
    const stage = stageEl?.getBoundingClientRect();
    return { x: clientX - (stage?.left ?? 0), y: clientY - (stage?.top ?? 0) };
  }

  /** What a form that checks on leaving does when the field loses focus. */
  function onBlur() {
    if (value === '' || shown === !isStrong(value)) return;
    shown = !isStrong(value);
    if (shown) said = `Password needs ${missing.join(' and ')}.`;
  }

  function onInput() {
    marks = null;
    outcome = null;
    if (shown && (value === '' || isStrong(value))) {
      shown = false;
      said = value === '' ? '' : 'Password is strong enough.';
    }
  }

  function press(id: number, at: Point) {
    if (!saveEl) return;
    const was = rect(saveEl);
    clearTimeout(noClickTimer);
    down = { id, at, top: was.y };
    lifted = null;
    pointerClick = false;
    shownAtPress = shown;
    presses += 1;
    marks = { from: at, to: null, was, moved: 0, on: null };
  }

  /** Settles a press: `on` is whether the click went to Save. */
  function release(at: Point, on: boolean) {
    clearTimeout(noClickTimer);
    if (!down || !saveEl || !marks) return;
    const moved = Math.round(rect(saveEl).y - down.top);
    marks = { ...marks, to: at, moved, on };
    lastMoved = moved;
    down = null;
    lifted = null;
    if (on) {
      pointerClick = true;
      return;
    }
    if (moved !== 0) {
      lost += 1;
      outcome = { kind: 'lost', moved };
      if (stageEl) playTactile(stageEl, 'miss', 0.7);
    } else {
      outcome = { kind: 'off' };
    }
    say(hint?.text ?? '');
  }

  /** A right or middle button opens a menu or scrolls; neither presses Save. */
  const otherButton = (e: PointerEvent) => e.pointerType === 'mouse' && e.button !== 0;

  function onSavePointerDown(e: PointerEvent) {
    if (!e.isPrimary || otherButton(e)) return;
    press(e.pointerId, stagePoint(e.clientX, e.clientY));
  }

  /**
   * Where the press was let go. Whether Save gets the click is settled by the click itself: a
   * touch sends its mouse events and click only after the finger lifts, by when Save may have moved.
   */
  function onWindowPointerUp(e: PointerEvent) {
    if (!down || e.pointerId !== down.id) return;
    lifted = stagePoint(e.clientX, e.clientY);
    clearTimeout(noClickTimer);
    // A release that sends no click at all, such as one outside the window, counts as let go off Save.
    noClickTimer = window.setTimeout(() => lifted && release(lifted, false), 700);
  }

  function onWindowClick(e: MouseEvent) {
    if (!down || !lifted || !saveEl) return;
    const target = e.target instanceof Node ? e.target : null;
    const at = e.detail > 0 ? stagePoint(e.clientX, e.clientY) : lifted;
    release(at, !!target && saveEl.contains(target));
  }

  function onWindowPointerCancel(e: PointerEvent) {
    if (!down || e.pointerId !== down.id) return;
    clearTimeout(noClickTimer);
    down = null;
    lifted = null;
    marks = null;
  }

  function settle(how: How) {
    const strong = isStrong(value);
    const before = how === 'pointer' ? shownAtPress : shown;
    const moved = how === 'pointer' ? lastMoved : 0;
    shown = !strong;
    outcome = strong ? { kind: 'saved', how } : { kind: 'checked', how, moved, before };
    if (stageEl) playTactile(stageEl, strong ? 'select' : 'miss', strong ? 1 : 0.5);
    say(strong ? (hint?.text ?? 'Saved.') : `Not saved: password needs ${missing.join(' and ')}.`);
    if (!strong) inputEl?.focus();
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    const how: How = pointerClick ? 'pointer' : 'keyboard';
    pointerClick = false;
    if (how === 'keyboard') marks = null;
    settle(how);
  }

  onDestroy(() => clearTimeout(noClickTimer));
</script>

<svelte:window onpointerup={onWindowPointerUp} onclick={onWindowClick} onpointercancel={onWindowPointerCancel} />

<div class="ssb">
  <div class="ssb-stage" bind:this={stageEl}>
    <form class="ssb-form" novalidate onsubmit={onSubmit}>
      <label class="ui-label" for={`${prefix}-field`}>New password</label>
      <input
        class="ui-field ssb-field"
        id={`${prefix}-field`}
        type="password"
        autocomplete="off"
        data-1p-ignore
        data-lpignore="true"
        enterkeyhint="done"
        aria-invalid={shown ? 'true' : undefined}
        aria-describedby={`${prefix}-message`}
        bind:this={inputEl}
        bind:value
        oninput={onInput}
        onblur={onBlur}
      />
      <div
        class="ssb-message"
        class:is-kept={steady}
        class:is-outlined={steady && showState}
        id={`${prefix}-message`}
      >
        {#if shown}
          <ul class="ssb-rules">
            {#each RULES as rule (rule.label)}
              {@const met = rule.test(value)}
              <li class:is-met={met}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d={met ? 'M3.6 8.4l2.9 2.9 5.9-6.4' : 'M4.8 4.8l6.4 6.4M11.2 4.8l-6.4 6.4'} />
                </svg>
                <span class="vh">{met ? 'Has' : 'Needs'}</span>
                {rule.label}
              </li>
            {/each}
          </ul>
        {:else if steady && showState}
          <span class="ssb-room" aria-hidden="true">Room for the message</span>
        {/if}
      </div>
      <button
        type="submit"
        class="ui-btn ui-btn-primary ssb-save"
        bind:this={saveEl}
        onpointerdown={onSavePointerDown}
      >
        Save password
      </button>
      <p class="vh" role="status">{said}</p>
    </form>

    {#if marks}
      {@const trackY = marks.was.y - 9}
      <svg class="ssb-marks" aria-hidden="true">
        {#if marks.moved !== 0}
          <rect class="ssb-was" x={marks.was.x} y={marks.was.y} width={marks.was.w} height={marks.was.h} rx="10" />
        {/if}
        <line class="ssb-stem" x1={marks.from.x} y1={trackY} x2={marks.from.x} y2={marks.was.y} />
        {#if marks.to}
          <circle class="ssb-halo" cx={marks.to.x} cy={trackY} r="7" />
          <circle class="ssb-to" cx={marks.to.x} cy={trackY} r="7" />
        {/if}
        <circle class="ssb-from" cx={marks.from.x} cy={trackY} r="3.5" />
      </svg>
    {/if}
    {#if marks?.to}
      <p class="ssb-legend" aria-hidden="true">
        <span><svg viewBox="0 0 22 22"><circle class="ssb-from" cx="11" cy="11" r="4" /></svg>Pressed</span>
        <span>
          <svg viewBox="0 0 22 22"><circle class="ssb-halo" cx="11" cy="11" r="8" /><circle class="ssb-to" cx="11" cy="11" r="8" /></svg>
          {marks.on ? 'Let go on Save' : 'Let go off Save'}
        </span>
        {#if marks.moved !== 0}
          <span><svg viewBox="0 0 22 22"><rect class="ssb-was" x="2" y="5" width="18" height="12" rx="4" /></svg>Save was here</span>
        {/if}
      </p>
    {/if}
  </div>

  <p class="ui-stats">
    <span class="ui-stat">Presses on Save <span class="ui-count">{presses}</span></span>
    <span class="ui-stat">
      Clicks lost
      <span class="ui-count" class:is-error={lost > 0} class:is-ok={steady && presses > 0 && lost === 0}>{lost}</span>
    </span>
  </p>

  <p class="ui-hint" class:is-hit={hint?.tone === 'hit'} class:is-miss={hint?.tone === 'miss'}>
    {#if hint}
      <span>{hint.text}</span>
    {:else}
      <span class="ui-hint-pointer">Type a password with no number, then click Save password.</span>
      <span class="ui-hint-touch">Type a password with no number, then tap Save password.</span>
    {/if}
  </p>

  <p class="vh" aria-live="polite">{statusText}</p>
</div>

<style>
  .ssb {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .ssb-stage {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 236px;
  }

  /* Top-aligned, so anything that grows under the field moves Save by all of its height. */
  .ssb-form {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding-top: var(--s-3);
  }

  .ssb-field {
    margin-top: var(--s-2);
  }

  .ssb-message {
    position: relative;
    align-self: stretch;
  }

  /* Two rows of 20 px, a 2 px gap and 20 px above: enough room for the press mark above Save. */
  .ssb-message.is-kept {
    min-height: 62px;
  }

  .ssb-message.is-outlined {
    margin-top: 14px;
    min-height: 48px;
    border-radius: var(--r-chip);
    outline: 1.5px dashed color-mix(in srgb, var(--ui-accent-vivid) 70%, transparent);
  }

  .ssb-message.is-outlined .ssb-rules {
    padding: 3px 8px 0;
  }

  .ssb-room {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: var(--ui-accent-ink);
    font-size: var(--fs-micro);
    font-weight: 600;
  }

  .ssb-rules {
    display: grid;
    gap: 2px;
    margin: 0;
    padding: 20px 0 0;
    list-style: none;
  }

  .ssb-rules li {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-height: 20px;
    color: var(--ui-error);
    font-size: var(--fs-small);
    line-height: 1.2;
  }

  .ssb-rules li.is-met {
    color: var(--ui-ok);
  }

  .ssb-rules svg {
    flex: none;
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .ssb-save {
    min-width: 184px;
    margin-top: 18px;
    touch-action: manipulation;
  }

  .ssb-marks {
    position: absolute;
    inset: 0;
    z-index: 3;
    width: 100%;
    height: 100%;
    overflow: hidden;
    pointer-events: none;
  }

  .ssb-was {
    fill: none;
    stroke: color-mix(in srgb, var(--ui-accent-vivid) 70%, transparent);
    stroke-width: 1.5;
    stroke-dasharray: 4 4;
  }

  .ssb-stem {
    stroke: var(--ui-ink);
    stroke-width: 1.25;
    stroke-dasharray: 2 2;
    opacity: 0.5;
  }

  .ssb-from {
    fill: var(--ui-ink);
    stroke: #fff;
    stroke-width: 2;
  }

  .ssb-halo {
    fill: none;
    stroke: #fff;
    stroke-width: 5;
  }

  .ssb-to {
    fill: none;
    stroke: var(--ui-ink);
    stroke-width: 2;
    stroke-dasharray: 3 3;
  }

  .ssb-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 4px var(--s-3);
    margin-top: auto;
    padding-top: var(--s-3);
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-weight: 600;
  }

  .ssb-legend span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .ssb-legend svg {
    flex: none;
    width: 18px;
    height: 18px;
    overflow: visible;
  }
</style>
