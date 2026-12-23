<script lang="ts">
  import { tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import RouteMap from './RouteMap.svelte';
  import { HOST, START, VISITOR, WALKS, presses as countOf, type Mode } from './walks';

  type Page = 'home' | 'walk' | 'sign-in';

  type Outcome =
    | { kind: 'returned' }
    | { kind: 'home' }
    | { kind: 'saved'; index: number }
    | { kind: 'removed'; index: number };

  interface Props {
    mode: Mode;
    showWaiting?: boolean;
  }

  let { mode, showWaiting = false }: Props = $props();

  // A card keeps its mode for its whole life; Reset both mounts a new one.
  // svelte-ignore state_referenced_locally
  const returns = mode === 'return';
  const uid = `sir-${returns ? 'with' : 'without'}`;

  let stageEl: HTMLDivElement | undefined = $state();
  let headingEl: HTMLHeadingElement | undefined = $state();
  let listEl: HTMLUListElement | undefined = $state();
  let walkEl: HTMLDivElement | undefined = $state();
  let saveEl: HTMLButtonElement | undefined = $state();

  let page = $state<Page>('walk');
  let index = $state(START);
  let signedIn = $state(false);
  let saved = $state<number[]>([]);
  let pageKey = $state(0);
  let travel = $state<'forward' | 'back' | null>(null);

  /** The walk whose Save asked for the sign-in, and how far down its page it was pressed. */
  let asked = $state<number | null>(null);
  let place = 0;
  /** Presses from that Save until the walk is saved. */
  let presses = $state(0);
  let outcome = $state<Outcome | null>(null);
  let statusText = $state('');

  const walk = $derived(WALKS[index]);
  const isSaved = $derived(saved.includes(index));
  const owed = $derived(asked !== null && !saved.includes(asked) ? WALKS[asked] : null);
  /** With keeps the press through the sign-in. Without keeps nothing. */
  const waiting = $derived(returns && page === 'sign-in' && asked !== null ? `Save ${WALKS[asked].name}` : null);
  const path = $derived(page === 'home' ? '/' : page === 'walk' ? `/${walk.slug}` : '/sign-in');

  const hint = $derived.by((): { text: string; tone?: 'hit' | 'miss' } => {
    if (page === 'sign-in') return { text: `Choose Sign in as ${VISITOR}, and see where it takes you.` };
    if (outcome?.kind === 'returned') return { text: `Signed in and came back to ${walk.name}, already saved.`, tone: 'hit' };
    if (outcome?.kind === 'home' && owed) {
      return { text: `Signed in, but landed on the home page. ${owed.name} is not saved. Find it in the list.`, tone: 'miss' };
    }
    if (outcome?.kind === 'removed') return { text: `Removed ${WALKS[outcome.index].name} from your saved walks.` };
    if (outcome?.kind === 'saved') {
      const { name } = WALKS[outcome.index];
      if (owed) return { text: `Saved ${name}. ${owed.name} is still not saved.` };
      if (outcome.index === asked) return { text: `Saved ${name} in ${countOf(presses)}, after finding it again.` };
      return { text: `Saved ${name}.` };
    }
    if (page === 'home') return { text: 'Open a walk, then choose Save.' };
    if (signedIn && owed) {
      return { text: asked === index ? `Found ${walk.name} again. Choose Save once more.` : `Opened ${walk.name}. ${owed.name} is still not saved.` };
    }
    if (isSaved) return { text: `Opened ${walk.name}, already saved.` };
    return { text: signedIn ? 'Choose Save.' : 'Choose Save. You are signed out, so it asks you to sign in.' };
  });

  function sound(voice: Parameters<typeof playTactile>[1], amount = 0.45) {
    if (stageEl) playTactile(stageEl, voice, amount);
  }

  /** Clears first, so the same result said twice is announced twice. */
  async function say(text: string) {
    statusText = '';
    await tick();
    statusText = text;
  }

  async function go(to: Page, way: 'forward' | 'back') {
    statusText = '';
    page = to;
    travel = way;
    pageKey += 1;
    await tick();
  }

  function count() {
    if (owed) presses += 1;
  }

  function centreRow() {
    const row = listEl?.children[index];
    if (!(row instanceof HTMLElement) || !listEl) return;
    listEl.scrollTop = row.offsetTop - (listEl.clientHeight - row.offsetHeight) / 2;
  }

  async function backToWalk() {
    await go('walk', 'back');
    if (walkEl) walkEl.scrollTop = place;
    saveEl?.focus({ preventScroll: true });
  }

  async function openWalk(next: number) {
    count();
    index = next;
    outcome = null;
    await go('walk', 'forward');
    headingEl?.focus({ preventScroll: true });
    sound('select', 0.4);
  }

  async function allWalks() {
    count();
    outcome = null;
    await go('home', 'back');
    centreRow();
    listEl?.querySelectorAll<HTMLButtonElement>('.sir-row')[index]?.focus({ preventScroll: true });
    sound('panel-close', 0.35);
  }

  async function save() {
    if (!signedIn) {
      asked = index;
      place = walkEl?.scrollTop ?? 0;
      presses = 1;
      outcome = null;
      await go('sign-in', 'forward');
      headingEl?.focus({ preventScroll: true });
      sound('panel-open');
      return;
    }
    count();
    if (isSaved) {
      saved = saved.filter((item) => item !== index);
      if (asked === index) asked = null;
      outcome = { kind: 'removed', index };
      sound('switch-off', 0.6);
    } else {
      saved = [...saved, index];
      outcome = { kind: 'saved', index };
      sound('select');
    }
    void say(hint.text);
  }

  async function signIn() {
    if (asked === null) return;
    count();
    signedIn = true;
    if (returns) {
      index = asked;
      saved = [...saved, asked];
      outcome = { kind: 'returned' };
      await backToWalk();
      sound('select');
    } else {
      outcome = { kind: 'home' };
      await go('home', 'forward');
      headingEl?.focus({ preventScroll: true });
      sound('miss', 0.6);
    }
    void say(hint.text);
  }

  async function notNow() {
    asked = null;
    presses = 0;
    await backToWalk();
    sound('panel-close', 0.35);
  }

  // Every press here moves focus to the next page, so a held Enter would run on through them.
  function blockHeldEnter(e: KeyboardEvent) {
    if (e.key === 'Enter' && e.repeat) e.preventDefault();
  }
</script>

{#snippet account()}
  <span class="sir-who">
    <span class="sir-who-dot" class:is-on={signedIn} aria-hidden="true"></span>
    {signedIn ? VISITOR : 'Signed out'}
  </span>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="sir-stage ui-well" bind:this={stageEl} onkeydown={blockHeldEnter}>
  <p class="sir-url">
    <span class="vh">Address:</span>
    <span class="sir-host">{HOST}</span><span class="sir-path"
      >{path}{#if waiting}<span class="sir-return">?return=/{walk.slug}</span>{/if}</span
    >
  </p>

  <div class="sir-view">
    {#key pageKey}
      <div class="sir-page" class:is-forward={travel === 'forward'} class:is-back={travel === 'back'}>
        {#if page === 'home'}
          <div class="sir-bar">
            <h2 class="sir-title sir-bar-title" id={`${uid}-title`} tabindex="-1" bind:this={headingEl}>Walks</h2>
            {@render account()}
          </div>
          <ul class="sir-list" aria-labelledby={`${uid}-title`} bind:this={listEl}>
            {#each WALKS as item, i (item.slug)}
              <li>
                <button type="button" class="sir-row" onclick={() => openWalk(i)}>
                  <span class="sir-row-text">
                    <span class="sir-row-name">{item.name}</span>
                    <span class="sir-row-size">{item.size}</span>
                  </span>
                  {#if saved.includes(i)}
                    <svg class="sir-mark" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.75h7v10.5L8 10.6l-3.5 2.65Z" /></svg>
                    <span class="vh">, saved</span>
                  {/if}
                </button>
              </li>
            {/each}
          </ul>
        {:else if page === 'walk'}
          <div class="sir-bar">
            <button type="button" class="sir-up" onclick={allWalks}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.75 3.5 5.25 8l4.5 4.5" /></svg>
              All walks
            </button>
            {@render account()}
          </div>
          <div class="sir-walk" bind:this={walkEl}>
            <div class="sir-picture"><RouteMap route={walk.route} from={walk.from} to={walk.to} /></div>
            <h2 class="sir-title" tabindex="-1" bind:this={headingEl}>{walk.name}</h2>
            <p class="sir-about">{walk.about}</p>
            <ol class="sir-way" aria-label="The way">
              {#each walk.way as step (step)}
                <li>{step}</li>
              {/each}
            </ol>
          </div>
          <div class="sir-foot">
            <span class="sir-size">{walk.size}</span>
            <button
              type="button"
              class={['ui-btn', 'sir-save', isSaved ? 'is-saved' : 'ui-btn-primary']}
              bind:this={saveEl}
              onclick={save}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.75h7v10.5L8 10.6l-3.5 2.65Z" /></svg>
              {isSaved ? 'Saved' : 'Save'}
            </button>
          </div>
        {:else}
          <div class="sir-bar">
            <h2 class="sir-title sir-bar-title" tabindex="-1" bind:this={headingEl}>Sign in</h2>
            {@render account()}
          </div>
          <div class="sir-sign">
            <span class="sir-face" aria-hidden="true">{VISITOR[0]}</span>
            <p class="sir-why">Saving a walk needs an account.</p>
            <button type="button" class="ui-btn ui-btn-primary" onclick={signIn}>Sign in as {VISITOR}</button>
            <button type="button" class="sir-later" onclick={notNow}>Not now</button>
          </div>
        {/if}
      </div>
    {/key}
  </div>
</div>

{#if returns}
  <div class="ui-meter" class:is-off={!showWaiting}>
    <span class="ui-meter-dot" class:is-lit={waiting !== null}></span>
    <span class="ui-meter-label">Waiting</span>
    <span class="sir-waiting" class:is-on={waiting !== null}>{waiting ?? 'Nothing'}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Presses <span class="ui-count" class:is-ok={returns && saved.length > 0}>{presses}</span></span>
  <span class="ui-stat">
    Walks saved
    <span class="ui-count" class:is-ok={saved.length > 0} class:is-error={signedIn && owed !== null && saved.length === 0}>
      {saved.length}
    </span>
  </span>
</p>

<p
  class="ui-hint"
  class:is-hit={hint.tone === 'hit'}
  class:is-miss={hint.tone === 'miss'}
  aria-hidden={statusText ? 'true' : undefined}
>
  {hint.text}
</p>

<p class="vh" role="status">{statusText}</p>

<style>
  .sir-stage {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 292px;
    padding: 1px;
    overflow: hidden;
  }

  .sir-url {
    flex: none;
    display: flex;
    margin: 7px 8px;
    padding: 4px 8px;
    border-radius: var(--r-pill);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    color: var(--ui-muted);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    letter-spacing: -0.03em;
    line-height: 1.4;
    white-space: nowrap;
  }

  .sir-host {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sir-path {
    flex: none;
    color: var(--ui-ink);
  }

  .sir-return {
    color: var(--ui-accent);
    font-weight: 600;
  }

  .sir-view {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
    border-top: 1px solid var(--ui-line);
    border-radius: 0 0 calc(var(--r-well) - 1px) calc(var(--r-well) - 1px);
    background: var(--ui-surface);
  }

  .sir-page {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
  }

  .sir-page.is-forward,
  .sir-page.is-back {
    animation: sir-in var(--t-settle) var(--ease-settle) both;
    --sir-from: 14px;
  }

  .sir-page.is-back {
    --sir-from: -14px;
  }

  .sir-bar {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    height: 44px;
    padding: 0 14px;
    border-bottom: 1px solid var(--ui-line);
  }

  .sir-title {
    margin: 0;
    font-size: var(--fs-body);
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.014em;
  }

  .sir-title:focus {
    outline: none;
  }

  .sir-who {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--ui-muted);
    font-size: var(--fs-label);
    white-space: nowrap;
  }

  .sir-who-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--ui-line);
  }

  .sir-who-dot.is-on {
    background: var(--ui-accent-vivid);
  }

  .sir-up {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 44px;
    margin-left: -14px;
    padding: 0 14px 0 10px;
    border: 0;
    background: transparent;
    color: var(--ui-ink);
    font-size: var(--fs-small);
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .sir-up svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.65;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .sir-list,
  .sir-walk {
    position: relative;
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-bottom: 16px;
    -webkit-mask-image: linear-gradient(#000 calc(100% - 18px), transparent);
    mask-image: linear-gradient(#000 calc(100% - 18px), transparent);
    scrollbar-width: thin;
    scrollbar-color: color-mix(in srgb, var(--ui-ink) 28%, transparent) transparent;
  }

  .sir-list {
    margin: 0;
    padding-inline: 0;
    padding-top: 0;
    list-style: none;
  }

  .sir-list li + li {
    border-top: 1px solid var(--ui-line);
  }

  .sir-row {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    width: 100%;
    height: 46px;
    padding: 0 14px;
    border: 0;
    background: transparent;
    color: var(--ui-ink);
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
    transition: background-color var(--t-quick) ease;
  }

  .sir-row:active {
    background: var(--ui-accent-strong);
    transition-duration: var(--t-press);
  }

  @media (hover: hover) and (pointer: fine) {
    .sir-row:hover:not(:active) {
      background: var(--ui-sunken);
    }

    .sir-up:hover,
    .sir-later:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }

  .sir-row:focus-visible,
  .sir-walk:focus-visible,
  .sir-up:focus-visible {
    outline-offset: -3px;
    border-radius: var(--r-control);
  }

  .sir-row-text {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 0;
  }

  .sir-row-name {
    font-weight: 500;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .sir-row-size,
  .sir-size {
    color: var(--ui-muted);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
  }

  .sir-mark {
    flex: none;
    width: 16px;
    height: 16px;
    fill: var(--ui-accent);
    stroke: var(--ui-accent);
    stroke-width: 1.65;
    stroke-linejoin: round;
  }

  .sir-walk {
    padding-inline: 14px;
    padding-top: 10px;
  }

  .sir-picture {
    height: 64px;
    margin-bottom: 10px;
    overflow: hidden;
    border-radius: var(--r-control);
  }

  .sir-about {
    margin-top: 2px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.4;
    text-wrap: pretty;
  }

  .sir-way {
    display: grid;
    gap: 4px;
    margin: 10px 0 0;
    padding: 0 0 0 1.4em;
    list-style: decimal;
    font-size: var(--fs-small);
    line-height: 1.4;
  }

  .sir-way li::marker {
    color: var(--ui-muted);
    font-variant-numeric: tabular-nums;
  }

  .sir-foot {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    padding: 7px 8px 7px 14px;
    border-top: 1px solid var(--ui-line);
  }

  .sir-save {
    min-width: 104px;
    touch-action: manipulation;
  }

  .sir-save.is-saved {
    background: var(--ui-accent-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-accent) 45%, transparent);
    color: var(--ui-accent-ink);
  }

  .sir-save.is-saved svg {
    fill: currentColor;
  }

  .sir-sign {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 8px 14px;
    text-align: center;
  }

  .sir-face {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--ui-accent-strong);
    color: var(--ui-accent-ink);
    font-weight: 600;
  }

  .sir-why {
    margin: 8px 0 12px;
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .sir-later {
    min-height: 44px;
    padding: 0 var(--s-4);
    border: 0;
    border-radius: var(--r-control);
    background: transparent;
    color: var(--ui-ink);
    font-size: var(--fs-small);
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .sir-waiting {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .sir-waiting.is-on {
    color: var(--ui-accent);
    font-weight: 600;
  }

  @keyframes sir-in {
    from {
      opacity: 0;
      transform: translateX(var(--sir-from));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .sir-page.is-forward,
    .sir-page.is-back {
      animation: none;
    }

    .sir-row {
      transition: none;
    }
  }
</style>
