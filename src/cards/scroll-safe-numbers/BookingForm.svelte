<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import {
    FIELDS,
    NOTCH,
    NOTCH_SCROLL,
    PRICE,
    clamp,
    count,
    fieldOf,
    pounds,
    startValues,
    totalOf,
    type FieldId,
    type NumberField,
  } from './booking';

  interface Props {
    /** grab: a focused number field takes the wheel, as Chrome's does. scroll: the wheel scrolls. */
    mode: 'grab' | 'scroll';
    showState?: boolean;
    /** Called when the visitor steps into a field while the tray is running. */
    ontakeover?: () => void;
  }

  type Note = { text: string; tone?: 'hit' | 'miss' };

  let { mode, showState = false, ontakeover }: Props = $props();

  const grab = $derived(mode === 'grab');

  let frameEl: HTMLDivElement | undefined = $state();
  let scrollEl: HTMLDivElement | undefined = $state();
  const inputs: Partial<Record<FieldId, HTMLInputElement>> = {};

  let values = $state(startValues());
  /** What the person last typed or stepped with a key: what they meant. */
  let typed = $state(startValues());
  let changed = $state(0);
  let lastChanged = $state<FieldId | null>(null);
  let wheelOnField = $state<FieldId | null>(null);
  let scrolled = $state(0);
  let atTop = $state(true);
  let atEnd = $state(false);
  let interacted = $state(false);
  /** The wheel scrolled the form while no number under it had focus. */
  let wheeledFree = $state(false);
  let outcome = $state<Note | null>(null);
  let said = $state('');
  let lit = $state(false);
  /** The tray's pointer, drawn over the form: it stays put while the form moves under it. */
  let ghost = $state<{ x: number; y: number } | null>(null);
  let drivenAt = $state<FieldId | null>(null);

  let owed = 0;
  /** Where the tray's notches have sent the form, so a notch adds to one still gliding. */
  let target = 0;
  let sayTimer = 0;
  let litTimer = 0;

  const changedField = $derived(lastChanged ? fieldOf(lastChanged) : null);
  const wheelField = $derived(wheelOnField ? fieldOf(wheelOnField) : null);
  const total = $derived(totalOf(values));
  const notches = (n: number) => `${n} ${n === 1 ? 'notch' : 'notches'}`;

  const hint = $derived.by((): Note => {
    if (outcome) return outcome;
    if (grab && changedField) {
      const id = changedField.id;
      return {
        text: `Scrolling changed ${changedField.label} from ${typed[id]} to ${values[id]}, and the form stayed put.`,
        tone: 'miss',
      };
    }
    if (!grab && wheelField) {
      return { text: `The form scrolled, and ${wheelField.label} stayed ${values[wheelField.id]}.`, tone: 'hit' };
    }
    if (wheeledFree) return { text: 'The form scrolled, since no number had focus. Click one, then scroll over it.' };
    if (interacted) return { text: 'Scroll down to Book with the pointer still over that field.' };
    return { text: '' };
  });

  /** Empties the live region first, so the same words said twice are read out twice. */
  function say(text: string, wait = 0) {
    clearTimeout(sayTimer);
    said = '';
    if (text) sayTimer = window.setTimeout(() => (said = text), Math.max(wait, 60));
  }

  /** Whether the form has room to move that way, so a wheel at either end is not taken for a scroll. */
  function canScroll(deltaY: number): boolean {
    if (!scrollEl || deltaY === 0) return false;
    const max = scrollEl.scrollHeight - scrollEl.clientHeight;
    return deltaY > 0 ? scrollEl.scrollTop < max - 2 : scrollEl.scrollTop > 2;
  }

  function flash() {
    lit = true;
    clearTimeout(litTimer);
    litTimer = window.setTimeout(() => (lit = false), 450);
  }

  function readScroll() {
    if (!scrollEl) return;
    const max = scrollEl.scrollHeight - scrollEl.clientHeight;
    scrolled = Math.round(scrollEl.scrollTop);
    // Scroll positions can stop a fraction of a pixel short of the end on a dense screen.
    atTop = scrollEl.scrollTop <= 2;
    atEnd = scrollEl.scrollTop >= max - 2;
  }

  /** One notch of the wheel over a focused field in the Without card: a step down or up. */
  function step(field: NumberField, by: number) {
    const before = values[field.id];
    const next = clamp(field, before + by);
    if (next === before) return;
    values[field.id] = next;
    changed += 1;
    lastChanged = field.id;
    outcome = null;
    const input = inputs[field.id];
    if (input) playTactile(input, 'detent', 0.7);
    say(`${field.label} changed to ${next} by scrolling.`, 900);
  }

  function onWheel(e: WheelEvent, field: NumberField) {
    const input = e.currentTarget as HTMLInputElement;
    if (document.activeElement !== input) return;
    if (!grab) {
      if (!canScroll(e.deltaY)) return;
      wheelOnField = field.id;
      outcome = null;
      flash();
      return;
    }
    // Chrome does this itself for type="number". Doing it here, and stopping the browser's own
    // step, shows the same thing in every browser, as a custom stepper that listens to the wheel would.
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? NOTCH * 3 : 1;
    owed += e.deltaY * unit;
    while (Math.abs(owed) >= NOTCH) {
      const down = owed > 0;
      step(field, down ? -1 : 1);
      owed += down ? -NOTCH : NOTCH;
    }
  }

  function onInput(e: Event, field: NumberField) {
    const input = e.currentTarget as HTMLInputElement;
    interacted = true;
    outcome = null;
    if (!grab) {
      const digits = input.value.replace(/\D/g, '');
      if (digits !== input.value) input.value = digits;
    }
    if (input.value === '') return;
    const n = Number(input.value);
    if (!Number.isFinite(n)) return;
    values[field.id] = n;
    typed[field.id] = n;
    if (lastChanged === field.id) lastChanged = null;
  }

  /** A key press means a change, so the arrow keys still step the value in the With card too. */
  function onKeydown(e: KeyboardEvent, field: NumberField) {
    if (grab || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const next = clamp(field, values[field.id] + (e.key === 'ArrowUp' ? 1 : -1));
    values[field.id] = next;
    typed[field.id] = next;
    interacted = true;
    outcome = null;
    const input = inputs[field.id];
    if (input) input.value = String(next);
  }

  /**
   * Brings a field back to a whole number inside its range, or to its last value if it was left
   * empty. What was typed moves with it only if the wheel had not already changed the field.
   */
  function settle(field: NumberField) {
    const input = inputs[field.id];
    if (!input) return;
    const n = Number(input.value);
    const empty = input.value.trim() === '' || !Number.isFinite(n);
    const kept = clamp(field, empty ? values[field.id] : Math.round(n));
    const meant = values[field.id] === typed[field.id];
    values[field.id] = kept;
    if (meant) typed[field.id] = kept;
    input.value = String(kept);
  }

  function onFocus() {
    ontakeover?.();
  }

  function book(e: SubmitEvent) {
    e.preventDefault();
    // Enter submits without leaving the field, so each field is settled here as on leaving it.
    for (const field of FIELDS) settle(field);
    const what = `${count(fieldOf('nights'), values.nights)} for ${pounds(totalOf(values))}`;
    const wrong = FIELDS.filter((field) => values[field.id] !== typed[field.id]);
    const button = e.submitter ?? scrollEl;
    if (wrong.length) {
      const field = wrong[0];
      outcome = {
        text: `Booked ${what}. You had typed ${count(field, typed[field.id])}, not ${values[field.id]}.`,
        tone: 'miss',
      };
      if (button) playTactile(button, 'miss', 0.8);
    } else {
      outcome = { text: `Booked ${what}, as you typed it.`, tone: 'hit' };
      if (button) playTactile(button, 'select');
    }
    say(outcome.text);
  }

  onMount(() => {
    readScroll();
    const stop = (e: WheelEvent) => {
      e.stopPropagation();
      const onFocused = e.target instanceof HTMLInputElement && e.target === document.activeElement;
      if (!onFocused && canScroll(e.deltaY)) wheeledFree = true;
    };
    // The mat scrolls its page when a wheel lands outside a scroll area it knows; this form
    // is one, so the wheel stays here.
    scrollEl?.addEventListener('wheel', stop, { passive: true });
    const off = FIELDS.map((field) => {
      const input = inputs[field.id];
      const handler = (e: WheelEvent) => onWheel(e, field);
      input?.addEventListener('wheel', handler, { passive: false });
      return () => input?.removeEventListener('wheel', handler);
    });
    return () => {
      scrollEl?.removeEventListener('wheel', stop);
      off.forEach((undo) => undo());
      clearTimeout(sayTimer);
      clearTimeout(litTimer);
    };
  });

  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** The tray's pointer rests on a field that has focus, as if it had been clicked. */
  export function point(id: FieldId) {
    drivenAt = id;
    outcome = null;
    const input = inputs[id];
    if (!scrollEl || !frameEl || !input) return;
    scrollEl.scrollTo({ top: 0, behavior: 'auto' });
    target = 0;
    const field = input.getBoundingClientRect();
    const frame = frameEl.getBoundingClientRect();
    ghost = { x: field.left - frame.left + field.width * 0.46, y: field.top - frame.top + field.height / 2 - 6 };
  }

  /** One notch of the wheel, down, with the pointer over the driven field. */
  export function notch() {
    if (!drivenAt) return;
    const field = fieldOf(drivenAt);
    if (grab) {
      step(field, -1);
      return;
    }
    wheelOnField = field.id;
    flash();
    if (!scrollEl) return;
    target = Math.min(scrollEl.scrollHeight - scrollEl.clientHeight, target + NOTCH_SCROLL);
    scrollEl.scrollTo({ top: target, behavior: still() ? 'auto' : 'smooth' });
  }

  export function finish(turned: number) {
    const id = drivenAt;
    drivenAt = null;
    ghost = null;
    if (!id) return;
    const field = fieldOf(id);
    outcome = grab
      ? {
          text: `Scrolled down ${notches(turned)} over ${field.label}: it went from ${typed[id]} to ${values[id]}, and the form stayed put.`,
          tone: 'miss',
        }
      : { text: `Scrolled down ${notches(turned)} over ${field.label}: the form moved, and ${field.label} stayed ${values[id]}.`, tone: 'hit' };
    say(outcome.text);
  }

  export function release() {
    drivenAt = null;
    ghost = null;
  }

  export function reset() {
    release();
    values = startValues();
    typed = startValues();
    for (const field of FIELDS) {
      const input = inputs[field.id];
      if (input) input.value = String(field.start);
    }
    changed = 0;
    lastChanged = null;
    wheelOnField = null;
    interacted = false;
    wheeledFree = false;
    outcome = null;
    owed = 0;
    lit = false;
    say('');
    scrollEl?.scrollTo({ top: 0, behavior: 'auto' });
    readScroll();
  }
</script>

<div class="head">
  <p class="title">Book a room</p>
  <p class="price">{pounds(PRICE)} a night</p>
</div>

<div class="frame" bind:this={frameEl}>
<div class="scroll" class:is-start={atTop} class:is-end={atEnd} bind:this={scrollEl} onscroll={readScroll}>
  <form class="form" novalidate onsubmit={book}>
    {#each FIELDS as field (field.id)}
      <div class="row">
        <label class="ui-label" for={`ssn-${mode}-${field.id}`}>{field.label}</label>
        <div class="wrap">
          <input
            class="ui-field field"
            class:is-driven={drivenAt === field.id}
            id={`ssn-${mode}-${field.id}`}
            type={grab ? 'number' : 'text'}
            inputmode="numeric"
            min={grab ? field.min : undefined}
            max={grab ? field.max : undefined}
            step={grab ? 1 : undefined}
            autocomplete="off"
            enterkeyhint="done"
            value={String(values[field.id])}
            bind:this={inputs[field.id]}
            oninput={(e) => onInput(e, field)}
            onkeydown={(e) => onKeydown(e, field)}
            onfocus={onFocus}
            onblur={() => settle(field)}
          />
        </div>
      </div>
    {/each}

    <div class="sum">
      <div class="sum-line">
        <span class="sum-label">Total</span>
        <span class="sum-value">{pounds(total)}</span>
      </div>
      <p class="sum-note">
        {count(fieldOf('nights'), values.nights)}, {count(fieldOf('rooms'), values.rooms)}, {count(fieldOf('guests'), values.guests)}
      </p>
    </div>
    <button type="submit" class="ui-btn ui-btn-primary book">Book</button>
  </form>
</div>
{#if ghost}
  <svg class="ghost" style={`left:${ghost.x}px;top:${ghost.y}px`} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z" />
  </svg>
{/if}
</div>
<p class="vh" role="status">{said}</p>

{#if !grab}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={lit}></span>
    <span class="ui-meter-label meter-text">
      {wheelField ? `Wheel over ${wheelField.label} scrolled the form` : 'No wheel over a number yet'}
    </span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">
    Wheel changes
    <span class="ui-count" class:is-error={grab && changed > 0} class:is-ok={!grab && wheelField !== null}>{changed}</span>
  </span>
  <span class="ui-stat">
    Form scrolled
    <span class="ui-count wide" class:is-ok={!grab && scrolled > 0}>{scrolled} px</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint.tone === 'hit'} class:is-miss={hint.tone === 'miss'}>
  {#if hint.text}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Click Nights, then scroll down with the pointer still over it.</span>
    <span class="ui-hint-touch">Tap Scroll for me to see it: a phone has no wheel, so this needs a mouse.</span>
  {/if}
</p>

<style>
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-3);
  }

  .title {
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .price {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-variant-numeric: tabular-nums;
  }

  /* A short scroll area, so the wheel has somewhere to go. Its edges fade where there is
     more, and it shows no scrollbar, as on the mat. */
  .frame {
    position: relative;
    display: flex;
    flex: 1 1 0;
    min-height: 176px;
    max-height: 252px;
    margin: 0 calc(var(--s-2) * -1);
  }

  .scroll {
    --fade-start: 0px;
    --fade-end: 22px;
    flex: 1 1 auto;
    min-height: 0;
    padding: 6px var(--s-2);
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    -webkit-mask-image: linear-gradient(
      to bottom,
      transparent 0,
      #000 var(--fade-start),
      #000 calc(100% - var(--fade-end)),
      transparent 100%
    );
    mask-image: linear-gradient(
      to bottom,
      transparent 0,
      #000 var(--fade-start),
      #000 calc(100% - var(--fade-end)),
      transparent 100%
    );
  }

  .scroll::-webkit-scrollbar {
    display: none;
  }

  .scroll:not(.is-start) {
    --fade-start: 22px;
  }

  .scroll.is-end {
    --fade-end: 0px;
  }

  .form {
    display: grid;
    gap: 14px;
  }

  .row {
    display: grid;
    gap: 6px;
  }

  .field.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  .ghost {
    position: absolute;
    z-index: 1;
    width: 22px;
    height: 22px;
    fill: #111922;
    stroke: #ffffff;
    stroke-width: 1.8;
    stroke-linejoin: round;
    filter: drop-shadow(0 1px 1.5px rgba(0, 0, 0, 0.28));
    pointer-events: none;
  }

  .sum {
    display: grid;
    gap: 2px;
    padding-top: 10px;
    border-top: 1px solid var(--ui-line);
  }

  .sum-line {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    font-weight: 600;
  }

  .sum-value {
    font-variant-numeric: tabular-nums;
  }

  .sum-note {
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .book {
    width: 100%;
  }

  /* A sentence, so it wraps inside the window rather than running past it. */
  .meter-text {
    flex: 1 1 auto;
    min-width: 0;
  }

  /* Room for "192 px" from the start, so the line does not grow and wrap as the form scrolls. */
  .wide {
    min-width: 5.4em;
  }
</style>
