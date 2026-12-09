<script lang="ts">
  import { onDestroy } from 'svelte';
  import Search from './Search.svelte';
  import { PACE, WORDS } from './cities';

  type Action = { wait: number; run: (box: Search) => void };

  let showRequests = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let arrivalBox: Search | undefined = $state();
  let latestBox: Search | undefined = $state();
  let runStatus = $state('');

  let timer = 0;
  let running = false;
  let nextWord = 0;

  function both(run: (box: Search) => void) {
    if (arrivalBox) run(arrivalBox);
    if (latestBox) run(latestBox);
  }

  function actionsOf(chunks: string[]): Action[] {
    const actions: Action[] = [];
    chunks.forEach((chunk, c) => {
      [...chunk].forEach((char, i) => {
        const fresh = c === 0 && i === 0;
        actions.push({
          wait: fresh ? PACE.start : i === 0 ? PACE.pause : PACE.key,
          run: (box) => box.typeChar(char, fresh),
        });
      });
    });
    return actions;
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((box) => box.release());
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function play() {
    halt();
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && pairEl?.contains(active)) active.blur();
    bringPairIntoView();

    const chunks = WORDS[nextWord];
    const word = chunks.join('');
    nextWord = (nextWord + 1) % WORDS.length;
    const actions = actionsOf(chunks);
    let index = 0;
    running = true;
    runStatus = `Typing “${word}” into both boxes.`;

    const next = () => {
      const action = actions[index++];
      if (!action) {
        running = false;
        both((box) => box.release());
        return;
      }
      timer = window.setTimeout(() => {
        both(action.run);
        next();
      }, action.wait);
    };
    next();
  }

  function clearBoth() {
    halt();
    both((box) => box.clear());
    runStatus = 'Both boxes cleared.';
  }

  onDestroy(() => clearTimeout(timer));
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
        <Search mode="arrival" ontakeover={handOver} bind:this={arrivalBox} />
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
          <input type="checkbox" role="switch" bind:checked={showRequests} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show requests
        </label>
      </figcaption>
      <div class="pm-window">
        <Search mode="latest" showState={showRequests} ontakeover={handOver} bind:this={latestBox} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both boxes">
    <button type="button" class="pm-chip" onclick={play}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <rect x="1.75" y="4" width="12.5" height="8.5" rx="1.75" />
        <path d="M4.5 6.75h.01M7 6.75h.01M9.5 6.75h.01M12 6.75h.01M5.5 9.75h5" />
      </svg>
      Type it for me
    </button>
    <button type="button" class="pm-chip" onclick={clearBoth}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Clear both
    </button>
    <p class="vh" role="status">{runStatus}</p>
  </div>
</div>

<style>
  .pm-pair {
    scroll-margin-top: var(--s-3);
  }
</style>
