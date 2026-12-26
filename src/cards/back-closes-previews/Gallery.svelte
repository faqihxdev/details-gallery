<script lang="ts">
  import { tick } from 'svelte';
  import { scrollFade } from '../../lib/scroll-fade';
  import { playTactile } from '../../lib/tactile-audio';
  import Scene from './Scene.svelte';
  import { ALBUMS, HOST, START, entryLabel, entryPath, photos, type Entry, type Mode } from './albums';

  type Via = 'Close' | 'Escape';

  type Outcome =
    | { kind: 'left'; from: string; to: string }
    | { kind: 'closed-back'; album: string }
    | { kind: 'closed'; via: Via }
    | { kind: 'went'; to: string }
    | { kind: 'first' }
    | { kind: 'opened'; album: string };

  let { mode }: { mode: Mode } = $props();

  // A card keeps its mode for its whole life; Reset both mounts a new one.
  // svelte-ignore state_referenced_locally
  const closes = mode === 'close';
  const uid = closes ? 'bcp-with' : 'bcp-without';

  let stageEl: HTMLDivElement | undefined = $state();
  let screenEl: HTMLDivElement | undefined = $state();
  let headingEl: HTMLHeadingElement | undefined = $state();
  let closeEl: HTMLButtonElement | undefined = $state();

  /** The phone's history: every entry, and which one the phone is on. */
  let entries = $state<Entry[]>(START.map((entry) => ({ ...entry })));
  let at = $state(START.length - 1);
  /** The photo on screen. With keeps it in the history entry too; Without keeps it only here. */
  let photo = $state<number | null>(null);
  /** Which way the last page change went, so the new page slides in from that side. */
  let travel = $state<'forward' | 'back' | null>(null);
  let pageKey = $state(0);

  let backs = $state(0);
  let left = $state(0);
  let closedByBack = $state(0);
  let outcome = $state<Outcome | null>(null);
  let statusText = $state('');

  const here = $derived(entries[at]);
  const album = $derived(here.album === null ? null : ALBUMS[here.album]);
  const shown = $derived(album && photo !== null ? album.photos[photo] : null);
  const stack = $derived(entries.slice(0, at + 1));

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } | null => {
    const o = outcome;
    if (!o) return null;
    switch (o.kind) {
      case 'left':
        return { text: `Back skipped the photo and left ${o.from} for ${o.to}.`, tone: 'miss' };
      case 'closed-back':
        return { text: `Back closed the photo and kept you in ${o.album}.`, tone: 'hit' };
      case 'closed':
        return {
          text: `${o.via === 'Close' ? 'Closed the photo' : 'Escape closed the photo'}${closes ? ' and took its history entry with it' : ''}.`,
        };
      case 'went':
        return { text: `Back went to ${o.to}.` };
      case 'first':
        return { text: 'Albums is the first page in this phone’s history.' };
      case 'opened':
        return { text: `Opened ${o.album}.` };
    }
  });

  function sound(voice: Parameters<typeof playTactile>[1], gain?: number) {
    if (stageEl) playTactile(stageEl, voice, gain);
  }

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    statusText = '';
    if (!text) return;
    await tick();
    statusText = text;
  }

  const tileEl = (index: number) => screenEl?.querySelectorAll<HTMLButtonElement>('.bcp-tile')[index];

  /** Adds an entry after the current one, dropping any the person had gone back past. */
  function push(entry: Entry) {
    entries = [...entries.slice(0, at + 1), entry];
    at = entries.length - 1;
  }

  async function openAlbum(index: number) {
    push({ album: index, photo: null });
    photo = null;
    travel = 'forward';
    pageKey += 1;
    outcome = { kind: 'opened', album: ALBUMS[index].title };
    say('');
    await tick();
    headingEl?.focus();
    sound('select', 0.4);
  }

  async function openPhoto(index: number) {
    if (here.album === null || photo !== null) return;
    if (closes) push({ album: here.album, photo: index });
    photo = index;
    outcome = null;
    say('');
    await tick();
    closeEl?.focus();
    sound('panel-open', 0.45);
  }

  /** Focus goes back to the photo's tile only if it was in the viewer, which is about to go. */
  async function returnFocus(index: number, hadFocus: boolean) {
    await tick();
    if (hadFocus) tileEl(index)?.focus();
  }

  async function back() {
    backs += 1;
    if (at === 0) {
      outcome = { kind: 'first' };
      say(hint?.text ?? '');
      sound('detent', 0.6);
      return;
    }

    const from = entries[at];
    const open = photo;
    const inViewer = !!screenEl?.querySelector('.bcp-viewer')?.contains(document.activeElement);
    at -= 1;
    const to = entries[at];

    if (from.photo !== null && open !== null) {
      // With: the entry Back left was the photo's own, so popping it closes the photo.
      photo = to.photo;
      closedByBack += 1;
      outcome = { kind: 'closed-back', album: entryLabel(to) };
      say(hint?.text ?? '');
      sound('panel-close', 0.45);
      await returnFocus(open, inViewer);
      return;
    }

    photo = null;
    travel = 'back';
    pageKey += 1;
    if (open !== null) {
      left += 1;
      outcome = { kind: 'left', from: entryLabel(from), to: entryLabel(to) };
      say(hint?.text ?? '');
      sound('miss', 0.6);
    } else {
      outcome = { kind: 'went', to: entryLabel(to) };
      say(hint?.text ?? '');
      sound('panel-close', 0.35);
    }
    if (inViewer) {
      await tick();
      headingEl?.focus();
    }
  }

  /** Close or Escape. With also takes away the photo's history entry, as history.back() would. */
  async function closePhoto(via: Via) {
    const open = photo;
    if (open === null) return;
    const inViewer = !!screenEl?.querySelector('.bcp-viewer')?.contains(document.activeElement);
    if (closes && entries[at].photo !== null) at -= 1;
    photo = null;
    outcome = { kind: 'closed', via };
    say(hint?.text ?? '');
    sound('panel-close', 0.45);
    await returnFocus(open, inViewer);
  }

  function onStageKeydown(e: KeyboardEvent) {
    // Opening a photo moves focus to Close and closing it moves focus back to the photo, so a
    // held Enter would open and close it for as long as it repeats.
    if (e.key === 'Enter' && e.repeat) {
      e.preventDefault();
      return;
    }
    if (e.key === 'Escape' && photo !== null && !e.isComposing) {
      e.preventDefault();
      void closePhoto('Escape');
    }
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="bcp-stage ui-well" bind:this={stageEl} onkeydown={onStageKeydown}>
  <div class="bcp-phone">
    <div class="bcp-screen" bind:this={screenEl}>
      <p class="bcp-url">
        <span class="vh">Address:</span>
        <span class="bcp-host">{HOST}</span><span class="bcp-path" class:is-photo={here.photo !== null}
          >{entryPath(here)}</span
        >
      </p>

      <div class="bcp-view">
        {#key pageKey}
          <div
            class="bcp-page ui-scroll"
            class:is-forward={travel === 'forward'}
            class:is-back={travel === 'back'}
            inert={!!shown}
            use:scrollFade
          >
            {#if album === null}
              <h2 class="bcp-title" id={`${uid}-title`} tabindex="-1" bind:this={headingEl}>Albums</h2>
              <ul class="bcp-albums" aria-labelledby={`${uid}-title`}>
                {#each ALBUMS as item, index (item.slug)}
                  <li>
                    <button type="button" class="bcp-album" onclick={() => openAlbum(index)}>
                      <span class="bcp-cover"><Scene kind={item.photos[0].scene} /></span>
                      <span class="bcp-album-text">
                        <span class="bcp-album-name">{item.title}</span>
                        <span class="bcp-album-note">{photos(item.photos.length)}</span>
                      </span>
                    </button>
                  </li>
                {/each}
              </ul>
            {:else}
              <div class="bcp-head">
                <h2 class="bcp-title" id={`${uid}-title`} tabindex="-1" bind:this={headingEl}>{album.title}</h2>
                <span class="bcp-note">{photos(album.photos.length)}</span>
              </div>
              <ul class="bcp-grid" aria-labelledby={`${uid}-title`}>
                {#each album.photos as item, index (item.name)}
                  <li>
                    <button
                      type="button"
                      class="bcp-tile"
                      aria-label={item.name}
                      aria-haspopup="dialog"
                      onclick={() => openPhoto(index)}
                    >
                      <Scene kind={item.scene} />
                    </button>
                  </li>
                {/each}
              </ul>
            {/if}
          </div>
        {/key}

        {#if shown && album && photo !== null}
          <div class="bcp-viewer" role="dialog" tabindex="-1" aria-label={`${shown.name}, photo ${photo + 1} of ${album.photos.length}`}>
            <div class="bcp-photo"><Scene kind={shown.scene} /></div>
            <div class="bcp-viewer-bar">
              <span class="bcp-count">{photo + 1} of {album.photos.length}</span>
              <button
                type="button"
                class="bcp-close"
                aria-label="Close photo"
                aria-keyshortcuts="Escape"
                bind:this={closeEl}
                onclick={() => closePhoto('Close')}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
              </button>
            </div>
            <p class="bcp-caption">{shown.name}</p>
          </div>
        {/if}
      </div>

      <div class="bcp-nav">
        <button type="button" class="bcp-back" onclick={back}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 3.2v9.6L4 8Z" /></svg>
          Back
        </button>
        <i class="bcp-home" aria-hidden="true"></i>
      </div>
    </div>
  </div>
</div>

<div class="ui-meter bcp-history">
  <span class="ui-meter-dot" class:is-lit={here.photo !== null}></span>
  <span class="ui-meter-label" id={`${uid}-history`}>History</span>
  <ol class="bcp-stack" aria-labelledby={`${uid}-history`}>
    {#each stack as entry, index (index)}
      <li class:is-here={index === at} class:is-photo={entry.photo !== null} aria-current={index === at ? 'page' : undefined}>
        {entryLabel(entry)}
      </li>
    {/each}
  </ol>
</div>

<p class="ui-stats">
  <span class="ui-stat">Back presses <span class="ui-count">{backs}</span></span>
  {#if closes}
    <span class="ui-stat">Closed by Back <span class="ui-count" class:is-ok={closedByBack > 0}>{closedByBack}</span></span>
  {:else}
    <span class="ui-stat">Left the album <span class="ui-count" class:is-error={left > 0}>{left}</span></span>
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
  {:else if shown}
    <span class="ui-hint-pointer">Press the phone’s Back. Close and Escape work too.</span>
    <span class="ui-hint-touch">Tap the phone’s Back. Close works too.</span>
  {:else if album}
    <span class="ui-hint-pointer">Open a photo, then press the phone’s Back.</span>
    <span class="ui-hint-touch">Tap a photo, then tap the phone’s Back.</span>
  {:else}
    <span class="ui-hint-pointer">Open an album.</span>
    <span class="ui-hint-touch">Tap an album.</span>
  {/if}
</p>

<p class="vh" aria-live="polite">{statusText}</p>

<style>
  .bcp-stage {
    position: relative;
    flex: 1 1 auto;
    display: grid;
    place-items: center;
    min-width: 0;
    padding: 8px;
  }

  .bcp-phone {
    width: min(100%, 250px);
    padding: 5px;
    border-radius: 27px;
    background: #20252b;
    box-shadow:
      0 0 0 1px rgba(16, 26, 40, 0.2),
      0 10px 22px -10px rgba(16, 26, 40, 0.45);
  }

  .bcp-screen {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 254px;
    overflow: hidden;
    border-radius: 22px;
    background: var(--ui-surface);
  }

  .bcp-url {
    flex: none;
    margin: 8px 8px 0;
    padding: 4px 8px;
    overflow: hidden;
    border-radius: var(--r-pill);
    background: var(--ui-sunken);
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    line-height: 1.4;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .bcp-path {
    color: var(--ui-ink);
  }

  .bcp-path.is-photo {
    color: var(--ui-accent);
    font-weight: 600;
  }

  .bcp-view {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
  }

  .bcp-page {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    padding: 8px 8px 6px;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .bcp-page.is-forward {
    animation: bcp-in var(--t-settle) var(--ease-settle) both;
    --bcp-from: 14px;
  }

  .bcp-page.is-back {
    animation: bcp-in var(--t-settle) var(--ease-settle) both;
    --bcp-from: -14px;
  }

  .bcp-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-2);
  }

  .bcp-title {
    margin: 0 2px 6px;
    font-size: var(--fs-body);
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .bcp-note,
  .bcp-album-note {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
  }

  .bcp-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .bcp-tile {
    display: block;
    width: 100%;
    aspect-ratio: 5 / 4;
    padding: 0;
    overflow: hidden;
    border: 0;
    border-radius: 6px;
    background: var(--ui-sunken);
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: transform var(--t-press) ease;
  }

  .bcp-tile:active {
    transform: scale(0.96);
  }

  .bcp-albums {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .bcp-album {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 56px;
    padding: 6px;
    border: 0;
    border-radius: var(--r-control);
    background: var(--ui-sunken);
    color: var(--ui-ink);
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  @media (hover: hover) and (pointer: fine) {
    .bcp-album:hover {
      background: var(--ui-accent-soft);
    }
  }

  .bcp-cover {
    flex: none;
    width: 44px;
    height: 44px;
    overflow: hidden;
    border-radius: 6px;
  }

  .bcp-album-text {
    display: grid;
    gap: 1px;
  }

  .bcp-album-name {
    font-weight: 600;
  }

  .bcp-viewer {
    position: absolute;
    inset: 0;
    z-index: 2;
    background: #121418;
    color: #f2f4f7;
    outline: none;
    animation: bcp-open var(--t-settle) var(--ease-settle) both;
  }

  .bcp-photo {
    position: absolute;
    inset: 0;
  }

  /* The controls sit on the photo, on a shade that keeps them legible over a light sky. */
  .bcp-viewer-bar,
  .bcp-caption {
    position: absolute;
    left: 0;
    right: 0;
    z-index: 1;
  }

  .bcp-viewer-bar {
    top: 0;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    min-height: 76px;
    padding: 0 0 32px 12px;
    background: linear-gradient(rgb(10 12 16 / 0.72), rgb(10 12 16 / 0.5) 40%, transparent);
  }

  .bcp-count {
    font-size: var(--fs-label);
    line-height: 44px;
    font-variant-numeric: tabular-nums;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
  }

  .bcp-close {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: inherit;
    cursor: pointer;
    touch-action: manipulation;
  }

  .bcp-close svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.5));
  }

  @media (hover: hover) and (pointer: fine) {
    .bcp-close:hover {
      background: rgba(255, 255, 255, 0.16);
    }
  }

  .bcp-close:focus-visible {
    outline: 2px solid #fff;
    outline-offset: -4px;
  }

  .bcp-caption {
    bottom: 0;
    display: flex;
    align-items: flex-end;
    min-height: 76px;
    padding: 36px 12px 10px;
    background: linear-gradient(to top, rgb(10 12 16 / 0.72), rgb(10 12 16 / 0.5) 40%, transparent);
    font-size: var(--fs-small);
  }

  .bcp-nav {
    position: relative;
    flex: none;
    display: flex;
    align-items: center;
    height: 44px;
    border-top: 1px solid var(--ui-line);
    background: var(--ui-surface);
  }

  .bcp-back {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 44px;
    padding: 0 14px 0 12px;
    border: 0;
    border-radius: 0 0 0 22px;
    background: transparent;
    color: var(--ui-ink);
    font: inherit;
    font-size: var(--fs-label);
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: background-color var(--t-quick) ease;
  }

  .bcp-back svg {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linejoin: round;
  }

  @media (hover: hover) and (pointer: fine) {
    .bcp-back:hover {
      background: var(--ui-accent-soft);
    }
  }

  .bcp-back:active {
    background: var(--ui-accent-strong);
    transition-duration: var(--t-press);
  }

  .bcp-back:focus-visible,
  .bcp-album:focus-visible {
    outline-offset: -2px;
  }

  .bcp-home {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 40px;
    height: 4px;
    margin: -2px 0 0 -20px;
    border-radius: var(--r-pill);
    background: var(--ui-line);
    pointer-events: none;
  }

  .bcp-history {
    flex-wrap: wrap;
    row-gap: 4px;
  }

  .bcp-stack {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .bcp-stack li {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--ui-muted);
    font-size: var(--fs-label);
  }

  .bcp-stack li + li::before {
    content: "›";
    color: var(--ui-muted);
  }

  .bcp-stack li.is-here {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .bcp-stack li.is-photo {
    color: var(--ui-accent);
  }

  @keyframes bcp-in {
    from {
      opacity: 0;
      transform: translateX(var(--bcp-from));
    }
  }

  @keyframes bcp-open {
    from {
      opacity: 0;
      transform: scale(0.94);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .bcp-page.is-forward,
    .bcp-page.is-back,
    .bcp-viewer {
      animation: none;
    }

    .bcp-tile {
      transition: none;
    }
  }
</style>
