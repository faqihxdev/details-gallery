<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { History, footOf, insert, selectionIn, type Spot } from './editor';
  import { measure, measurePaste, nameMeaning, nameStyles, readHtml, readText, styleCount, type Mode, type Reading } from './paste';

  interface Props {
    mode: Mode;
    /** Outlines the bold, links and lists in the message. */
    showKept?: boolean;
  }

  interface Outcome {
    text: string;
    tone?: 'hit' | 'miss';
  }

  let { mode, showKept = false }: Props = $props();

  const NOTHING: Reading = { fonts: 0, sizes: 0, colours: 0, highlights: 0, bold: 0, italics: 0, links: 0, lists: 0 };

  let fieldEl: HTMLDivElement | undefined = $state();
  let reading = $state(NOTHING);
  let outcome = $state<Outcome | null>(null);
  let said = $state('');
  let sayTimer = 0;
  let history: History | undefined;
  let seed: Node[] = [];

  const styles = $derived(styleCount(reading));

  /** Read out even when the words are the same as last time. */
  function say(text: string) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function read() {
    if (fieldEl) reading = measure(fieldEl);
  }

  function outcomeOf(pasted: Reading): Outcome {
    const look = nameStyles(pasted);
    const meaning = nameMeaning(pasted);
    if (mode === 'styled') {
      return look ? { text: `The paste brought ${look} into the message.`, tone: 'miss' } : { text: 'The paste had no style of its own to bring.' };
    }
    if (!look && !meaning) return { text: 'The paste had no style, so there was nothing to drop.' };
    return { text: `Kept ${meaning || 'the words'}. ${look ? `Dropped ${look}.` : 'There was no style to drop.'}`, tone: 'hit' };
  }

  function atFoot(field: HTMLElement): [Spot, Spot] {
    const foot = footOf(field);
    return [foot, foot];
  }

  /** Every paste comes through here: the visitor's own, a drop, or the tray's. */
  function put(html: string, text: string, where: (field: HTMLElement) => [Spot, Spot] | null): Spot | null {
    if (!fieldEl) return null;
    const rich = html ? readHtml(html) : [];
    const blocks = rich.length ? rich : readText(text);
    if (!blocks.length) {
      outcome = { text: 'There was no text in that paste, so nothing went in.' };
      return null;
    }
    history?.remember();
    const [from, to] = where(fieldEl) ?? atFoot(fieldEl);
    const caret = insert(fieldEl, from, to, blocks, mode, !rich.length);
    outcome = rich.length ? outcomeOf(measurePaste(fieldEl, blocks)) : { text: 'That was plain text, so it came with no style.' };
    read();
    playTactile(fieldEl, outcome.tone === 'miss' ? 'miss' : 'select', 0.5);
    return caret;
  }

  function putAtCaret(data: DataTransfer | null) {
    if (!data || !fieldEl) return;
    const caret = put(data.getData('text/html'), data.getData('text/plain'), selectionIn);
    if (caret) {
      getSelection()?.collapse(...caret);
      showLine(caret[0]);
    }
    if (outcome) say(outcome.text);
  }

  /** Scrolls only the field, to the line the caret is on. */
  function showLine(node: Node) {
    const line = (node instanceof HTMLElement ? node : node.parentElement)?.getBoundingClientRect();
    if (!line || !fieldEl) return;
    const box = fieldEl.getBoundingClientRect();
    if (line.bottom > box.bottom) fieldEl.scrollTop += line.bottom - box.bottom + 12;
    else if (line.top < box.top) fieldEl.scrollTop -= box.top - line.top + 12;
  }

  function onPaste(e: ClipboardEvent) {
    e.preventDefault();
    putAtCaret(e.clipboardData);
  }

  function onDrop(e: DragEvent) {
    // A browser puts in what is dropped with its images, and opens a dropped file.
    e.preventDefault();
    const spot = document.caretPositionFromPoint?.(e.clientX, e.clientY);
    fieldEl?.focus();
    if (spot && fieldEl?.contains(spot.offsetNode)) getSelection()?.collapse(spot.offsetNode, spot.offset);
    putAtCaret(e.dataTransfer);
  }

  function step(way: 'back' | 'forward') {
    if (!history?.go(way)) return;
    read();
    outcome = { text: way === 'back' ? 'Undid the last change.' : 'Redid the change.' };
    say(outcome.text);
  }

  function onBeforeInput(e: InputEvent) {
    if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') {
      e.preventDefault();
      step(e.inputType === 'historyUndo' ? 'back' : 'forward');
    } else if (/^insertFrom(Paste|Drop|Yank)/.test(e.inputType)) {
      // Any way in that did not go through the events above.
      e.preventDefault();
      putAtCaret(e.dataTransfer);
    } else history?.remember(e.inputType === 'insertText' || e.inputType === 'insertCompositionText');
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key !== 'z' && (key !== 'y' || e.metaKey)) return;
    e.preventDefault();
    step(key === 'y' || e.shiftKey ? 'forward' : 'back');
  }

  function onInput() {
    outcome = null;
    read();
  }

  /** Pastes at the foot of the message, and gives back what became of it. */
  export function paste(html: string, text: string): string {
    if (!fieldEl) return '';
    put(html, text, atFoot);
    fieldEl.scrollTop = fieldEl.scrollHeight;
    return outcome?.text ?? '';
  }

  export function clear() {
    clearTimeout(sayTimer);
    said = '';
    outcome = null;
    history?.clear();
    fieldEl?.replaceChildren(...seed.map((node) => node.cloneNode(true)));
    fieldEl?.scrollTo(0, 0);
    read();
  }

  onMount(() => {
    if (!fieldEl) return;
    history = new History(fieldEl);
    seed = [...fieldEl.childNodes].map((node) => node.cloneNode(true));
    read();
  });

  onDestroy(() => clearTimeout(sayTimer));
</script>

<div class="cp-stage ui-well">
  <p class="cp-to" aria-hidden="true"><i class="cp-face">P</i> To Priya</p>
  <!-- One line, as the field keeps the spaces in it. -->
  <div
    class="cp-field"
    class:is-marked={showKept}
    contenteditable="true"
    role="textbox"
    tabindex="0"
    aria-multiline="true"
    aria-label="Message to Priya"
    spellcheck="false"
    bind:this={fieldEl}
    onpaste={onPaste}
    ondrop={onDrop}
    ondragstart={(e) => e.preventDefault()}
    onbeforeinput={onBeforeInput}
    onkeydown={onKeyDown}
    oninput={onInput}
  ><p>Shall we make this on Sunday?</p><p><br /></p></div>
</div>

<p class="ui-stats">
  <span class="ui-stat">
    Page styles
    <span class="ui-count" class:is-ok={styles === 0} class:is-error={styles > 0}>{styles}</span>
  </span>
  <span class="ui-stat">Bold <span class="ui-count">{reading.bold}</span></span>
  <span class="ui-stat">Links <span class="ui-count">{reading.links}</span></span>
</p>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    <span>{outcome.text}</span>
  {:else if mode === 'clean'}
    Paste the recipe below, or copy from any web page and paste it here.
  {:else}
    Paste the same text here, then type after it.
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .cp-stage {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    background: var(--ui-surface);
  }

  .cp-to {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--s-2);
    height: 44px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
    font-size: var(--fs-small);
    font-weight: 600;
  }

  .cp-face {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--ui-line);
    font-size: var(--fs-micro);
    font-style: normal;
  }

  /* The field keeps its height as text comes in, and scrolls inside, so the card keeps its size. */
  .cp-field {
    flex: 1 1 236px;
    height: 236px;
    padding: 10px 14px 12px;
    overflow: hidden auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    font-size: 1rem;
    line-height: 1.45;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    caret-color: var(--ui-accent);
  }

  :global(.pm-window) .cp-field:focus-visible {
    outline: 2px solid var(--ui-accent);
    outline-offset: -2px;
    border-radius: 0 0 var(--r-well) var(--r-well);
  }

  /* Pasted parts are made by script, so they carry no scope of their own. */
  .cp-field :global(:is(ul, ol)) {
    margin: 0;
    padding-left: 1.4em;
  }

  .cp-field :global(ul) {
    list-style: disc;
  }

  .cp-field :global(ol) {
    list-style: decimal;
  }

  .cp-field :global(p) {
    margin: 0;
  }

  .cp-field :global(:is(b, strong)) {
    font-weight: 700;
  }

  .cp-field :global(a) {
    color: var(--ui-accent);
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .cp-field.is-marked :global(:is(b, strong, a, ul, ol)) {
    width: fit-content;
    border-radius: 3px;
    outline: 1px dashed var(--ui-accent-vivid);
    outline-offset: 0;
  }
</style>
