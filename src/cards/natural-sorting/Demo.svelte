<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import LessonList from './LessonList.svelte';
  import { MOST, SUGGESTIONS, UPLOADED } from './lessons';

  let showNumbers = $state(true);
  let names = $state<string[]>([...UPLOADED]);
  let fresh = $state('');
  let draft = $state(SUGGESTIONS[0]);
  let offered = 0;
  let plainList: LessonList | undefined = $state();
  let naturalList: LessonList | undefined = $state();
  let trayNote = $state('');
  /** Why the last Add did nothing, shown in the tray as well as read out. */
  let refusal = $state('');
  let noteTimer = 0;

  /** Empties the live region first, so the same words said twice are read out twice. */
  function tell(text: string) {
    clearTimeout(noteTimer);
    trayNote = '';
    noteTimer = window.setTimeout(() => (trayNote = text), 60);
  }

  function nextSuggestion(): string {
    for (let i = 0; i < SUGGESTIONS.length; i += 1) {
      const next = SUGGESTIONS[(offered + i) % SUGGESTIONS.length];
      if (!names.includes(next)) {
        offered = (offered + i + 1) % SUGGESTIONS.length;
        return next;
      }
    }
    return '';
  }

  async function add(e: SubmitEvent) {
    e.preventDefault();
    const button = e.submitter ?? (e.currentTarget as HTMLFormElement);
    const name = draft.replace(/\s+/g, ' ').trim();
    const refuse = (why: string) => {
      playTactile(button, 'miss');
      refusal = why;
      tell(why);
    };
    if (names.length >= MOST) return refuse(`Both lists hold ${MOST} lessons at most. Reset both to start again.`);
    if (!name) return refuse('Type a lesson name to add.');
    if (names.includes(name)) return refuse(`${name} is already in both lists.`);
    refusal = '';
    names = [...names, name];
    fresh = name;
    draft = nextSuggestion();
    await tick();
    plainList?.added(name);
    naturalList?.added(name);
    const without = plainList?.landed(name).text ?? '';
    const withText = naturalList?.landed(name).text ?? '';
    playTactile(button, 'drop');
    tell(`Without: ${without} With: ${withText}`);
  }

  function reset() {
    names = [...UPLOADED];
    fresh = '';
    refusal = '';
    offered = 0;
    draft = SUGGESTIONS[0];
    plainList?.reset();
    naturalList?.reset();
    tell('Both lists reset to the order the lessons were added.');
  }

  onMount(() => () => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <div class="pm-pair">
    <figure class="pm-pair-card pm-without">
      <i class="pm-card-grain" aria-hidden="true"></i>
      <figcaption class="pm-pair-name">
        <span class="pm-pip" aria-hidden="true"></span>
        Without
      </figcaption>
      <div class="pm-window">
        <LessonList mode="plain" {names} {fresh} bind:this={plainList} />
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
          <input type="checkbox" role="switch" bind:checked={showNumbers} />
          <span class="pm-switch-track" aria-hidden="true"></span>
          Show the numbers
        </label>
      </figcaption>
      <div class="pm-window">
        <LessonList mode="natural" {names} {fresh} {showNumbers} bind:this={naturalList} />
      </div>
    </figure>
  </div>

  <div class="pm-tray pm-panel" role="group" aria-label="Both lists">
    <form class="ns-add" onsubmit={add}>
      <label class="pm-tray-label" for="ns-new">Add to both</label>
      <input
        class="ns-field"
        id="ns-new"
        type="text"
        autocomplete="off"
        spellcheck="false"
        enterkeyhint="done"
        maxlength="40"
        bind:value={draft}
      />
      <button type="submit" class="pm-chip">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 3v10M3 8h10" />
        </svg>
        Add
      </button>
    </form>
    <button type="button" class="pm-chip" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    {#if refusal}
      <p class="ns-refusal" aria-hidden="true">{refusal}</p>
    {/if}
    <p class="vh" role="status">{trayNote}</p>
  </div>
</div>

<style>
  .ns-add {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--s-2) var(--s-3);
    min-width: 0;
  }

  .ns-field {
    width: 13.5em;
    max-width: 100%;
    height: 44px;
    padding: 0 var(--s-3);
    border: 0;
    border-radius: var(--r-control);
    background: var(--mat-well);
    box-shadow: inset 0 0 0 1px var(--mat-glass-line);
    color: var(--mat-ink);
    font-family: var(--font-sans);
    /* 16 px, so a phone does not zoom in when the field takes focus. */
    font-size: 1rem;
    font-weight: 500;
  }

  .ns-field:hover {
    box-shadow:
      inset 0 0 0 1px var(--mat-panel-line),
      inset 0 0 0 100px rgba(255, 255, 255, 0.03);
  }

  .ns-refusal {
    flex-basis: 100%;
    color: var(--mat-ink-2);
    font-weight: 500;
    text-align: center;
  }

  .ns-field:focus-visible {
    outline: 2px solid var(--mat-focus);
    outline-offset: 2px;
  }
</style>
