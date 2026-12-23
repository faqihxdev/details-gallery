<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import {
    DRAFT,
    MAX_PICTURES,
    RULES,
    fileSize,
    freeName,
    folderWith,
    heldWords,
    holdsText,
    isPicture,
    plural,
    refusal,
    shortName,
    stepWords,
    type Listed,
    type Mode,
    type Outcome,
    type Picture,
  } from './pictures';

  interface Props {
    mode: Mode;
    /** The drawn screenshot, as a real PNG file. */
    sample: File | null;
    showState?: boolean;
  }

  let { mode, sample, showState = false }: Props = $props();

  // A card keeps its mode for its whole life; Reset both mounts a new one.
  // svelte-ignore state_referenced_locally
  const attaches = mode === 'attach';
  const uid = `pta-${mode}`;

  let stageEl: HTMLDivElement | undefined = $state();
  let boxEl: HTMLTextAreaElement | undefined = $state();
  let rowEl: HTMLUListElement | undefined = $state();
  let listEl: HTMLUListElement | undefined = $state();
  let moreBelow = $state(false);
  let attachEl: HTMLButtonElement | undefined = $state();
  let panelEl: HTMLDivElement | undefined = $state();

  let message = $state(DRAFT);
  let pictures = $state<Picture[]>([]);
  let choosing = $state(false);
  /** The last picture pasted, which Save it here puts in the folder. */
  let clip = $state.raw<File | null>(null);
  let saved = $state.raw<Listed | null>(null);
  let held = $state('');
  let outcome = $state<Outcome | null>(null);
  let said = $state('');

  /** Every press and paste spent on the picture being attached. */
  let steps = $state.raw<readonly string[]>([]);
  let landed = $state(false);

  let nextId = 0;
  let pastes = 0;
  /** Goes up when everything is cleared, so a picture still being opened is dropped. */
  let session = 0;
  let sayTimer = 0;

  const toSave = $derived(clip ?? sample);
  const folder = $derived(folderWith(saved));

  function step(what: string) {
    steps = landed ? [what] : [...steps, what];
    landed = false;
  }

  function say(text: string) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function conclude(result: Outcome, quiet = false) {
    outcome = result;
    if (stageEl) playTactile(stageEl, result.tone === 'miss' ? 'miss' : 'drop', 0.55);
    if (!quiet) say(result.text);
  }

  async function opens(url: string): Promise<boolean> {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      return true;
    } catch {
      return false;
    }
  }

  /** A browser calls every pasted bitmap image.png, so several would share one name. */
  function nameOf(file: File): string {
    const plain = /^image\.(\w+)$/i.exec(file.name);
    return plain ? `Pasted ${++pastes}.${plain[1]}` : file.name;
  }

  async function add(picture: Picture) {
    pictures = [...pictures, picture];
    await tick();
    rowEl?.scrollTo(rowEl.scrollWidth, 0);
  }

  /** Attaches what it can and says what became of the rest. Null when the card was cleared meanwhile. */
  async function attach(files: readonly File[], name?: string): Promise<Outcome | null> {
    const mine = session;
    // Counted now, so a second paste made while this one is being opened starts a count of its own.
    const taken = steps;
    landed = true;
    const problems: string[] = [];
    const added: string[] = [];
    let left = 0;
    for (const file of files) {
      const why = refusal(file);
      if (why) {
        problems.push(why);
        continue;
      }
      if (pictures.length >= MAX_PICTURES) {
        left += 1;
        continue;
      }
      const url = URL.createObjectURL(file);
      const good = await opens(url);
      const stale = session !== mine;
      const full = pictures.length >= MAX_PICTURES;
      if (stale || !good || full) URL.revokeObjectURL(url);
      if (stale) return null;
      if (!good) problems.push(`${shortName(file.name)} could not be opened as a picture.`);
      else if (full) left += 1;
      else {
        const picture = { id: nextId++, name: name ?? nameOf(file), size: file.size, url };
        added.push(picture.name);
        await add(picture);
      }
    }
    if (left > 0) problems.push(`A message holds ${MAX_PICTURES} pictures, so ${left} ${left === 1 ? 'was' : 'were'} left out.`);
    const refused = problems.length > 1 ? `${problems[0]} ${plural(problems.length - 1, 'more problem')}.` : problems[0];
    if (added.length === 0) {
      if (steps === taken) landed = false;
      return { text: refused, tone: 'miss' };
    }
    return { text: [landedWords(added, taken), refused].filter(Boolean).join(' '), tone: 'hit' };
  }

  function landedWords(names: readonly string[], taken: readonly string[]): string {
    const what = names.length === 1 ? shortName(names[0]) : plural(names.length, 'picture');
    return `Attached ${what} in ${plural(taken.length, 'step')}: ${stepWords(taken)}.`;
  }

  /** What each card makes of files on the clipboard. */
  async function receive(files: readonly File[], quiet = false, nameWentIn = false): Promise<Outcome | null> {
    step('pasted');
    if (files.some(isPicture)) {
      clip = files.find(isPicture) ?? null;
      saved = null;
    }
    const result: Outcome | null = attaches
      ? await attach(files)
      : {
          text: `${nameWentIn ? 'Only the file’s name went in.' : 'The paste did nothing.'} The way in is Attach: save the picture, then find it in the list.`,
          tone: 'miss',
        };
    if (result) conclude(result, quiet);
    return result;
  }

  const textWords = (files: readonly File[]): Outcome => ({
    text: files.some(isPicture) ? 'Pasted the text. The picture of it that came along was left out.' : 'Pasted the text.',
  });

  /**
   * On the whole form, so a paste counts while Attach or Remove has focus too. Text is left to
   * the browser, which pastes it as always.
   */
  function onPaste(e: ClipboardEvent) {
    const data = e.clipboardData;
    if (!data) return;
    const files = [...data.files];
    const words = data.getData('text/plain');
    const text = holdsText(words, files);
    held = heldWords(text, files);
    if (text || files.length === 0) {
      if (text && e.target === boxEl) {
        outcome = textWords(files);
        if (files.length > 0) say(outcome.text);
      }
      return;
    }
    if (attaches) e.preventDefault();
    void receive(files, false, words.trim() !== '' && e.target === boxEl);
  }

  /** The tray’s paste: the same files and text a real one would bring, with no clipboard touched. */
  export async function paste(files: readonly File[], text = ''): Promise<string> {
    closePanel(false);
    await tick();
    const isText = holdsText(text, files);
    held = heldWords(isText, files);
    if (!isText) return (await receive(files, true))?.text ?? '';
    if (boxEl) {
      const at = message.length;
      boxEl.setRangeText(`${at && !message.endsWith('\n') ? '\n' : ''}${text}`, at, at, 'end');
      message = boxEl.value;
      boxEl.scrollTop = boxEl.scrollHeight;
    }
    const result = textWords(files);
    conclude(result, true);
    return result.text;
  }

  async function openPanel() {
    step('opened Attach');
    choosing = true;
    await tick();
    panelEl?.querySelector<HTMLElement>('button')?.focus();
    checkBelow();
  }

  /** Whether the list goes on under its foot, where it then fades out. */
  function checkBelow() {
    moreBelow = listEl ? listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight > 8 : false;
  }

  function closePanel(refocus = true) {
    if (!choosing) return;
    choosing = false;
    if (refocus) void tick().then(() => attachEl?.focus());
  }

  async function saveClip() {
    if (!toSave) return;
    step('saved the picture');
    const name = freeName(/^image\.\w+$/i.test(toSave.name) ? toSave.name.replace(/^image/i, 'Screenshot 124') : toSave.name);
    saved = { name, size: toSave.size, file: toSave };
    say(`Saved as ${name}.`);
    await tick();
    panelEl?.querySelector<HTMLElement>('[data-saved]')?.focus();
    checkBelow();
  }

  async function choose(item: Listed) {
    step('chose the file');
    closePanel();
    if (item.file) {
      const result = await attach([item.file], item.name);
      if (result) conclude(result);
      return;
    }
    if (pictures.length >= MAX_PICTURES) {
      conclude({ text: `A message holds ${MAX_PICTURES} pictures, so ${item.name} was left out.`, tone: 'miss' });
      return;
    }
    await add({ id: nextId++, name: item.name, size: item.size });
    landed = true;
    conclude({ text: `${landedWords([item.name], steps)} It is not the screenshot.` });
  }

  async function remove(index: number) {
    const [gone] = pictures.slice(index, index + 1);
    if (!gone) return;
    if (gone.url) URL.revokeObjectURL(gone.url);
    pictures = pictures.filter((picture) => picture !== gone);
    outcome = { text: `Removed ${shortName(gone.name)}.` };
    say(`Removed ${gone.name}. ${plural(pictures.length, 'picture')} left.`);
    await tick();
    const next = rowEl?.querySelectorAll<HTMLElement>('button')[Math.min(index, pictures.length - 1)];
    (next ?? attachEl)?.focus();
  }

  /** Lets go of every picture, the ones on show and the ones still being opened. */
  function release() {
    session += 1;
    for (const { url } of pictures) if (url) URL.revokeObjectURL(url);
    pictures = [];
    clip = null;
    saved = null;
  }

  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (!message.trim() && pictures.length === 0) {
      conclude({ text: 'Nothing to send yet.', tone: 'miss' });
      return;
    }
    const count = pictures.length;
    release();
    message = '';
    steps = [];
    landed = false;
    conclude({ text: `Sent with ${count ? plural(count, 'picture') : 'no picture'}, for show. Nothing left this page.` });
    boxEl?.focus();
  }

  onDestroy(() => {
    clearTimeout(sayTimer);
    release();
  });
</script>

<!-- A page kept for the Back button would hold the pictures in memory, so they go when it is left. -->
<svelte:window onpagehide={release} />

<div class="pta-stage ui-well" bind:this={stageEl}>
  <form class="pta-form" onsubmit={onSubmit} onpaste={onPaste} inert={choosing} aria-labelledby={`${uid}-title`}>
    <div class="pta-bar">
      <h2 class="pta-title" id={`${uid}-title`}>Report a problem</h2>
      <span class="pta-bar-note">Add a screenshot</span>
    </div>

    <div class="pta-box">
      <textarea
        class="pta-text"
        aria-labelledby={`${uid}-title`}
        aria-describedby={`${uid}-rules`}
        autocomplete="off"
        maxlength="2000"
        placeholder="What went wrong?"
        bind:this={boxEl}
        bind:value={message}
      ></textarea>

      {#if pictures.length > 0}
        <ul class="pta-row" aria-label="Attached pictures" bind:this={rowEl}>
          {#each pictures as picture, i (picture.id)}
            <li class="pta-item">
              {#if picture.url}
                <img class="pta-thumb" src={picture.url} alt="" />
              {:else}
                <span class="pta-thumb is-drawn" aria-hidden="true">
                  <svg viewBox="0 0 16 16"><path d="M2.75 3.25h10.5v9.5H2.75ZM3 11l3-3 2.5 2.5L10.25 9 13 11.5M10.5 6h.01" /></svg>
                </span>
              {/if}
              <span class="pta-file">
                <span class="pta-file-name" title={picture.name}>{picture.name}</span>
                <span class="pta-file-size">{fileSize(picture.size)}</span>
              </span>
              <button
                type="button"
                class="ui-btn ui-btn-icon pta-remove"
                aria-label={`Remove ${picture.name}`}
                onclick={() => remove(i)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.75 4.75l6.5 6.5M11.25 4.75l-6.5 6.5" /></svg>
              </button>
            </li>
          {/each}
        </ul>
      {/if}

      <div class="pta-foot">
        <button type="button" class="ui-btn ui-btn-sm" bind:this={attachEl} onclick={openPanel}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10.9 4.6v6a2.9 2.9 0 0 1-5.8 0V4.2a1.95 1.95 0 0 1 3.9 0v6.2" />
          </svg>
          Attach
        </button>
        <button type="submit" class="ui-btn ui-btn-sm ui-btn-primary">Send</button>
      </div>
    </div>
    <p class="pta-rules" id={`${uid}-rules`}>{RULES}</p>
  </form>

  {#if choosing}
    <div
      class="pta-panel"
      role="dialog"
      tabindex="-1"
      aria-labelledby={`${uid}-choose`}
      bind:this={panelEl}
      onkeydown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        closePanel();
      }}
    >
      <div class="pta-bar">
        <h3 class="pta-title" id={`${uid}-choose`}>Choose a picture</h3>
        <button type="button" class="ui-btn ui-btn-icon pta-close" aria-label="Close the list" onclick={() => closePanel()}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.75 4.75l6.5 6.5M11.25 4.75l-6.5 6.5" /></svg>
        </button>
      </div>
      {#if toSave && !saved}
        <div class="pta-save">
          <span>The screenshot is not a file yet.</span>
          <button type="button" class="ui-btn ui-btn-sm" onclick={saveClip}>Save it here</button>
        </div>
      {/if}
      <ul
        class="pta-list"
        class:has-more={moreBelow}
        aria-label="Pictures folder, drawn for this card"
        bind:this={listEl}
        onscroll={checkBelow}
      >
        {#each folder as item (item.name)}
          <li>
            <button type="button" class="pta-pick" data-saved={item === saved ? '' : undefined} onclick={() => choose(item)}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2.75 3.25h10.5v9.5H2.75ZM3 11l3-3 2.5 2.5L10.25 9 13 11.5M10.5 6h.01" />
              </svg>
              <span class="pta-pick-name">{item.name}</span>
              <span class="pta-file-size">{fileSize(item.size)}</span>
            </button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</div>

{#if attaches}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={held !== ''}></span>
    <span class="ui-meter-label">{held ? 'The clipboard held' : 'No paste yet'}</span>
    {#if held}<span class="ui-meter-value pta-held">{held}</span>{/if}
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">
    Steps
    <span class="ui-count" class:is-ok={landed && steps.length === 1}>{steps.length}</span>
  </span>
  <span class="ui-stat">Attached <span class="ui-count" class:is-ok={pictures.length > 0}>{pictures.length}</span></span>
</p>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    <span>{outcome.text}</span>
  {:else}
    <span class="ui-hint-pointer">Copy a picture and paste it in the box, or press Paste a screenshot.</span>
    <span class="ui-hint-touch">Tap Paste a screenshot under the cards.</span>
  {/if}
</p>

<p class="vh" role="status">{said}</p>

<style>
  .pta-stage {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 268px;
    overflow: hidden;
  }

  .pta-form {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .pta-bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    height: 42px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .pta-title {
    margin: 0;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .pta-bar-note {
    color: var(--ui-muted);
    font-size: var(--fs-label);
  }

  .pta-box {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
    margin: 10px 10px 0;
    border-radius: var(--r-control);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  .pta-box:has(.pta-text:focus-visible) {
    box-shadow:
      inset 0 0 0 2px var(--ui-accent),
      0 0 0 3px var(--ui-accent-soft);
  }

  /* The text gives up the room the pictures take, so the card keeps its height. */
  .pta-text {
    flex: 1 1 0;
    display: block;
    width: 100%;
    min-height: 58px;
    padding: 9px 12px 4px;
    border: 0;
    background: none;
    color: var(--ui-ink);
    font: inherit;
    font-size: 1rem;
    line-height: 1.45;
    caret-color: var(--ui-accent);
    resize: none;
    scrollbar-width: none;
    tab-size: 84px;
  }

  :global(.pm-window) .pta-text:focus-visible {
    outline: none;
  }

  .pta-row {
    flex: none;
    display: flex;
    gap: 6px;
    margin: 0;
    padding: 0 8px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    list-style: none;
  }

  .pta-item {
    position: relative;
    flex: 1 0 min(100%, 212px);
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 5px 8px 5px 5px;
    border-radius: var(--r-chip);
    background: var(--ui-accent-soft);
  }

  .pta-thumb {
    flex: none;
    width: 56px;
    height: 42px;
    border-radius: 4px;
    background: var(--ui-surface);
    box-shadow: 0 0 0 1px var(--ui-line);
    object-fit: cover;
  }

  .pta-thumb.is-drawn {
    display: grid;
    place-items: center;
  }

  .pta-thumb svg,
  .pta-pick svg {
    flex: none;
    width: 18px;
    height: 18px;
    fill: none;
    stroke: var(--ui-accent);
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .pta-file {
    flex: 1 1 auto;
    display: grid;
    min-width: 0;
    line-height: 1.3;
  }

  .pta-file-name,
  .pta-pick-name {
    overflow: hidden;
    font-size: var(--fs-small);
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .pta-file-size {
    flex: none;
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
  }

  .pta-remove {
    flex: none;
  }

  .pta-foot {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-2);
    padding: 6px 8px 8px;
  }

  .pta-rules {
    margin: 0;
    padding: 7px 12px 9px;
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    line-height: 1.35;
  }

  .pta-panel {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    flex-direction: column;
    border-radius: inherit;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    outline: none;
  }

  .pta-close {
    margin-right: -6px;
  }

  .pta-save {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-2);
    padding: 7px 10px 7px 14px;
    background: var(--ui-sunken);
    font-size: var(--fs-small);
    line-height: 1.3;
  }

  .pta-list {
    flex: 1 1 0;
    min-height: 0;
    margin: 0;
    padding: 6px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    list-style: none;
  }

  /* A row brought in by focus stops above the fade. */
  .pta-list.has-more {
    scroll-padding-bottom: 52px;
    -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 52px), transparent);
    mask-image: linear-gradient(to bottom, #000 calc(100% - 52px), transparent);
  }

  .pta-pick {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 44px;
    padding: 0 8px;
    border: 0;
    border-radius: var(--r-chip);
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  :global(.pm-window) .pta-pick:focus-visible {
    outline-offset: -2px;
  }

  @media (hover: hover) and (pointer: fine) {
    .pta-pick:hover {
      background: var(--ui-sunken);
    }
  }

  .pta-pick-name {
    flex: 1 1 auto;
  }

  .pta-held {
    margin-left: auto;
  }
</style>
