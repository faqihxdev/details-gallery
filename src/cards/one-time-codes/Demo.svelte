<script lang="ts">
  import { onDestroy } from 'svelte';
  import CodeField from './CodeField.svelte';
  import { SENDER, SHOWN } from './code';

  const COPIED_MS = 1600;

  let showField = $state(false);
  let pairEl: HTMLDivElement | undefined = $state();
  let codeEl: HTMLSpanElement | undefined = $state();
  let splitField: CodeField | undefined = $state();
  let singleField: CodeField | undefined = $state();
  let copied = $state(false);
  let trayStatus = $state('');

  let copiedTimer: ReturnType<typeof setTimeout> | undefined;

  function both(run: (field: CodeField) => void) {
    if (splitField) run(splitField);
    if (singleField) run(singleField);
  }

  function selectCode(): boolean {
    const selection = window.getSelection();
    if (!codeEl || !selection) return false;
    selection.selectAllChildren(codeEl);
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  }

  async function copyCode() {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(SHOWN);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) ok = selectCode();
    copied = ok;
    trayStatus = ok
      ? `Copied ${SHOWN}. Paste it into either card.`
      : 'Couldn’t copy. The code is selected: press Ctrl+C, or Command+C on a Mac.';
    clearTimeout(copiedTimer);
    if (ok) copiedTimer = setTimeout(() => (copied = false), COPIED_MS);
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function pasteForMe() {
    both((field) => field.paste(SHOWN));
    bringPairIntoView();
    trayStatus = `Pasted ${SHOWN} into both cards.`;
  }

  function clearBoth() {
    both((field) => field.clear());
    trayStatus = 'Both cards cleared.';
  }

  onDestroy(() => clearTimeout(copiedTimer));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        <CodeField mode="split" bind:this={splitField} />
      </div>
    </figure>

    <figure class="pm-pair-card pm-with">
      <i class="pm-card-line" aria-hidden="true"></i>
      <i class="pm-foil-base" aria-hidden="true"></i>
      <i class="pm-foil-tex" aria-hidden="true"></i>
      <i class="pm-foil-glare" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        With
        <label class="pm-switch">
          <input type="checkbox" role="switch" bind:checked={showField} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show field
        </label>
      </figcaption>
      <div class="pm-window">
        <CodeField mode="single" {showField} bind:this={singleField} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel">
    <div class="sms" role="group" aria-label="Text message from {SENDER}">
      <p class="sms-from">{SENDER} <span class="sms-when">now</span></p>
      <p class="sms-text">Your {SENDER} code is <span class="sms-code" bind:this={codeEl}>{SHOWN}</span></p>
    </div>
    <ul class="pm-tray-list">
      <li>
        <button type="button" class="pm-chip copy" onclick={copyCode}>
          <span class="face" class:is-on={!copied}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5.5 5.5V3.75c0-.7.55-1.25 1.25-1.25h5.5c.7 0 1.25.55 1.25 1.25v5.5c0 .7-.55 1.25-1.25 1.25H10.5M3.75 5.5h5.5c.7 0 1.25.55 1.25 1.25v5.5c0 .7-.55 1.25-1.25 1.25h-5.5c-.7 0-1.25-.55-1.25-1.25v-5.5c0-.7.55-1.25 1.25-1.25z" />
            </svg>
            Copy code
          </span>
          <span class="face" class:is-on={copied}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4 6.6 11.4 12.5 5" /></svg>
            Copied
          </span>
        </button>
      </li>
      <li>
        <button type="button" class="pm-chip" onclick={pasteForMe}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5.5 2.5h5v2h-5zM10.5 3.5h1.25c.7 0 1.25.55 1.25 1.25v8c0 .7-.55 1.25-1.25 1.25h-7.5c-.7 0-1.25-.55-1.25-1.25v-8c0-.7.55-1.25 1.25-1.25H5.5" />
          </svg>
          Paste for me
        </button>
      </li>
    </ul>
    <button type="button" class="pm-chip" onclick={clearBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Clear both
    </button>
    <p class="vh" role="status">{trayStatus}</p>
  </div>
</div>

<style>
  .pm-pair {
    scroll-margin-top: var(--s-3);
  }

  /* Both labels share one cell, so the chip keeps its width when it says Copied. */
  .copy {
    display: inline-grid;
    place-items: center;
  }

  .face {
    grid-area: 1 / 1;
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
    visibility: hidden;
  }

  .face.is-on {
    visibility: visible;
  }

  .sms {
    max-width: 260px;
    padding: 7px 12px 8px;
    border-radius: 14px 14px 14px 4px;
    background: var(--mat-glass-hover);
    box-shadow: inset 0 0 0 1px var(--mat-glass-line);
    line-height: 1.4;
  }

  .sms-from {
    display: flex;
    justify-content: space-between;
    gap: var(--s-3);
    color: var(--mat-ink-3);
    font-size: var(--fs-micro);
    font-weight: 600;
  }

  .sms-when {
    font-weight: 500;
  }

  .sms-text {
    color: var(--mat-ink);
    font-weight: 500;
  }

  .sms-code {
    font-family: var(--font-mono);
    font-weight: 600;
    white-space: nowrap;
    user-select: all;
    -webkit-user-select: all;
  }

  @media (max-width: 520px) {
    .sms {
      max-width: none;
    }

    .pm-tray-list > li {
      flex: 1 1 0;
    }

    .pm-tray-list .pm-chip {
      width: 100%;
      justify-content: center;
    }
  }
</style>
