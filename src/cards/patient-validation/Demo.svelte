<script lang="ts">
  import { onDestroy } from 'svelte';
  import EmailField from './EmailField.svelte';
  import { PACE, RUNS, SAMPLE, type RunId } from './email';

  type Action = { wait: number; run: (field: EmailField) => void };

  let showTiming = $state(true);
  let pairEl: HTMLDivElement | undefined = $state();
  let eagerField: EmailField | undefined = $state();
  let patientField: EmailField | undefined = $state();
  let runStatus = $state('');

  let timer = 0;
  let running = false;

  function both(run: (field: EmailField) => void) {
    if (eagerField) run(eagerField);
    if (patientField) run(patientField);
  }

  function actionsOf(id: RunId): Action[] {
    const actions: Action[] = [];
    for (const step of RUNS[id]) {
      if (step.act === 'type') {
        for (const char of step.text) actions.push({ wait: PACE.key, run: (f) => f.typeChar(char) });
      } else if (step.act === 'leave') {
        actions.push({ wait: PACE.leave, run: (f) => f.leave() });
      } else {
        actions.push({ wait: PACE.return, run: (f) => f.arrive() });
      }
    }
    actions[0].wait = PACE.start;
    return actions;
  }

  function halt() {
    clearTimeout(timer);
    running = false;
  }

  function handOver() {
    if (!running) return;
    halt();
    both((f) => f.release());
  }

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function play(id: RunId) {
    halt();
    both((f) => f.clear());
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && active.type === 'email' && pairEl?.contains(active)) active.blur();
    bringPairIntoView();

    const actions = actionsOf(id);
    let index = 0;
    running = true;
    runStatus = `Typing ${SAMPLE} into both fields.`;

    const next = () => {
      const action = actions[index++];
      if (!action) {
        running = false;
        runStatus = 'Typed into both fields, and both were left.';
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
    both((f) => f.clear());
    runStatus = 'Both fields cleared.';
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
        <EmailField mode="eager" ontakeover={handOver} bind:this={eagerField} />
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
          <input type="checkbox" role="switch" bind:checked={showTiming} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show timing
        </label>
      </figcaption>
      <div class="pm-window">
        <EmailField mode="patient" showState={showTiming} ontakeover={handOver} bind:this={patientField} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel">
    <p class="pm-tray-label" id="pv-runs-label">Type it for me</p>
    <ul class="pm-tray-list" aria-labelledby="pv-runs-label">
      <li>
        <button type="button" class="pm-chip" aria-label="Type it for me in one go" onclick={() => play('once')}>
          In one go
        </button>
      </li>
      <li>
        <button type="button" class="pm-chip" aria-label="Type it for me in two goes" onclick={() => play('twice')}>
          In two goes
        </button>
      </li>
    </ul>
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
