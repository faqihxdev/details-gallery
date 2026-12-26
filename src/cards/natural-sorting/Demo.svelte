<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import PairCard from '../../components/PairCard.svelte';
  import Tray from '../../components/Tray.svelte';
  import { play } from './demo';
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
      playTactile(button, 'dud');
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
    playTactile(button, 'tuck');
    tell(`Without: ${without} With: ${withText}`);
  }

  function clear() {
    names = [...UPLOADED];
    fresh = '';
    refusal = '';
    offered = 0;
    draft = SUGGESTIONS[0];
  }

  function reset() {
    clear();
    plainList?.reset();
    naturalList?.reset();
    tell('Both lists reset to the order the lessons were added.');
  }

  onMount(() => () => clearTimeout(noteTimer));
</script>

<div class="pm-set">
  <Tray {play} before={clear} label="Both lists">
    <form class="ns-add" onsubmit={add}>
      <label class="pm-tray-label" for="ns-new">Add to both</label>
      <input
        class="ns-field"
        id="ns-new"
        type="text"
        autocomplete="off"
        spellcheck="false"
        enterkeyhint="done"
        placeholder="Add item"
        maxlength="40"
        bind:value={draft}
      />
      <button type="submit" class="pm-chip ns-go" title="Add">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 3v10M3 8h10" />
        </svg>
        Add
      </button>
    </form>
    <button type="button" class="pm-chip" title="Reset both" onclick={reset}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8" />
      </svg>
      Reset both
    </button>
    {#if refusal}
      <p class="ns-refusal" aria-hidden="true">{refusal}</p>
    {/if}
    <p class="vh" role="status">{trayNote}</p>
  </Tray>

  <div class="pm-pair">
    <PairCard side="without">
      <LessonList mode="plain" {names} {fresh} bind:this={plainList} />
    </PairCard>
    <PairCard side="with" toggle="Show the numbers" bind:on={showNumbers}>
      <LessonList mode="natural" {names} {fresh} {showNumbers} bind:this={naturalList} />
    </PairCard>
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

  /* It looks 36 px tall like the buttons beside it. The clear border makes its press area 44 px. */
  .ns-field {
    width: 13.5em;
    max-width: 100%;
    height: 44px;
    margin-block: -4px;
    padding: 0 var(--s-3);
    border: solid transparent;
    border-width: 4px 0;
    border-radius: var(--r-control) / calc(var(--r-control) + 4px);
    background: var(--mat-well) padding-box;
    box-shadow: inset 0 0 0 1px var(--mat-glass-line);
    color: var(--mat-ink);
    font-family: var(--font-sans);
    /* 16 px, so a phone does not zoom in when the field takes focus. */
    font-size: 1rem;
    font-weight: 500;
  }

  /* The label says it, except in a phone's one row. */
  .ns-field::placeholder {
    color: transparent;
  }

  @media (max-width: 619px) {
    .ns-add {
      flex: 1 1 0;
      flex-wrap: nowrap;
    }

    .ns-add label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    .ns-field {
      flex: 1 1 0;
      width: 0;
    }

    .ns-field::placeholder {
      color: var(--mat-ink-3);
      opacity: 1;
    }

    .ns-go {
      width: 36px;
      height: 36px;
      padding: 0;
      gap: 0;
      justify-content: center;
      font-size: 0;
    }
  }

  @media (hover: hover) {
    .ns-field:hover {
      box-shadow:
        inset 0 0 0 1px var(--mat-panel-line),
        inset 0 0 0 100px rgba(255, 255, 255, 0.03);
    }
  }

  .ns-refusal {
    flex-basis: 100%;
    color: var(--mat-ink-2);
    font-weight: 500;
    text-align: center;
  }

  /* Over the row, whose mask would cut it off, so the row does without one. */
  @media (max-width: 619px) {
    :global(.pm-tray):has(.ns-refusal) {
      -webkit-mask-image: none;
      mask-image: none;
    }

    .ns-refusal {
      position: fixed;
      left: var(--gutter);
      right: var(--gutter);
      bottom: calc(var(--gutter) + 44px);
      padding: 8px 12px;
      border-radius: var(--r-control);
      background: var(--mat-cloth-2);
      box-shadow: inset 0 0 0 1px var(--mat-panel-line);
    }
  }

  .ns-field:focus-visible {
    box-shadow: inset 0 0 0 2px var(--mat-focus);
    outline: 2px solid transparent;
  }

  @media (forced-colors: active) {
    .ns-field {
      height: 36px;
      margin-block: 0;
      border: 1.5px solid FieldText;
      background: Field;
      color: FieldText;
      box-shadow: none;
    }
  }
</style>
