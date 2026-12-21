<script lang="ts">
  import { onMount, tick } from 'svelte';
  import ExpenseForm from './ExpenseForm.svelte';
  import { DRAFT, DRAWN, carriesFiles, fieldsWord, filledFields, type Outcome } from './report';

  let showCatch = $state(true);
  let run = $state(0);
  let busy = $state(false);
  let pairEl: HTMLDivElement | undefined = $state();
  let openForm: ExpenseForm | undefined = $state();
  let catchForm: ExpenseForm | undefined = $state();
  let trayNote = $state('');

  function bringPairIntoView() {
    if (!pairEl) return;
    const box = pairEl.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= window.innerHeight) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pairEl.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }

  function said(o: Outcome | null | undefined): string {
    if (!o) return '';
    if (o.kind === 'opened') return `Without opened ${o.name} in place of the form, and its ${fieldsWord(filledFields(DRAFT))} were lost.`;
    if (o.kind === 'caught') return `With caught it and attached ${o.name}, with the fields as they were.`;
    return '';
  }

  async function dropForMe() {
    if (busy) return;
    busy = true;
    trayNote = '';
    const started = run;
    bringPairIntoView();
    const [without, withCatch] = await Promise.all([openForm?.dropDrawn(), catchForm?.dropDrawn()]);
    if (run !== started) return;
    busy = false;
    await tick();
    trayNote = `Dropped ${DRAWN.name} just below each drop zone. ${said(without)} ${said(withCatch)}`.trim();
  }

  async function reset() {
    run += 1;
    busy = false;
    trayNote = '';
    await tick();
    trayNote = 'Both forms reset.';
  }

  /**
   * The rest of this page applies the same fix: a file let go on the mat, between or around the
   * cards, is ignored instead of opening in place of the page.
   */
  onMount(() => {
    const guard = (e: DragEvent) => {
      if (!carriesFiles(e) || e.defaultPrevented) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'none';
    };
    window.addEventListener('dragover', guard);
    window.addEventListener('drop', guard);
    return () => {
      window.removeEventListener('dragover', guard);
      window.removeEventListener('drop', guard);
    };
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
        {#key run}
          <ExpenseForm mode="open" bind:this={openForm} />
        {/key}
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
          <input type="checkbox" role="switch" bind:checked={showCatch} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show the catch
        </label>
      </figcaption>
      <div class="pm-window">
        {#key run}
          <ExpenseForm mode="catch" showState={showCatch} bind:this={catchForm} />
        {/key}
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both forms">
    <button type="button" class="pm-chip sfd-drop" aria-disabled={busy ? 'true' : undefined} onclick={dropForMe}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4 1.75h5.5L12.5 4.75v9.5H4ZM9.5 1.75v3h3M8 7v4.5M6 9.5l2 2 2-2" />
      </svg>
      Drop a file just outside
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
  .sfd-drop[aria-disabled='true'] {
    cursor: progress;
  }

  .sfd-drop[aria-disabled='true']:active {
    transform: none;
  }
</style>
