<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { ROWS, START, STEPS, listOf, plural, rowOf, tidy, type Action, type Answers, type Row, type RowId } from './flow';

  interface Props {
    mode: 'restart' | 'inline';
    showState?: boolean;
    /** Called when the visitor steps into the card while the tray is working in it. */
    ontakeover?: () => void;
  }

  type Screen = 'review' | 1 | 2 | 3;

  type Outcome =
    | { kind: 'sent-back' }
    | { kind: 'returned'; changed: RowId[] }
    | { kind: 'editing'; row: RowId }
    | { kind: 'saved'; row: RowId; changed: boolean }
    | { kind: 'cancelled'; row: RowId };

  let { mode, showState = false, ontakeover }: Props = $props();

  // A card keeps its mode for its whole life; Reset both mounts a new one.
  // svelte-ignore state_referenced_locally
  const inline = mode === 'inline';
  const uid = inline ? 'eip-with' : 'eip-without';

  let rootEl: HTMLDivElement | undefined = $state();
  let stageEl: HTMLDivElement | undefined = $state();
  let titleEl: HTMLHeadingElement | undefined = $state();
  let stepTitleEl: HTMLHeadingElement | undefined = $state();
  let fieldEl: HTMLInputElement | HTMLSelectElement | undefined = $state();

  let answers = $state<Answers>({ ...START });
  let draft = $state<Answers>({ ...START });
  /** The answers when the current fix began, to tell whether it changed anything. */
  let before: Answers = { ...START };
  let screen = $state<Screen>('review');
  let editing = $state<RowId | null>(null);
  let screens = $state(0);
  let presses = $state(0);
  let invalid = $state(false);
  let outcome = $state<Outcome | null>(null);
  let statusText = $state('');
  let driven = $state(false);
  let flashed = $state('');
  let where = $state('Page, nothing focused');
  let inCard = $state(false);

  let flashTimer = 0;
  let sayTimer = 0;

  const step = $derived(screen === 'review' ? null : ROWS[screen - 1]);
  const fieldId = `${uid}-field`;
  const errorId = `${uid}-error`;
  const changeId = (id: RowId) => `${uid}-change-${id}`;
  const lower = (id: RowId) => rowOf(id).label.toLowerCase();

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } | null => {
    const o = outcome;
    if (!o) return null;
    switch (o.kind) {
      case 'sent-back':
        return screen === 1
          ? { text: `Change sent you back to step 1 of ${STEPS}. Continue through every step to get back.`, tone: 'miss' }
          : { text: `Step ${screen} of ${STEPS}. Keep pressing Continue to get back to the review.`, tone: 'miss' };
      case 'returned':
        return o.changed.length
          ?{ text: `Back on the review, after ${plural(screens, 'screen')} and ${plural(presses, 'press', 'presses')}.`, tone: 'miss' }
          : { text: `Back on the review with nothing changed, after ${plural(screens, 'screen')}.`, tone: 'miss' };
      case 'editing':
        return { text: `Editing the ${lower(o.row)} where it is. Save or Cancel takes you back to Change.` };
      case 'saved':
        return o.changed
          ? { text: `Fixed in place in ${plural(presses, 'press', 'presses')}, without leaving the review.`, tone: 'hit' }
          : { text: 'Saved, with nothing changed.' };
      case 'cancelled':
        return { text: `Cancelled. The ${lower(o.row)} is as it was, and you are back on Change.` };
    }
  });

  function readFocus() {
    const el = document.activeElement;
    if (!el || el === document.body || el === document.documentElement) {
      where = 'Page, nothing focused';
      inCard = false;
    } else if (rootEl?.contains(el)) {
      where = el instanceof HTMLElement && el.dataset.focusName ? el.dataset.focusName : 'This card';
      inCard = true;
    } else {
      where = 'Outside this card';
      inCard = false;
    }
  }

  /**
   * Focus follows the visitor's own presses. A tray run leaves focus where the visitor left it, so
   * each step reads `quiet` before it awaits, while the run still owns the card.
   */
  function focus(el: HTMLElement | null | undefined, quiet: boolean) {
    if (!quiet) el?.focus();
  }

  /** A tray run is announced by the tray, so the card stays quiet while it runs. */
  function say(text: string, quiet: boolean) {
    clearTimeout(sayTimer);
    if (!quiet) statusText = text;
  }

  /**
   * Says the same thing again, for a second failed save in a row. The region is emptied for a
   * moment first: a change back to the same text within one frame is never read out.
   */
  function sayAgain(text: string, quiet: boolean) {
    if (quiet) return;
    clearTimeout(sayTimer);
    statusText = '';
    sayTimer = window.setTimeout(() => (statusText = text), 60);
  }

  function begin() {
    clearTimeout(sayTimer);
    presses = 1;
    screens = 0;
    invalid = false;
    before = { ...answers };
    draft = { ...answers };
    statusText = '';
  }

  /** The postcode has to hold something; the lists always do. */
  function accept(id: RowId): boolean {
    if (id !== 'postcode') return true;
    const value = tidy(draft.postcode);
    invalid = value === '';
    if (!invalid) draft.postcode = value;
    return !invalid;
  }

  async function change(id: RowId) {
    if (inline && editing === id) return;
    const quiet = driven;
    begin();
    if (inline) {
      editing = id;
      outcome = { kind: 'editing', row: id };
      await tick();
      focus(fieldEl, quiet);
      if (!quiet && fieldEl instanceof HTMLInputElement) fieldEl.select();
      if (stageEl) playTactile(stageEl, 'panel-open', 0.4);
    } else {
      screen = 1;
      screens = 1;
      outcome = { kind: 'sent-back' };
      await tick();
      focus(stepTitleEl, quiet);
      if (stageEl) playTactile(stageEl, 'miss', 0.5);
    }
  }

  function refuse(quiet: boolean) {
    focus(fieldEl, quiet);
    if (stageEl) playTactile(stageEl, 'miss', 0.6);
    sayAgain('Enter a postcode.', quiet);
  }

  async function save() {
    const id = editing;
    if (!id) return;
    const quiet = driven;
    presses += 1;
    if (!accept(id)) {
      refuse(quiet);
      return;
    }
    answers[id] = draft[id];
    editing = null;
    const changed = answers[id] !== before[id];
    outcome = { kind: 'saved', row: id, changed };
    say(changed ? `${rowOf(id).label} changed to ${answers[id]}.` : `${rowOf(id).label} saved, unchanged.`, quiet);
    await tick();
    focus(document.getElementById(changeId(id)), quiet);
    if (stageEl) playTactile(stageEl, 'select');
  }

  async function cancel() {
    const id = editing;
    if (!id) return;
    const quiet = driven;
    presses += 1;
    editing = null;
    invalid = false;
    outcome = { kind: 'cancelled', row: id };
    say(`${rowOf(id).label} left as ${answers[id]}.`, quiet);
    await tick();
    focus(document.getElementById(changeId(id)), quiet);
    if (stageEl) playTactile(stageEl, 'panel-close', 0.4);
  }

  async function next() {
    const row = step;
    if (!row) return;
    const quiet = driven;
    presses += 1;
    if (!accept(row.id)) {
      refuse(quiet);
      return;
    }
    answers[row.id] = draft[row.id];
    if (row.step < STEPS) {
      screen = (row.step + 1) as Screen;
      screens += 1;
      await tick();
      focus(stepTitleEl, quiet);
      if (stageEl) playTactile(stageEl, 'select', 0.35);
      return;
    }
    screen = 'review';
    const changed = ROWS.filter((item) => answers[item.id] !== before[item.id]).map((item) => item.id);
    outcome = { kind: 'returned', changed };
    const only = changed.length === 1 ? changed[0] : null;
    say(
      only
        ? `Back on the review. ${rowOf(only).label} is now ${answers[only]}.`
        : changed.length
          ? `Back on the review. Changed the ${listOf(changed)}.`
          : 'Back on the review. Nothing changed.',
      quiet,
    );
    await tick();
    focus(titleEl, quiet);
    if (stageEl) playTactile(stageEl, 'select', 0.6);
  }

  function onSave(e: SubmitEvent) {
    e.preventDefault();
    void save();
  }

  function onContinue(e: SubmitEvent) {
    e.preventDefault();
    void next();
  }

  function onEditKeydown(e: KeyboardEvent) {
    // The Enter that opened the row is still held: its repeats land in the field and would save it at once.
    if (e.key === 'Enter' && e.repeat) {
      e.preventDefault();
      return;
    }
    if (e.key !== 'Escape') return;
    e.preventDefault();
    void cancel();
  }

  // Save and Cancel hand focus back to Change, so a held Enter would reopen the row for as long as it repeats.
  function onChangeKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && e.repeat) e.preventDefault();
  }

  /** Stepping into either card hands both back to the visitor; the tray ignores it when no run is on. */
  function onFocusIn() {
    ontakeover?.();
  }

  function flash(id: string) {
    flashed = id;
    clearTimeout(flashTimer);
    flashTimer = window.setTimeout(() => (flashed = ''), 220);
  }

  /** Where typing goes: the row being edited, or the step on screen. */
  const typingInto = (): RowId | null => editing ?? step?.id ?? null;

  /** One action from the tray. */
  export function act(action: Action) {
    driven = true;
    if (action.act === 'change') {
      flash(changeId(action.row));
      void change(action.row);
    } else if (action.act === 'clear' || action.act === 'type') {
      const id = typingInto();
      if (!id) return;
      draft[id] = action.act === 'clear' ? '' : draft[id] + action.char;
      invalid = false;
    } else if (inline) {
      flash(`${uid}-save`);
      void save();
    } else {
      flash(`${uid}-continue`);
      void next();
    }
  }

  /** Ends a run: the card is the visitor's again. */
  export function release() {
    driven = false;
  }

  onMount(() => {
    readFocus();
    return () => {
      clearTimeout(flashTimer);
      clearTimeout(sayTimer);
    };
  });
</script>

<svelte:document onfocusin={readFocus} onfocusout={readFocus} />

{#snippet field(row: Row)}
  {#if row.options}
    <select
      class="ui-field eip-field"
      class:is-driven={driven}
      id={fieldId}
      data-focus-name={`${row.label} list`}
      bind:this={fieldEl}
      bind:value={draft[row.id]}
    >
      {#each row.options as option (option)}
        <option value={option}>{option}</option>
      {/each}
    </select>
  {:else}
    <input
      class="ui-field eip-field"
      class:is-driven={driven}
      id={fieldId}
      type="text"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      enterkeyhint={inline ? 'done' : 'next'}
      aria-invalid={invalid ? 'true' : undefined}
      aria-describedby={invalid ? errorId : undefined}
      data-focus-name={`${row.label} field`}
      bind:this={fieldEl}
      bind:value={draft[row.id]}
      oninput={() => (invalid = false)}
    />
  {/if}
{/snippet}

<div class="eip" class:is-marking={inline && showState} bind:this={rootEl} onfocusin={onFocusIn}>
  <div class="eip-stage ui-well" bind:this={stageEl}>
    {#if step}
      <form class="eip-step" novalidate onsubmit={onContinue}>
        <div class="eip-bar">
          <h2 class="eip-title" tabindex="-1" data-focus-name={`${step.title} heading`} bind:this={stepTitleEl}>
            {step.title}<span class="vh">, step {step.step} of {STEPS}</span>
          </h2>
          <span class="eip-progress" aria-hidden="true">
            {#each ROWS as dot (dot.id)}
              <i class:is-on={dot.step <= step.step}></i>
            {/each}
            <span class="eip-bar-note">Step {step.step} of {STEPS}</span>
          </span>
        </div>
        <div class="eip-step-body">
          <label class="ui-label eip-label" for={fieldId}>{step.label}</label>
          {@render field(step)}
          {#if invalid}
            <p class="eip-error" id={errorId}>Enter a postcode.</p>
          {:else}
            <p class="ui-help">{step.help}</p>
          {/if}
        </div>
        <div class="eip-step-foot">
          <button
            type="submit"
            class="ui-btn ui-btn-sm ui-btn-primary"
            class:is-flashed={flashed === `${uid}-continue`}
            id={`${uid}-continue`}
            data-focus-name="Continue"
          >
            Continue
          </button>
        </div>
      </form>
    {:else}
      <div class="eip-bar">
        <h2 class="eip-title" tabindex="-1" data-focus-name="Review heading" bind:this={titleEl}>
          Check your answers
        </h2>
        <span class="eip-bar-note">Review</span>
      </div>
      <dl class="eip-rows">
        {#each ROWS as row (row.id)}
          {#if editing === row.id}
            <div class="eip-row is-editing">
              <dt class="eip-key"><label for={fieldId}>{row.label}</label></dt>
              <dd class="eip-edit">
                <form class="eip-form" novalidate onsubmit={onSave} onkeydown={onEditKeydown}>
                  {@render field(row)}
                    <button
                      type="button"
                      class="ui-btn ui-btn-sm"
                      aria-keyshortcuts="Escape"
                      data-focus-name="Cancel"
                      onclick={cancel}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      class="ui-btn ui-btn-sm ui-btn-primary"
                      class:is-flashed={flashed === `${uid}-save`}
                      id={`${uid}-save`}
                      data-focus-name="Save"
                    >
                      Save
                    </button>
                  {#if invalid}
                    <p class="eip-error" id={errorId}>Enter a postcode.</p>
                  {/if}
                </form>
              </dd>
            </div>
          {:else}
            <div class="eip-row">
              <dt class="eip-key">{row.label}</dt>
              <dd class="eip-value">{answers[row.id]}</dd>
              <dd class="eip-action">
                <button
                  type="button"
                  class="ui-btn ui-btn-sm eip-change"
                  class:is-flashed={flashed === changeId(row.id)}
                  id={changeId(row.id)}
                  aria-label={`Change ${lower(row.id)}`}
                  data-focus-name={`Change ${lower(row.id)}`}
                  onkeydown={onChangeKeydown}
                  onclick={() => change(row.id)}
                >
                  Change
                </button>
              </dd>
            </div>
          {/if}
        {/each}
      </dl>
    {/if}
  </div>

  {#if inline}
    <div class="ui-meter eip-meter" class:is-off={!showState}>
      <span class="ui-meter-dot" class:is-lit={inCard}></span>
      <span class="ui-meter-label">Focus</span>
      <span class="eip-where">{where}</span>
    </div>
  {:else}
    <div class="ui-meter-gap" aria-hidden="true"></div>
  {/if}

  <p class="ui-stats">
    <span class="ui-stat">
      Screens passed
      <span
        class="ui-count"
        class:is-error={!inline && screens > 0}
        class:is-ok={inline && outcome?.kind === 'saved' && outcome.changed}
      >
        {screens}
      </span>
    </span>
    <span class="ui-stat">Presses <span class="ui-count">{presses}</span></span>
  </p>

  <p class="ui-hint" class:is-hit={hint?.tone === 'hit'} class:is-miss={hint?.tone === 'miss'}>
    {#if hint}
      {hint.text}
    {:else}
      <span class="ui-hint-pointer">Press Change beside the postcode and make it N1 9GU.</span>
      <span class="ui-hint-touch">Tap Change beside the postcode and make it N1 9GU.</span>
    {/if}
  </p>

  <p class="vh" role="status">{statusText}</p>
</div>

<style>
  .eip {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .eip-stage {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    /* Tall enough for a row open with its error showing, so the pair keeps one height on every screen. */
    min-height: 270px;
    overflow: hidden;
  }

  .eip-bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 46px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .eip-title {
    margin: 0 0 0 -4px;
    padding: 2px 4px;
    border-radius: var(--r-chip);
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .eip-title:focus:not(:focus-visible) {
    outline: none;
  }

  .eip-bar-note {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .eip-progress {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .eip-progress i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--ui-line);
  }

  .eip-progress i.is-on {
    background: var(--ui-accent);
  }

  .eip-progress .eip-bar-note {
    margin-left: 5px;
  }

  /* Review */
  .eip-rows {
    margin: 0;
  }

  .eip-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: 10px;
    min-height: 54px;
    padding: 7px var(--s-2) 7px 14px;
  }

  .eip-row + .eip-row {
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .eip-key {
    grid-column: 1;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-weight: 500;
    line-height: 1.25;
  }

  .eip-value {
    grid-column: 1;
    margin: 0;
    overflow: hidden;
    font-weight: 500;
    line-height: 1.3;
    letter-spacing: -0.01em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .eip-action {
    grid-column: 2;
    grid-row: 1 / span 2;
    margin: 0;
  }

  .eip-change {
    touch-action: manipulation;
  }

  .eip-row.is-editing {
    grid-template-columns: minmax(0, 1fr);
    padding: 8px 10px 10px 14px;
    background: var(--ui-surface);
  }

  .eip-row.is-editing .eip-key {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .eip-edit {
    margin: 6px 0 0;
  }

  /* Field, Cancel and Save on one line, so an open row is barely taller than a closed one. */
  .eip-form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: center;
    gap: var(--s-2) 6px;
  }

  .eip-form .ui-btn {
    padding: 0 12px;
  }

  .eip-form .eip-error {
    grid-column: 1 / -1;
    margin: 0;
  }

  /* Step */
  .eip-step {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
  }

  .eip-step-body {
    flex: 1 1 auto;
    display: grid;
    align-content: start;
    gap: 6px;
    padding: 14px 14px 0;
  }

  .eip-label {
    font-size: var(--fs-small);
  }

  .eip-step-foot {
    flex: none;
    display: flex;
    justify-content: flex-end;
    padding: 10px;
  }

  .eip-field {
    min-width: 0;
    color: var(--ui-ink);
    font-family: inherit;
  }

  .eip-field.is-driven {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 4px var(--ui-accent-soft);
  }

  .eip-error {
    margin: -2px 0 0;
    color: var(--ui-error);
    font-size: var(--fs-small);
    font-weight: 500;
  }

  /* A press made by the tray looks like one made by hand. */
  .ui-btn.is-flashed {
    background: var(--ui-sunken);
    transform: scale(0.97);
  }

  .ui-btn-primary.is-flashed {
    background: var(--ui-accent);
    filter: brightness(1.12);
  }

  .eip-meter {
    min-width: 0;
  }

  .eip-where {
    min-width: 0;
    overflow: hidden;
    color: var(--ui-ink);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* Show focus: mark whatever holds focus, however it got there. Browsers draw no ring after a click. */
  .eip.is-marking :focus {
    outline: 3px solid var(--ui-accent-vivid);
    outline-offset: 3px;
  }

  .eip.is-marking .eip-field:focus {
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .ui-btn.is-flashed {
      transform: none;
    }
  }
</style>
