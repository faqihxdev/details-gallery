<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import {
    DRAFT,
    DRAWN,
    NEAR_MISS_PX,
    carriesFiles,
    filledFields,
    fileSize,
    missOf,
    opensInTab,
    outcomeText,
    type Miss,
    type Mode,
    type Outcome,
    type Receipt,
  } from './report';

  interface Props {
    mode: Mode;
    showState?: boolean;
  }

  let { mode, showState = false }: Props = $props();

  // A card keeps its mode for its whole life; Reset both mounts a new one.
  // svelte-ignore state_referenced_locally
  const catches = mode === 'catch';
  const uid = catches ? 'sfd-with' : 'sfd-without';

  let stageEl: HTMLDivElement | undefined = $state();
  let zoneEl: HTMLDivElement | undefined = $state();
  let pickerEl: HTMLInputElement | undefined = $state();
  let chooseEl: HTMLButtonElement | undefined = $state();
  let backEl: HTMLButtonElement | undefined = $state();
  let merchantEl: HTMLInputElement | undefined = $state();

  let merchant = $state(DRAFT.merchant);
  let amount = $state(DRAFT.amount);
  let receipt = $state<Receipt | null>(null);
  /** The file the browser showed in place of the form, in the Without card. */
  let opened = $state<(Receipt & { drawn: boolean }) | null>(null);
  /** Fields that held text when the form was replaced, to be counted lost. */
  let replacedFields = 0;

  let dragging = $state(false);
  let overZone = $state(false);
  let lastCatch = $state<Miss | null>(null);
  let attached = $state(0);
  let lost = $state(0);
  let caught = $state(0);
  let outcome = $state<Outcome | null>(null);
  let statusText = $state('');

  /** The drawn file the tray drags in: where its pointer tip is, inside the stage. */
  let ghost = $state<{ x: number; y: number; gliding: boolean } | null>(null);
  let running = false;
  let alive = true;
  let depth = 0;
  let dragTimer = 0;

  const hint = $derived(outcome ? outcomeText(outcome) : null);

  function sound(voice: Parameters<typeof playTactile>[1], gain?: number) {
    if (stageEl) playTactile(stageEl, voice, gain);
  }

  const wait = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms));
  const frame = () => new Promise<void>((done) => requestAnimationFrame(() => done()));

  function say(o: Outcome, quiet: boolean) {
    outcome = o;
    statusText = '';
    if (!quiet) void tick().then(() => (statusText = outcomeText(o).text));
  }

  function forget() {
    if (opened?.url) URL.revokeObjectURL(opened.url);
    opened = null;
  }

  function fromFile(file: File): Receipt {
    return { name: file.name, size: file.size, type: file.type };
  }

  /** Where a file landed decides what happens to it. */
  async function land(file: Receipt, real: File | null, x: number, y: number, quiet: boolean) {
    if (!zoneEl) return;
    const miss = missOf(x, y, zoneEl.getBoundingClientRect());
    if (!miss) {
      receipt = file;
      attached += 1;
      say({ kind: 'attached', name: file.name, via: 'drop' }, quiet);
      sound('drop', 0.6);
      return;
    }
    if (catches) {
      receipt = file;
      attached += 1;
      caught += 1;
      lastCatch = miss;
      say({ kind: 'caught', name: file.name, miss }, quiet);
      sound('drop', 0.6);
      return;
    }
    if (!opensInTab(file.type)) {
      say({ kind: 'downloaded', name: file.name, miss }, quiet);
      sound('miss', 0.6);
      return;
    }
    // The browser leaves the page for the file. The card draws that, since it cannot really leave.
    replacedFields = filledFields({ merchant, amount });
    lost += replacedFields;
    forget();
    opened = {
      ...file,
      drawn: real === null,
      url: real && file.type.startsWith('image/') ? URL.createObjectURL(real) : undefined,
    };
    say({ kind: 'opened', name: file.name, miss }, quiet);
    sound('miss', 0.6);
    if (!quiet) {
      await tick();
      backEl?.focus();
    }
  }

  /** Going back loads the form again, as a page that was left does: empty. */
  async function goBack() {
    if (!opened) return;
    forget();
    merchant = '';
    amount = '';
    receipt = null;
    say({ kind: 'emptied', fields: replacedFields }, false);
    replacedFields = 0;
    sound('panel-close', 0.45);
    await tick();
    merchantEl?.focus();
  }

  function stopDragging() {
    clearTimeout(dragTimer);
    depth = 0;
    dragging = false;
    overZone = false;
  }

  /** A drag that leaves the window, or is cancelled with Escape, may not say so; dragover stops. */
  function armDragTimer() {
    clearTimeout(dragTimer);
    dragTimer = window.setTimeout(stopDragging, 800);
  }

  function onDragEnter(e: DragEvent) {
    if (!carriesFiles(e) || running || opened) return;
    e.preventDefault();
    depth += 1;
    dragging = true;
    armDragTimer();
  }

  function onDragLeave(e: DragEvent) {
    if (!carriesFiles(e) || running) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) stopDragging();
  }

  /**
   * Both cards cancel dragover for files over their whole form, so no drop here makes the browser
   * really leave this page. Without then draws what the browser would have done.
   */
  function onDragOver(e: DragEvent) {
    if (!carriesFiles(e) || running || opened) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    dragging = true;
    overZone = zoneEl ? !missOf(e.clientX, e.clientY, zoneEl.getBoundingClientRect()) : false;
    armDragTimer();
  }

  function onDrop(e: DragEvent) {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    // The tray's file owns the form until it lands.
    if (running) return;
    stopDragging();
    if (opened) return;
    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;
    void land(fromFile(files[0]), files[0], e.clientX, e.clientY, false);
  }

  function onPick() {
    const file = pickerEl?.files?.[0];
    if (!file) return;
    receipt = fromFile(file);
    attached += 1;
    say({ kind: 'attached', name: file.name, via: 'picker' }, false);
    sound('drop', 0.6);
    if (pickerEl) pickerEl.value = '';
  }

  async function remove() {
    if (!receipt) return;
    const name = receipt.name;
    receipt = null;
    say({ kind: 'removed', name }, false);
    await tick();
    chooseEl?.focus();
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    say(receipt ? { kind: 'sent', name: receipt.name } : { kind: 'unsent' }, false);
  }

  /** Back to the draft as the card opened, without counting anything. */
  function restoreDraft() {
    forget();
    stopDragging();
    merchant = DRAFT.merchant;
    amount = DRAFT.amount;
    receipt = null;
    outcome = null;
    statusText = '';
  }

  /**
   * The tray's file: dragged in from the top corner and let go just below the drop zone.
   * Resolves with what happened, for the tray to announce.
   */
  export async function dropDrawn(): Promise<Outcome | null> {
    if (running || !stageEl) return null;
    running = true;
    restoreDraft();
    await tick();
    if (!stageEl || !zoneEl) {
      running = false;
      return null;
    }
    const stage = stageEl.getBoundingClientRect();
    const zone = zoneEl.getBoundingClientRect();
    const tx = zone.left + zone.width * 0.42 - stage.left;
    const ty = zone.bottom + NEAR_MISS_PX - stage.top;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    ghost = still ? { x: tx, y: ty, gliding: false } : { x: stage.width - 40, y: -36, gliding: false };
    sound('lift', 0.5);
    if (!still) {
      await frame();
      await frame();
      if (!alive) return null;
      ghost = { x: tx, y: ty, gliding: true };
      await wait(240);
    }
    if (!alive) return null;
    dragging = true;
    await wait(still ? 600 : 760);
    if (!alive || !stageEl || !zoneEl) return null;

    // Measured again at the drop, in case the page scrolled while the file was moving.
    const box = stageEl.getBoundingClientRect();
    stopDragging();
    ghost = null;
    await land(DRAWN, null, box.left + tx, box.top + ty, true);
    running = false;
    return outcome;
  }

  onDestroy(() => {
    alive = false;
    clearTimeout(dragTimer);
    forget();
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="sfd-stage ui-well"
  class:is-catching={catches && dragging}
  bind:this={stageEl}
  ondragenter={onDragEnter}
  ondragover={onDragOver}
  ondragleave={onDragLeave}
  ondrop={onDrop}
>
  <form class="sfd-form" onsubmit={onSubmit} inert={opened !== null} aria-labelledby={`${uid}-title`}>
    <div class="sfd-bar">
      <h2 class="sfd-title" id={`${uid}-title`}>Expense report</h2>
      <span class="sfd-bar-note">Draft</span>
    </div>

    <div class="sfd-fields">
      <div class="sfd-field sfd-merchant">
        <label class="sfd-label" for={`${uid}-merchant`}>Merchant</label>
        <input
          class="sfd-input"
          id={`${uid}-merchant`}
          autocomplete="off"
          bind:value={merchant}
          bind:this={merchantEl}
        />
      </div>
      <div class="sfd-field sfd-amount">
        <label class="sfd-label" for={`${uid}-amount`}>Amount</label>
        <input class="sfd-input" id={`${uid}-amount`} inputmode="decimal" autocomplete="off" bind:value={amount} />
      </div>
    </div>

    <div class="sfd-field sfd-receipt">
      <span class="sfd-label" id={`${uid}-receipt`}>Receipt</span>
      <div
        class="sfd-zone"
        class:is-over={overZone || (catches && dragging)}
        class:has-file={receipt !== null}
        role="group"
        aria-labelledby={`${uid}-receipt`}
        bind:this={zoneEl}
      >
        {#if receipt}
          <svg class="sfd-zone-icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 1.75h5.5L12.5 4.75v9.5H4ZM9.5 1.75v3h3M6.25 8.25h4M6.25 10.75h2.75" />
          </svg>
          <span class="sfd-file">
            <span class="sfd-file-name">{receipt.name}</span>
            <span class="sfd-file-size">{fileSize(receipt.size)}</span>
          </span>
          <button
            type="button"
            class="ui-btn ui-btn-icon sfd-remove"
            aria-label={`Remove ${receipt.name}`}
            onclick={remove}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.75 4.75l6.5 6.5M11.25 4.75l-6.5 6.5" /></svg>
          </button>
        {:else}
          <svg class="sfd-zone-icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 10.5V2.75M5 5.5l3-3 3 3M2.75 10v3.25h10.5V10" />
          </svg>
          <span class="sfd-zone-text">
            <span class="ui-hint-pointer">Drop it here, or</span>
            <span class="ui-hint-touch">A photo or PDF</span>
          </span>
          <button type="button" class="ui-btn ui-btn-sm sfd-choose" bind:this={chooseEl} onclick={() => pickerEl?.click()}>
            Choose file
          </button>
        {/if}
        <input
          type="file"
          accept="image/*,application/pdf"
          hidden
          aria-labelledby={`${uid}-receipt`}
          bind:this={pickerEl}
          onchange={onPick}
        />
      </div>
    </div>

    <div class="sfd-foot">
      <button type="submit" class="ui-btn ui-btn-sm ui-btn-primary">Submit report</button>
    </div>
  </form>

  {#if catches && dragging}
    <div class="sfd-catch" aria-hidden="true">
      <span class="sfd-catch-label">
        <svg viewBox="0 0 16 16"><path d="M8 2.75v7.75M5 7.5l3 3 3-3M2.75 10v3.25h10.5V10" /></svg>
        Drop to attach the receipt
      </span>
    </div>
  {/if}

  {#if opened}
    <section class="sfd-opened" aria-label={`${opened.name}, opened by the browser`}>
      <div class="sfd-tab">
        <button type="button" class="ui-btn ui-btn-sm" bind:this={backEl} onclick={goBack}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3.5M7.5 4 3.5 8l4 4" /></svg>
          Back
        </button>
        <span class="sfd-address">file:///…/Downloads/{opened.name}</span>
      </div>
      <div class="sfd-view">
        {#if opened.url}
          <img class="sfd-image" src={opened.url} alt={opened.name} />
        {:else}
          <div class="sfd-page" aria-hidden="true">
            {#if opened.drawn}
              <span class="sfd-page-title">{DRAFT.merchant}</span>
              <span class="sfd-page-row"><span>Lunch for 3</span><span>$38.50</span></span>
              <span class="sfd-page-row"><span>Service</span><span>$4.00</span></span>
              <span class="sfd-page-row is-total"><span>Total</span><span>${DRAFT.amount}</span></span>
            {:else}
              <span class="sfd-page-title">{opened.name}</span>
              <i class="sfd-page-line"></i>
              <i class="sfd-page-line"></i>
              <i class="sfd-page-line is-short"></i>
            {/if}
          </div>
        {/if}
      </div>
    </section>
  {/if}

  {#if ghost}
    <div
      class="sfd-ghost"
      class:is-gliding={ghost.gliding}
      style:transform={`translate(${ghost.x}px, ${ghost.y}px)`}
      aria-hidden="true"
    >
      <svg class="sfd-ghost-pointer" viewBox="0 0 24 24"><path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z" /></svg>
      <span class="sfd-ghost-file">
        <svg viewBox="0 0 16 16"><path d="M4 1.75h5.5L12.5 4.75v9.5H4ZM9.5 1.75v3h3M6.25 8.25h4M6.25 10.75h2.75" /></svg>
        {DRAWN.name}
      </span>
    </div>
  {/if}
</div>

{#if catches}
  <div class="ui-meter sfd-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={dragging}></span>
    <span class="ui-meter-label">{dragging ? 'The whole form takes it' : 'No file over the form'}</span>
    {#if lastCatch}<span class="ui-meter-value sfd-meter-value">Last {lastCatch.px} px out</span>{/if}
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Attached <span class="ui-count">{attached}</span></span>
  {#if catches}
    <span class="ui-stat">Caught outside <span class="ui-count" class:is-ok={caught > 0}>{caught}</span></span>
  {:else}
    <span class="ui-stat">Fields lost <span class="ui-count" class:is-error={lost > 0}>{lost}</span></span>
  {/if}
</p>

<p
  class="ui-hint"
  class:is-hit={hint?.tone === 'hit'}
  class:is-miss={hint?.tone === 'miss'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {#if hint}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Drag a file from your computer onto the form, just outside the dashed box.</span>
    <span class="ui-hint-touch">Tap Choose file, or Drop a file just outside under the cards.</span>
  {/if}
</p>

<p class="vh" aria-live="polite">{statusText}</p>

<style>
  .sfd-stage {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
  }

  .sfd-form {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-bottom: 12px;
  }

  .sfd-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 46px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .sfd-title {
    margin: 0;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .sfd-bar-note {
    color: var(--ui-muted);
    font-size: var(--fs-label);
  }

  .sfd-fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 6.5em;
    gap: 10px;
    padding: 0 14px;
  }

  .sfd-field {
    display: grid;
    gap: 4px;
    min-width: 0;
  }

  .sfd-receipt {
    padding: 0 14px;
  }

  .sfd-label {
    font-size: var(--fs-small);
    font-weight: 600;
  }

  .sfd-input {
    width: 100%;
    min-width: 0;
    height: 40px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-ink);
    font: inherit;
    font-size: 1rem;
    caret-color: var(--ui-accent);
  }

  :global(.pm-window) .sfd-input:focus-visible {
    outline: none;
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 3px var(--ui-accent-soft);
  }

  .sfd-zone {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 60px;
    padding: 8px 10px 8px 12px;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    border: 1.5px dashed #97a3b1;
    transition: background-color var(--t-quick) ease;
  }

  .sfd-zone.is-over {
    border-style: solid;
    border-color: var(--ui-accent-vivid);
    background-color: var(--ui-accent-soft);
  }

  .sfd-zone.has-file:not(.is-over) {
    border-style: solid;
    border-color: var(--ui-line);
  }

  .sfd-zone-icon {
    flex: none;
    width: 20px;
    height: 20px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .sfd-zone-text {
    flex: 1 1 auto;
    min-width: 0;
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .sfd-choose {
    flex: none;
    padding: 0 12px;
  }

  .sfd-file {
    flex: 1 1 auto;
    display: grid;
    min-width: 0;
  }

  .sfd-file-name {
    overflow: hidden;
    font-size: var(--fs-small);
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .sfd-file-size {
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
  }

  .sfd-remove {
    flex: none;
  }

  .sfd-foot {
    display: flex;
    justify-content: flex-end;
    margin-top: auto;
    padding: 0 14px;
  }

  .sfd-foot .ui-btn {
    padding: 0 14px;
  }

  /* With: while a file is over any part of the form, all of it is the drop target. */
  .sfd-catch {
    position: absolute;
    inset: 0;
    z-index: 2;
    /* Drag events keep their targets in the form, so the overlay adds no enter and leave pairs. */
    pointer-events: none;
    display: grid;
    place-items: center;
    padding: 12px;
    border-radius: inherit;
    background: color-mix(in srgb, var(--ui-surface) 62%, transparent);
    box-shadow: inset 0 0 0 2px var(--ui-accent-vivid);
    animation: sfd-fade var(--t-quick) ease both;
  }

  .sfd-catch-label {
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
    min-height: 40px;
    padding: 0 16px;
    border-radius: var(--r-pill);
    background: var(--ui-accent-vivid);
    color: #fff;
    font-size: var(--fs-small);
    font-weight: 600;
    box-shadow: var(--ui-float);
  }

  .sfd-catch-label svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.75;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* Without: the page the browser opens in place of the form. */
  .sfd-opened {
    position: absolute;
    inset: 0;
    z-index: 3;
    display: flex;
    flex-direction: column;
    background: #2a2e33;
    animation: sfd-fade var(--t-quick) ease both;
  }

  .sfd-tab {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 46px;
    padding: 0 10px;
    background: var(--ui-surface);
    border-bottom: 1px solid var(--ui-line);
  }

  .sfd-tab .ui-btn {
    flex: none;
    padding: 0 12px;
  }

  .sfd-address {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .sfd-view {
    flex: 1 1 auto;
    display: grid;
    place-items: center;
    min-height: 0;
    padding: 14px;
  }

  .sfd-image {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }

  .sfd-page {
    display: grid;
    gap: 8px;
    width: min(100%, 190px);
    padding: 16px 16px 18px;
    border-radius: 3px;
    background: #fff;
    color: #2a2e33;
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
  }

  .sfd-page-title {
    margin-bottom: 4px;
    overflow: hidden;
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .sfd-page-row {
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }

  .sfd-page-row.is-total {
    padding-top: 6px;
    border-top: 1px dashed #b9c0c8;
    font-weight: 600;
  }

  .sfd-page-line {
    height: 6px;
    border-radius: 999px;
    background: #d9dee4;
  }

  .sfd-page-line.is-short {
    width: 60%;
  }

  /* The tray's file, carried by a pointer whose tip is the drop point. */
  .sfd-ghost {
    position: absolute;
    left: 0;
    top: 0;
    z-index: 4;
    pointer-events: none;
  }

  .sfd-ghost.is-gliding {
    transition: transform 900ms var(--ease-settle);
  }

  .sfd-ghost-pointer {
    position: absolute;
    left: -3px;
    top: -2px;
    width: 22px;
    height: 22px;
    fill: #111922;
    stroke: #fff;
    stroke-width: 1.8;
    stroke-linejoin: round;
    filter: drop-shadow(0 1px 1.5px rgba(0, 0, 0, 0.3));
  }

  .sfd-ghost-file {
    position: absolute;
    left: 14px;
    top: 16px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 30px;
    padding: 0 10px 0 8px;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    font-size: var(--fs-small);
    font-weight: 600;
    white-space: nowrap;
    opacity: 0.94;
  }

  .sfd-ghost-file svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .sfd-meter .ui-meter-label {
    flex: 1 1 auto;
    min-width: 0;
  }

  .sfd-meter-value {
    margin-left: auto;
  }

  @keyframes sfd-fade {
    from {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .sfd-catch,
    .sfd-opened {
      animation: none;
    }

    .sfd-ghost.is-gliding {
      transition: none;
    }
  }
</style>
