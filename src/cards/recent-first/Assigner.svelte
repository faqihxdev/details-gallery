<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { KEPT, PEOPLE, TASKS, initials, type Person } from './people';

  interface Props {
    mode: 'plain' | 'recent';
    idPrefix: string;
  }

  /** A row of the open list: who, which group it is in, and how many rows stand above it. */
  interface Row {
    person: Person;
    from: 'recent' | 'all';
    at: number;
  }

  interface Result {
    kind: 'hit' | 'miss' | 'plain' | 'same';
    person: Person;
    where: string;
  }

  let { mode, idPrefix }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let listEl: HTMLDivElement | undefined = $state();

  let assigned = $state<(Person | null)[]>(TASKS.map(() => null));
  /** The people chosen last, newest first. Both cards keep it; only one shows it. */
  let recent = $state<Person[]>([]);
  /** The recent people as they stood when the list opened, so it holds still while it is open. */
  let shown = $state<Person[]>([]);
  let openTask = $state<number | null>(null);
  let startAt = $state(0);
  let tabStop = $state(0);
  let picks = $state(0);
  let passed = $state(0);
  let hits = $state(0);
  let misses = $state(0);
  let result = $state<Result | null>(null);
  let statusText = $state('');
  let hasMoved = $state(false);

  const remembers = $derived(mode === 'recent');
  const rows = $derived<Row[]>([
    ...shown.map((person, at): Row => ({ person, from: 'recent', at })),
    ...PEOPLE.map((person, at): Row => ({ person, from: 'all', at: shown.length + at })),
  ]);
  const current = $derived(openTask === null ? null : assigned[openTask]);
  /** A listbox that takes one choice has one selected option, so someone in both groups is selected in the first. */
  const selected = $derived(rows.findIndex((row) => row.person === current));
  const left = $derived(assigned.filter((person) => !person).length);

  const optionEl = (index: number) => listEl?.querySelectorAll<HTMLElement>('.rf-option')[index];
  const assignEl = (task: number) => stageEl?.querySelectorAll<HTMLElement>('.rf-assign')[task];
  const count = (n: number) => (n === 1 ? '1 row' : `${n} rows`);

  async function open(task: number) {
    if (openTask !== null) return;
    shown = remembers ? [...recent] : [];
    openTask = task;
    hasMoved = true;
    const has = assigned[task];
    const theirs = has ? Math.max(0, rows.findIndex((row) => row.person === has)) : 0;
    // A task that has someone opens at them, as a native select does. With recent people on top
    // it opens there instead, since they are who the task is most likely to go to next.
    startAt = remembers && theirs >= shown.length ? 0 : theirs;
    tabStop = startAt;

    await tick();
    const el = optionEl(startAt);
    if (el && listEl) listEl.scrollTop = el.offsetTop - (listEl.clientHeight - el.offsetHeight) / 2;
    el?.focus({ preventScroll: true });
    if (stageEl) playTactile(stageEl, 'panel-open', 0.45);
  }

  async function close(task: number) {
    openTask = null;
    await tick();
    assignEl(task)?.focus({ preventScroll: true });
  }

  function cancel() {
    if (openTask !== null) void close(openTask);
  }

  function pick({ person, from, at }: Row) {
    if (openTask === null) return;
    const task = openTask;
    if (person === assigned[task]) {
      result = { kind: 'same', person, where: '' };
      statusText = `“${TASKS[task]}” stayed with ${person}.`;
      void close(task);
      return;
    }
    const away = Math.abs(at - startAt);
    const stood = recent.indexOf(person);
    const where =
      away > 0 ? `${count(away)} ${at > startAt ? 'down' : 'up'}` : startAt === 0 ? 'at the top' : 'where the list opened';

    let kind: Result['kind'] = 'plain';
    if (from === 'recent') kind = 'hit';
    else if (!remembers && stood >= 0 && away > stood) kind = 'miss';

    assigned[task] = person;
    recent = [person, ...recent.filter((one) => one !== person)].slice(0, KEPT);
    picks += 1;
    passed += away;
    if (kind === 'hit') hits += 1;
    if (kind === 'miss') misses += 1;
    result = { kind, person, where };
    const how = kind === 'hit' ? 'from Recent, ' : kind === 'miss' ? 'found again ' : '';
    statusText = `Assigned “${TASKS[task]}” to ${person}, ${how}${where}.`;

    void close(task);
    if (stageEl) playTactile(stageEl, kind === 'miss' ? 'miss' : 'select', kind === 'miss' ? 0.9 : 1);
  }

  function onOptionKeydown(e: KeyboardEvent, row: Row, index: number) {
    const last = rows.length - 1;
    let next: number;
    if (e.key === 'ArrowDown') next = Math.min(last, index + 1);
    else if (e.key === 'ArrowUp') next = Math.max(0, index - 1);
    else if (e.key === 'PageDown') next = Math.min(last, index + 5);
    else if (e.key === 'PageUp') next = Math.max(0, index - 5);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    else {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) pick(row);
      return;
    }
    e.preventDefault();
    optionEl(next)?.focus();
  }

  // Picking moves focus to the task's button and that button opens the list again, so a held
  // Enter would otherwise assign the task over and over for as long as it repeats.
  function blockHeldEnter(e: KeyboardEvent) {
    if (e.repeat && e.key === 'Enter') e.preventDefault();
  }

  function onPickerKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    e.preventDefault();
    cancel();
  }
</script>

{#snippet option(row: Row, index: number)}
  <div
    class="rf-option"
    class:is-current={row.person === current}
    role="option"
    aria-selected={index === selected}
    tabindex={tabStop === index ? 0 : -1}
    onfocus={() => (tabStop = index)}
    onclick={() => pick(row)}
    onkeydown={(e) => onOptionKeydown(e, row, index)}
  >
    <span class="rf-face" aria-hidden="true">{initials(row.person)}</span>
    <span class="rf-name">{row.person}</span>
    {#if row.person === current}
      <svg class="rf-tick" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.5 8.5 6.5 11.5 12.5 4.75" />
      </svg>
    {/if}
  </div>
{/snippet}

<div class="rf-stage ui-well" class:has-moved={hasMoved} bind:this={stageEl}>
  {#if openTask === null}
    <div class="rf-view">
      <div class="rf-bar">
        <span class="rf-bar-title">Tasks</span>
        <span class="rf-bar-note">{left === 0 ? 'All assigned' : `${left} to assign`}</span>
      </div>
      <ul class="rf-tasks" aria-label="Tasks">
        {#each TASKS as task, index (task)}
          {@const who = assigned[index]}
          <li class="rf-task">
            <span class="rf-face" class:is-empty={!who} aria-hidden="true">{who ? initials(who) : ''}</span>
            <span class="rf-task-text">
              <span class="rf-task-title">{task}</span>
              <span class="rf-task-who">{who ?? 'No one yet'}</span>
            </span>
            <button
              type="button"
              class="ui-btn ui-btn-sm rf-assign"
              aria-haspopup="listbox"
              aria-label={who ? `Change who has “${task}”, now ${who}` : `Assign “${task}”`}
              onkeydown={blockHeldEnter}
              onclick={() => open(index)}
            >
              {who ? 'Change' : 'Assign'}
            </button>
          </li>
        {/each}
      </ul>
    </div>
  {:else}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="rf-view rf-picker" onkeydown={onPickerKeydown}>
      <div class="rf-bar">
        <span class="rf-bar-text">
          <span class="rf-bar-title">Assign</span>
          <span class="rf-bar-note">{TASKS[openTask]}</span>
        </span>
        <button type="button" class="ui-btn ui-btn-sm" aria-keyshortcuts="Escape" onclick={cancel}>Cancel</button>
      </div>
      <div class="rf-list" role="listbox" aria-label={`Assign “${TASKS[openTask]}” to`} bind:this={listEl}>
        {#if shown.length}
          <div class="rf-group rf-recent" role="group" aria-labelledby={`${idPrefix}-recent`}>
            <p class="rf-heading" id={`${idPrefix}-recent`} role="presentation">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 4.75V8l2.25 1.5M2.75 8a5.25 5.25 0 1 0 1.6-3.75M2.5 2.5v2h2" />
              </svg>
              Recent
            </p>
            {#each shown as person, index (person)}
              {@render option(rows[index], index)}
            {/each}
          </div>
        {/if}
        <div class="rf-group" role="group" aria-labelledby={`${idPrefix}-all`}>
          <p class="rf-heading" id={`${idPrefix}-all`} role="presentation">
            All people
            <span class="rf-heading-note" aria-hidden="true">A to Z · {PEOPLE.length}</span>
          </p>
          {#each PEOPLE as person, index (person)}
            {@render option(rows[shown.length + index], shown.length + index)}
          {/each}
        </div>
      </div>
    </div>
  {/if}

  <p class="vh" role="status">{statusText}</p>
</div>

<p class="ui-stats">
  <span class="ui-stat">Picks <span class="ui-count">{picks}</span></span>
  <span class="ui-stat">
    Rows passed
    <span class="ui-count" class:is-ok={hits > 0} class:is-error={misses > 0}>{passed}</span>
  </span>
</p>

<p
  class="ui-hint"
  class:is-hit={openTask === null && result?.kind === 'hit'}
  class:is-miss={openTask === null && result?.kind === 'miss'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {#if openTask !== null}
    <span class="ui-hint-pointer">Pick a person. Escape or Cancel closes the list.</span>
    <span class="ui-hint-touch">Pick a person, or press Cancel.</span>
  {:else if result?.kind === 'hit'}
    Picked {result.person} from Recent, {result.where}.
  {:else if result?.kind === 'miss'}
    Found {result.person} again, {result.where}.
  {:else if result?.kind === 'same'}
    Kept {result.person} on the task.
  {:else if result}
    Picked {result.person}, {result.where}.
    {#if left > 0}Assign the next task to the same person.{/if}
  {:else}
    Assign a task, then give the next one to the same person.
  {/if}
</p>

<style>
  .rf-stage {
    position: relative;
    flex: 1 1 var(--rf-min);
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: var(--rf-min);
    padding: 1px;
    overflow: hidden;
    --rf-min: 328px;
  }

  /* On a framed mat the stage takes the height the card has left, so it can start lower. */
  @media (min-width: 720px) and (min-height: 600px) {
    .rf-stage {
      --rf-min: 236px;
    }
  }

  .rf-view {
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .has-moved .rf-view {
    animation: rf-enter var(--t-settle) var(--ease-settle) both;
  }

  .has-moved .rf-picker {
    --rf-from: 10px;
  }

  .rf-bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 48px;
    padding: 0 var(--s-1) 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .rf-bar-text {
    display: flex;
    align-items: baseline;
    gap: var(--s-2);
    min-width: 0;
  }

  .rf-bar-title {
    flex: none;
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .rf-bar-note {
    overflow: hidden;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .rf-bar > .rf-bar-note {
    flex: none;
    padding-right: 10px;
  }

  .rf-tasks {
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .rf-task {
    flex: 1 1 0;
    display: flex;
    align-items: center;
    gap: var(--s-3);
    min-height: 60px;
    padding: 0 var(--s-2) 0 14px;
  }

  .rf-task + .rf-task {
    border-top: 1px solid var(--ui-line);
  }

  .rf-task-text {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 0;
  }

  .rf-task-title,
  .rf-task-who,
  .rf-name {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .rf-task-title {
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .rf-task-who {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    line-height: 1.2;
  }

  .rf-assign {
    flex: none;
    min-width: 80px;
  }

  .rf-face {
    flex: none;
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-weight: 600;
  }

  .rf-task .rf-face:not(.is-empty),
  .rf-recent .rf-face {
    background: var(--ui-accent-soft);
    box-shadow: none;
    color: var(--ui-accent-ink);
  }

  .rf-face.is-empty {
    background: transparent;
  }

  .rf-list {
    --rf-thumb: color-mix(in srgb, var(--ui-ink) 28%, transparent);
    position: relative;
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  @supports not selector(::-webkit-scrollbar) {
    .rf-list {
      scrollbar-width: thin;
      scrollbar-color: var(--rf-thumb) transparent;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .rf-list::-webkit-scrollbar {
      width: 10px;
    }

    .rf-list::-webkit-scrollbar-thumb {
      border: 3px solid transparent;
      border-radius: var(--r-pill);
      background: var(--rf-thumb) padding-box;
    }

    .rf-list::-webkit-scrollbar-thumb:hover {
      background: color-mix(in srgb, var(--ui-ink) 46%, transparent) padding-box;
    }
  }

  .rf-recent {
    border-bottom: 1px solid var(--ui-line);
    background: var(--ui-surface);
  }

  .rf-heading {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 4px 14px 0;
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    font-weight: 500;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  .rf-recent .rf-heading {
    color: var(--ui-accent);
  }

  .rf-heading svg {
    flex: none;
    width: 14px;
    height: 14px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .rf-heading-note {
    margin-left: auto;
  }

  .rf-option {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    height: 44px;
    padding: 0 14px;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color var(--t-quick) ease;
  }

  .rf-option:focus-visible {
    outline-offset: -2px;
    border-radius: var(--r-chip);
  }

  @media (hover: hover) and (pointer: fine) {
    .rf-option:hover {
      background: var(--ui-accent-soft);
    }
  }

  .rf-option:active {
    background: var(--ui-accent-strong);
    transition-duration: var(--t-press);
  }

  /* The browser brings a focused row into view, and its group's heading with it. */
  .rf-heading + .rf-option {
    scroll-margin-top: 32px;
  }

  .rf-option.is-current {
    background: var(--ui-accent-soft);
    color: var(--ui-accent-ink);
  }

  .rf-name {
    flex: 1;
    min-width: 0;
    font-weight: 500;
    letter-spacing: -0.01em;
  }

  .rf-tick {
    flex: none;
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @keyframes rf-enter {
    from {
      opacity: 0;
      transform: translateY(var(--rf-from, 0));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .has-moved .rf-view {
      animation: none;
    }

    .rf-option {
      transition: none;
    }
  }
</style>
