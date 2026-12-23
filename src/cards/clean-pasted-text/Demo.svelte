<script lang="ts">
  import { onDestroy } from 'svelte';
  import PairCard from '../../components/PairCard.svelte';
  import Message from './Message.svelte';
  import { RECIPE_HTML, RECIPE_SHOWN, RECIPE_TEXT } from './sample';

  let showKept = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let styled: Message | undefined = $state();
  let clean: Message | undefined = $state();
  let trayNote = $state('');
  let noteTimer = 0;

  /** Read out even when the words are the same as last time. */
  function say(text: string) {
    clearTimeout(noteTimer);
    trayNote = '';
    noteTimer = window.setTimeout(() => (trayNote = text), 60);
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function pasteIntoBoth() {
    const without = styled?.paste(RECIPE_HTML, RECIPE_TEXT);
    const withIt = clean?.paste(RECIPE_HTML, RECIPE_TEXT);
    bringPairIntoView();
    say(`Pasted the recipe into both. Without: ${without} With: ${withIt}`);
  }

  /** Copied or dragged by hand, the piece carries the page's own HTML, link included. */
  function carry(data: DataTransfer | null) {
    data?.setData('text/html', RECIPE_HTML);
    data?.setData('text/plain', RECIPE_TEXT);
  }

  function onCopy(e: ClipboardEvent) {
    e.preventDefault();
    carry(e.clipboardData);
  }

  function reset() {
    styled?.clear();
    clean?.clear();
    say('Both messages reset.');
  }

  onDestroy(() => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <div class="pm-pair" bind:this={pairEl}>
    <PairCard side="without">
      <Message mode="styled" bind:this={styled} />
    </PairCard>
    <PairCard side="with" toggle="Show what’s kept" bind:on={showKept}>
      <Message mode="clean" {showKept} bind:this={clean} />
    </PairCard>
  </div>

  <div class="pm-tray pm-panel">
    <div
      class="cp-page"
      role="group"
      aria-label="Piece of a recipe page"
      oncopy={onCopy}
      ondragstart={(e) => carry(e.dataTransfer)}
    >
      <!-- The card's own sample, never a paste. -->
      {@html RECIPE_SHOWN}
    </div>
    <ul class="pm-tray-list">
      <li>
        <button type="button" class="pm-chip" onclick={pasteIntoBoth}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5.5 2.5h5v2h-5zM10.5 3.5h1.25c.7 0 1.25.55 1.25 1.25v8c0 .7-.55 1.25-1.25 1.25h-7.5c-.7 0-1.25-.55-1.25-1.25v-8c0-.7.55-1.25 1.25-1.25H5.5" />
          </svg>
          Paste into both
        </button>
      </li>
      <li>
        <button type="button" class="pm-chip" onclick={reset}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
          </svg>
          Reset both
        </button>
      </li>
    </ul>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  .pm-pair {
    scroll-margin-top: var(--s-3);
  }

  .cp-page {
    border-radius: var(--r-chip);
    overflow: hidden;
    -webkit-user-select: all;
    user-select: all;
  }

  .cp-page > :global(div) {
    display: grid;
    grid-template-columns: auto auto;
    gap: 2px var(--s-5);
    padding: 10px 14px;
  }

  .cp-page :global(:is(h3, p, ul)) {
    margin: 0;
  }

  .cp-page :global(p) {
    grid-column: 1;
    max-width: 24ch;
  }

  .cp-page :global(ul) {
    grid-area: 1 / 2 / 3 / 3;
    align-self: center;
    padding-left: 1.2em;
    list-style: disc;
  }

  @media (max-width: 520px) {
    .cp-page > :global(div) {
      display: block;
    }

    .cp-page :global(p) {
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
