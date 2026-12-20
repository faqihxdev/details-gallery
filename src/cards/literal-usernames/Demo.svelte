<script lang="ts">
  import { onDestroy } from 'svelte';
  import SignIn from './SignIn.svelte';
  import { ACCOUNT, PACE } from './keyboard';

  let showState = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let defaultsForm: SignIn | undefined = $state();
  let literalForm: SignIn | undefined = $state();
  let trayNote = $state('');

  let timer = 0;
  let running = false;

  function both(run: (form: SignIn) => void) {
    if (defaultsForm) run(defaultsForm);
    if (literalForm) run(literalForm);
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((form) => form.release());
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function typeForMe() {
    halt();
    both((form) => form.clear());
    bringPairIntoView();
    trayNote = `Typing ${ACCOUNT} into both, then pressing Go.`;

    const run = [...ACCOUNT, 'go'];
    let index = 0;
    running = true;
    const next = (wait: number) => {
      timer = window.setTimeout(() => {
        both((form) => form.press(run[index]));
        index += 1;
        if (index >= run.length) {
          halt();
          both((form) => form.release());
          trayNote = `Typed ${ACCOUNT} into both. Without sent Joe and was refused. With signed in as ${ACCOUNT}.`;
          return;
        }
        next(run[index] === 'go' ? PACE.go : PACE.key);
      }, wait);
    };
    next(PACE.start);
  }

  function reset() {
    halt();
    both((form) => form.clear());
    trayNote = 'Both cards reset.';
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
        <SignIn mode="defaults" ontakeover={handOver} bind:this={defaultsForm} />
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
          Show settings
        </label>
      </figcaption>
      <div class="pm-window">
        <SignIn mode="literal" {showState} ontakeover={handOver} bind:this={literalForm} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both cards">
    <button type="button" class="pm-chip" onclick={typeForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2.5 5h11M2.5 8h11M2.5 11h6" />
      </svg>
      Type {ACCOUNT} for me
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
