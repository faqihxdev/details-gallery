<script lang="ts">
  import { onDestroy } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { GAP_PX, GRACE_MS, OPEN_MS, POST, PROFILE } from './profile';

  interface Props {
    mode: 'strict' | 'forgiving';
    showState?: boolean;
  }

  type Phase = 'closed' | 'opening' | 'open' | 'leaving' | 'dismissed';
  type Tone = 'hit' | 'miss' | null;

  const PHASE_LABEL: Record<Phase, string> = {
    closed: 'Closed',
    opening: 'Opening',
    open: 'Open',
    leaving: 'Leaving',
    dismissed: 'Dismissed',
  };

  /** How long after the Without card closes a pointer arriving where it was counts as lost on the way. */
  const LOST_MS = 900;

  let { mode, showState = false }: Props = $props();

  let headEl: HTMLDivElement | undefined = $state();
  let anchorEl: HTMLDivElement | undefined = $state();
  let nameEl: HTMLButtonElement | undefined = $state();
  let cardEl: HTMLDivElement | undefined = $state();

  let open = $state(false);
  let phase = $state<Phase>('closed');
  let following = $state(false);
  let opened = $state(0);
  let reached = $state(0);
  let lost = $state(0);
  let hint = $state('');
  let tone = $state<Tone>(null);
  let said = $state('');

  let openTimer = 0;
  let leaveTimer = 0;
  let hovering = false;
  let pinned = false;
  let reachedThisOpen = false;
  let escapedThisOpen = false;
  let lastPointer = 'mouse';
  let lostArea: { left: number; right: number; top: number; bottom: number } | null = null;
  let lostUntil = 0;

  const forgiving = $derived(mode === 'forgiving');
  const cardId = $derived(`hp-${mode}-card`);

  function report(text: string, next: Tone = null) {
    hint = text;
    tone = next;
  }

  function miss(text: string) {
    lost += 1;
    report(text, 'miss');
    if (nameEl) playTactile(nameEl, 'miss', 0.8);
  }

  function show() {
    clearTimeout(openTimer);
    clearTimeout(leaveTimer);
    phase = 'open';
    if (open) return;
    open = true;
    opened += 1;
    reachedThisOpen = false;
    escapedThisOpen = false;
    lostArea = null;
    if (nameEl) playTactile(nameEl, 'tip');
  }

  function hide(next: Phase = 'closed') {
    clearTimeout(openTimer);
    clearTimeout(leaveTimer);
    pinned = false;
    phase = next;
    open = false;
  }

  function wait() {
    if (open) {
      clearTimeout(leaveTimer);
      phase = 'open';
      return;
    }
    phase = 'opening';
    clearTimeout(openTimer);
    openTimer = window.setTimeout(show, OPEN_MS);
  }

  // Without: only the name itself counts, so the card closes the moment the pointer leaves it.
  function onNameEnter(e: PointerEvent) {
    if (forgiving || e.pointerType === 'touch') return;
    hovering = true;
    wait();
  }

  function onNameLeave(e: PointerEvent) {
    if (forgiving || e.pointerType === 'touch') return;
    hovering = false;
    if (!open) {
      hide();
      return;
    }
    const head = headEl?.getBoundingClientRect();
    const card = cardEl?.getBoundingClientRect();
    if (head && card) {
      lostArea = { left: card.left, right: card.right, top: head.bottom, bottom: card.bottom };
      lostUntil = performance.now() + LOST_MS;
    }
    hide();
    report('Closed as the pointer left the name.');
  }

  function onBedMove(e: PointerEvent) {
    if (!lostArea || e.pointerType === 'touch') return;
    if (performance.now() > lostUntil) {
      lostArea = null;
      return;
    }
    const { left, right, top, bottom } = lostArea;
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) return;
    lostArea = null;
    miss('Closed on the way, before you reached Follow.');
  }

  // With: the name, the gap and the card are one area, and leaving it starts a short grace.
  function onAnchorEnter(e: PointerEvent) {
    if (!forgiving || e.pointerType === 'touch') return;
    hovering = true;
    if (phase === 'dismissed') return;
    wait();
  }

  function onAnchorLeave(e: PointerEvent) {
    if (!forgiving || e.pointerType === 'touch') return;
    hovering = false;
    clearTimeout(openTimer);
    if (!open) {
      phase = 'closed';
      return;
    }
    if (pinned || anchorEl?.querySelector(':focus-visible')) return;
    phase = 'leaving';
    leaveTimer = window.setTimeout(() => {
      hide();
      if (!following) report(`Closed ${GRACE_MS}\u00a0ms after the pointer left the card.`);
    }, GRACE_MS);
  }

  // The strip over the gap belongs to the card, so only a pointer inside its box has reached it.
  function onCardMove(e: PointerEvent) {
    if (e.pointerType === 'touch' || !open || reachedThisOpen || !cardEl) return;
    if (e.clientY < cardEl.getBoundingClientRect().top) return;
    reachedThisOpen = true;
    reached += 1;
    if (forgiving) report('Crossed the gap, and the card stayed open.', 'hit');
  }

  function onCardFocusIn() {
    if (!forgiving || !open || reachedThisOpen) return;
    reachedThisOpen = true;
    reached += 1;
    report('Tabbed into the card, and it stayed open.', 'hit');
  }

  // Moving focus is deliberate, so a keyboard opens the card at once.
  function onNameFocus() {
    if (!nameEl?.matches(':focus-visible') || phase === 'dismissed') return;
    show();
  }

  function onNameBlur(e: FocusEvent) {
    if (forgiving || !open || hovering) return;
    const into = e.relatedTarget instanceof Node && (cardEl?.contains(e.relatedTarget) ?? false);
    hide();
    if (into) miss('The card closed as focus moved into it, and focus fell to the page.');
  }

  function onAnchorFocusOut(e: FocusEvent) {
    if (!forgiving || pinned) return;
    if (e.relatedTarget instanceof Node && anchorEl?.contains(e.relatedTarget)) return;
    if (phase === 'dismissed') {
      if (!hovering) phase = 'closed';
      return;
    }
    if (open && !hovering) hide();
  }

  function onNamePointerDown(e: PointerEvent) {
    lastPointer = e.pointerType;
  }

  function onNameClick(e: MouseEvent) {
    const toggles = e.detail === 0 || lastPointer === 'touch';
    lastPointer = 'mouse';
    if (toggles && open) hide();
    else show();
  }

  function onFollow(e: MouseEvent) {
    if (!open) return;
    pinned = true;
    following = !following;
    playTactile(e.currentTarget as Element, following ? 'check-on' : 'check-off');
    said = following ? `Following ${PROFILE.name}.` : `Stopped following ${PROFILE.name}.`;
    report(following ? `Followed ${PROFILE.first}.` : `Unfollowed ${PROFILE.first}.`, 'hit');
  }

  // A touch outside the name is the moment a hover-only card treats as the pointer leaving.
  function onWindowPointerDown(e: PointerEvent) {
    if (!open) return;
    const target = e.target instanceof Node ? e.target : null;
    if (forgiving) {
      if (!target || !anchorEl?.contains(target)) hide();
      return;
    }
    if (e.pointerType !== 'touch' || (target && nameEl?.contains(target))) return;
    const onCard = Boolean(target && cardEl?.contains(target));
    hide();
    if (onCard) miss('The card closed under your finger, before Follow took the tap.');
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || !open) return;
    if (!forgiving) {
      if (escapedThisOpen) return;
      escapedThisOpen = true;
      report('Escape did nothing. The card waits for the pointer or focus to leave.', 'miss');
      return;
    }
    const focusInCard = cardEl?.contains(document.activeElement) ?? false;
    const focusOnName = document.activeElement === nameEl;
    hide(hovering || focusInCard || focusOnName ? 'dismissed' : 'closed');
    if (focusInCard) nameEl?.focus();
    if (nameEl) playTactile(nameEl, 'panel-close', 0.45);
    said = `Closed ${PROFILE.name}’s card.`;
    report(
      focusInCard ? 'Closed with Escape, and focus went back to the name.' : 'Closed with Escape. Focus stayed where it was.',
      'hit',
    );
  }

  onDestroy(() => {
    clearTimeout(openTimer);
    clearTimeout(leaveTimer);
  });
</script>

<svelte:window onkeydown={onWindowKeydown} onpointerdowncapture={onWindowPointerDown} />

<div class="bed" role="presentation" onpointermove={onBedMove}>
  <article class="post" style:--gap={`${GAP_PX}px`}>
    <div class="post-head" bind:this={headEl}>
      <span class="avatar" aria-hidden="true">{PROFILE.initials}</span>
      <div
        class="anchor"
        class:is-forgiving={forgiving}
        class:show-area={forgiving && showState}
        role="presentation"
        bind:this={anchorEl}
        onpointerenter={onAnchorEnter}
        onpointerleave={onAnchorLeave}
        onfocusout={onAnchorFocusOut}
      >
        <button
          type="button"
          class="name"
          aria-expanded={open}
          aria-controls={open ? cardId : undefined}
          bind:this={nameEl}
          onpointerenter={onNameEnter}
          onpointerleave={onNameLeave}
          onpointerdown={onNamePointerDown}
          onfocus={onNameFocus}
          onblur={onNameBlur}
          onclick={onNameClick}
        >
          {PROFILE.name}
        </button>

        {#if open}
          <div
            class="card"
            id={cardId}
            role="group"
            aria-labelledby={`${cardId}-name`}
            bind:this={cardEl}
            onpointermove={onCardMove}
            onfocusin={onCardFocusIn}
          >
            <div class="card-top">
              <span class="avatar avatar-lg" aria-hidden="true">{PROFILE.initials}</span>
              <button
                type="button"
                class="ui-btn ui-btn-sm follow"
                class:ui-btn-primary={!following}
                onclick={onFollow}
              >
                {#if following}
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4 6.4 11.2 12.5 5" /></svg>
                  Following
                {:else}
                  Follow
                {/if}
              </button>
            </div>
            <p class="card-name" id={`${cardId}-name`}>{PROFILE.name}</p>
            <p class="card-meta">{PROFILE.handle} · {PROFILE.role}</p>
            <p class="card-counts">
              <span><b>{PROFILE.following}</b> following</span>
              <span><b>{PROFILE.followers}</b> followers</span>
            </p>
          </div>
        {/if}
      </div>
      <span class="when">2 h</span>
    </div>
    <p class="post-body">{POST}</p>
  </article>
  <p class="vh" role="status">{said}</p>
</div>

{#if forgiving}
  <div
    class="ui-meter"
    class:is-off={!showState}
    data-phase={phase}
    style:--open={`${OPEN_MS}ms`}
    style:--grace={`${GRACE_MS}ms`}
  >
    <span class="ui-meter-dot" class:is-lit={open}></span>
    <span class="ui-meter-label">{PHASE_LABEL[phase]}</span>
    <span class="ui-meter-track"><span class="ui-meter-fill"></span></span>
    <span class="ui-meter-note">Grace</span>
    <span class="ui-meter-value">{GRACE_MS} ms</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Opened <span class="ui-count">{opened}</span></span>
  <span class="ui-stat">
    Reached
    <span class="ui-count" class:is-ok={reached > 0} class:is-error={lost > 0 && reached === 0}>{reached}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={tone === 'hit'} class:is-miss={tone === 'miss'}>
  {#if hint}
    {hint}
  {:else}
    <span class="ui-hint-pointer">Point at {PROFILE.name}, then move down to Follow.</span>
    <span class="ui-hint-touch">Tap {PROFILE.name}, then tap Follow.</span>
  {/if}
</p>

<style>
  .bed {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    min-height: 236px;
    padding: var(--s-2) 0 var(--s-2);
  }

  .post {
    position: relative;
    padding: var(--s-2) var(--s-3) var(--s-3);
    border-radius: var(--r-well);
    background: var(--ui-sunken);
    box-shadow: inset 0 0 0 1px var(--ui-line);
  }

  .post-head {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 44px;
  }

  .avatar {
    flex: none;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--ui-accent-strong);
    color: var(--ui-accent-ink);
    font-size: var(--fs-micro);
    font-weight: 700;
    letter-spacing: 0.02em;
  }

  .avatar-lg {
    width: 44px;
    height: 44px;
    font-size: var(--fs-small);
  }

  .anchor {
    display: flex;
    min-width: 0;
  }

  .name {
    position: relative;
    min-height: 44px;
    margin: 0 -6px;
    padding: 0 6px;
    border: 0;
    border-radius: var(--r-chip);
    background: transparent;
    color: var(--ui-ink);
    font: inherit;
    font-weight: 700;
    letter-spacing: -0.012em;
    text-decoration: underline;
    text-decoration-color: color-mix(in srgb, var(--ui-ink) 30%, transparent);
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: text-decoration-color var(--t-quick) ease;
  }

  .name[aria-expanded='true'] {
    text-decoration-color: currentColor;
  }

  @media (hover: hover) {
    .name:hover {
      text-decoration-color: currentColor;
    }
  }

  .when {
    flex: none;
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .post-body {
    margin-top: 2px;
    color: var(--ui-ink);
    text-wrap: pretty;
  }

  .card {
    position: absolute;
    top: calc(100% + var(--gap));
    left: 0;
    z-index: 4;
    width: min(264px, 100%);
    padding: var(--s-3) var(--s-4) var(--s-4);
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: var(--ui-float);
    animation: card-in var(--t-quick) var(--ease-settle) both;
  }

  /* With: an invisible strip over the gap, so the pointer is never outside on the way down. */
  .is-forgiving .card::before {
    content: '';
    position: absolute;
    right: 0;
    bottom: 100%;
    left: 0;
    height: calc(var(--gap) + 1px);
  }

  .card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
  }

  .follow {
    min-width: 96px;
  }

  .card-name {
    margin-top: var(--s-2);
    font-weight: 700;
    letter-spacing: -0.012em;
    line-height: 1.3;
  }

  .card-meta {
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .card-counts {
    display: flex;
    flex-wrap: wrap;
    gap: 2px var(--s-3);
    margin-top: var(--s-2);
    color: var(--ui-muted);
    font-size: var(--fs-small);
  }

  .card-counts b {
    color: var(--ui-ink);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  /* Show hover area: the name, the gap and the card that together keep the card open. */
  .show-area .name::after,
  .show-area .card::after {
    content: '';
    position: absolute;
    inset: 0;
    border: 1.5px dashed var(--ui-accent);
    border-radius: inherit;
    pointer-events: none;
  }

  .show-area .card::after {
    inset: -4px;
    border-radius: calc(var(--r-well) + 4px);
  }

  .show-area .card::before {
    background:
      repeating-linear-gradient(135deg, var(--ui-accent-strong) 0 4px, transparent 4px 8px),
      var(--ui-sunken);
  }

  .ui-meter-label {
    min-width: 5.4em;
  }

  .ui-meter[data-phase='opening'] .ui-meter-fill {
    transform: scaleX(1);
    transition: transform var(--open) linear;
  }

  .ui-meter[data-phase='open'] .ui-meter-fill {
    transform: scaleX(1);
  }

  .ui-meter[data-phase='leaving'] .ui-meter-fill {
    transform: scaleX(0);
    transition: transform var(--grace) linear;
  }

  @keyframes card-in {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
  }

  /* Without motion the card appears at once and the bar steps between empty and full. */
  @media (prefers-reduced-motion: reduce) {
    .card {
      animation: none;
    }

    .ui-meter[data-phase='opening'] .ui-meter-fill {
      transform: scaleX(0);
    }

    .ui-meter[data-phase='leaving'] .ui-meter-fill {
      transform: scaleX(1);
    }
  }

  @media (forced-colors: active) {
    .post,
    .card {
      border: 1px solid CanvasText;
    }
  }
</style>
