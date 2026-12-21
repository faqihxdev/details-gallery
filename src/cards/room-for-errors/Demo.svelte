<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import PasswordForm from './PasswordForm.svelte';
  import { PACE, SAMPLE } from './password';

  let showRoom = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let pushForm: PasswordForm | undefined = $state();
  let keepForm: PasswordForm | undefined = $state();
  let runStatus = $state('');

  let timer = 0;
  let running = false;

  function both(run: (form: PasswordForm) => void) {
    if (pushForm) run(pushForm);
    if (keepForm) run(keepForm);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((f) => f.letGo());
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
    both((f) => f.clear());
    const active = document.activeElement;
    if (active instanceof HTMLElement && pairEl?.contains(active)) active.blur();
    bringPairIntoView();

    const steps: { wait: number; run: (form: PasswordForm) => void }[] = [];
    for (const char of SAMPLE) steps.push({ wait: PACE.key, run: (f) => f.typeChar(char) });
    steps[0].wait = PACE.start;
    steps.push({ wait: PACE.aim, run: (f) => f.pressSave() });
    steps.push({ wait: PACE.hold, run: (f) => f.releaseSave() });

    let index = 0;
    running = true;
    runStatus = '';
    void tick().then(() => (runStatus = `Typing ${SAMPLE} into both forms, then clicking Save.`));

    const next = () => {
      const step = steps[index++];
      if (!step) {
        running = false;
        return;
      }
      timer = window.setTimeout(() => {
        both(step.run);
        next();
      }, step.wait);
    };
    next();
  }

  function clearBoth() {
    halt();
    both((f) => f.clear());
    runStatus = '';
    void tick().then(() => (runStatus = 'Both forms cleared.'));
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
        <PasswordForm mode="push" ontakeover={handOver} bind:this={pushForm} />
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
          <input type="checkbox" role="switch" bind:checked={showRoom} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show the room
        </label>
      </figcaption>
      <div class="pm-window">
        <PasswordForm mode="reserve" showState={showRoom} ontakeover={handOver} bind:this={keepForm} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both forms">
    <button type="button" class="pm-chip" onclick={play}>Type and click Save</button>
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
