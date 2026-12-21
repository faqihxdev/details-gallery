<script lang="ts">
  import { onDestroy } from 'svelte';
  import Chat from './Chat.svelte';
  import { PACE, SAMPLES } from './thread';

  let showState = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let plain: Chat | undefined = $state();
  let auto: Chat | undefined = $state();
  let trayNote = $state('');
  let sample = 0;
  /** Bumped by every tray action, so a finished run that is no longer the latest stays quiet. */
  let runId = 0;

  let timer = 0;
  let noteTimer = 0;
  let running = false;

  function both(act: (chat: Chat) => void) {
    if (plain) act(plain);
    if (auto) act(auto);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    runId += 1;
    halt();
    both((chat) => chat.release());
    trayNote = '';
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  /** Types the next sample reply into both reply boxes, then sends it. */
  function sendSample() {
    halt();
    clearTimeout(noteTimer);
    const { text, lang } = SAMPLES[sample % SAMPLES.length];
    sample += 1;
    both((chat) => chat.start());
    bringPairIntoView();
    trayNote = `Typing ${text} into both reply boxes.`;
    const id = ++runId;
    const chars = [...text];
    let index = 0;
    running = true;
    const next = (wait: number) => {
      timer = window.setTimeout(async () => {
        if (index < chars.length) {
          const char = chars[index];
          both((chat) => chat.press(char));
          index += 1;
          next(index < chars.length ? PACE.key : PACE.send);
          return;
        }
        halt();
        await Promise.all([plain?.send(lang), auto?.send(lang)]);
        if (id !== runId) return;
        const said = [plain?.report(), auto?.report()].filter(Boolean).join(' ');
        both((chat) => chat.release());
        trayNote = `Sent ${text} from both. ${said}`;
      }, wait);
    };
    next(PACE.start);
  }

  function reset() {
    runId += 1;
    halt();
    both((chat) => chat.clear());
    sample = 0;
    trayNote = 'Both cards reset.';
    // Cleared again, so a second Reset both is read out too.
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => (trayNote = ''), 2000);
  }

  onDestroy(() => {
    clearTimeout(timer);
    clearTimeout(noteTimer);
  });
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
        <Chat mode="page" ontakeover={handOver} bind:this={plain} />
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
          <input type="checkbox" role="switch" bind:checked={showState} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show marks
        </label>
      </figcaption>
      <div class="pm-window">
        <Chat mode="own" {showState} ontakeover={handOver} bind:this={auto} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={sendSample}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 8.2 13.5 3l-3.6 10.4-2.4-4.3Z M7.5 9.1l6-6.1" />
      </svg>
      Send a sample reply
    </button>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  .pm-pair {
    scroll-margin-top: var(--s-3);
  }
</style>
