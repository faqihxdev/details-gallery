<script lang="ts">
  import { onDestroy } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { playTactile, type PlayOptions, type Voice } from '../../lib/tactile-audio';
  import { Key, REST_MS } from './key.svelte';
  import { DISH, STEPS, time, type Feel } from './recipe';

  interface Props {
    mode: 'plain' | 'tactile';
    feel?: Feel;
    showStrength?: boolean;
  }

  const HEART = 'M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z';

  let { mode, feel = 'calm', showStrength = false }: Props = $props();

  const tactile = $derived(mode === 'tactile');
  const still = $derived(prefersReducedMotion.current);

  let step = $state(0);
  let liked = $state(false);
  let ready = $state(false);
  let awake = $state(false);

  let presses = $state(0);
  let firstSign = $state<number | null>(null);
  let result = $state('');
  let strength = $state(1);
  let announcement = $state('');
  let burstEl: SVGSVGElement | undefined = $state();
  let restTimer: ReturnType<typeof setTimeout> | undefined;

  /** How long after the press its first change is drawn: a darker control, or the new state. */
  function timeSign(pressedAt: number) {
    requestAnimationFrame(() => (firstSign = performance.now() - pressedAt));
  }

  function onDown(at: number) {
    if (tactile) timeSign(at);
  }

  const next = new Key(onDown);
  const like = new Key(onDown);
  const check = new Key(onDown);
  const wake = new Key(onDown);

  function describe(key: Key): string {
    // Enter does its work on the way down, so nothing could have shown before it.
    if (!tactile) return key.held ? 'Nothing moved.' : 'Nothing showed while you pressed.';
    if (still) return 'It darkened as you pressed.';
    if (key.streak > 1) return `${key.streak} presses in a row, so it moves less, and faster.`;
    return 'It went down as you pressed, and sprang back.';
  }

  /** The same words, count and sound on both sides, at the moment the change is made. */
  function done(key: Key, what: string, voice: Voice, event: Event, options?: PlayOptions) {
    key.activate();
    presses += 1;
    strength = key.strength;
    result = `${what} ${describe(key)}`;
    if (!tactile && key.startedAt !== null) timeSign(key.startedAt);
    key.startedAt = null;
    playTactile(event.currentTarget as Element, voice, options);
    clearTimeout(restTimer);
    restTimer = setTimeout(() => (strength = 1), REST_MS);
  }

  function onNext(event: MouseEvent) {
    step = (step + 1) % STEPS.length;
    done(next, `Step ${step + 1}.`, 'release', event);
    announcement = `Step ${step + 1} of ${STEPS.length}. ${STEPS[step]}`;
  }

  function onLike(event: MouseEvent) {
    liked = !liked;
    done(like, liked ? 'Liked.' : 'Like removed.', 'tuck', event, liked ? { size: 0.96 } : { size: 1.06, level: -2 });
    if (liked && tactile && feel === 'lively' && !still && like.streak === 1) {
      burstEl?.animate(
        [
          { transform: 'scale(0.55)', opacity: 1 },
          { transform: 'scale(1)', opacity: 1, offset: 0.45 },
          { transform: 'scale(1.15)', opacity: 0 },
        ],
        { duration: 560, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
      );
    }
  }

  function onReady(event: Event) {
    done(check, ready ? 'Ticked.' : 'Unticked.', 'notch', event, { size: 0.8, level: 2 });
  }

  function onWake(event: Event) {
    done(wake, awake ? 'Switched on.' : 'Switched off.', 'latch', event, awake ? { size: 0.95 } : { size: 1.07, level: -1.5 });
  }

  onDestroy(() => clearTimeout(restTimer));
</script>

<div class="recipe" class:is-tactile={tactile} class:is-lively={feel === 'lively'}>
  <div class="head">
    <div>
      <p class="dish">{DISH}</p>
      <p class="at">Step {step + 1} of {STEPS.length}</p>
    </div>
    <button
      type="button"
      class="key heart"
      aria-label="Like {DISH}"
      aria-pressed={liked}
      data-down={like.down}
      style:--amount={like.strength}
      onclick={onLike}
      {@attach like.attach}
    >
      <span class="face disc">
        <svg class="burst" viewBox="0 0 72 72" aria-hidden="true" bind:this={burstEl}>
          <path d="M36 9V4M59.4 22.5l4.3-2.5M59.4 49.5l4.3 2.5M36 63v5M12.6 49.5l-4.3 2.5M12.6 22.5l-4.3-2.5" />
        </svg>
        <svg class="heart-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d={HEART} />
          <path class="heart-fill" d={HEART} />
        </svg>
      </span>
    </button>
  </div>

  <p class="step ui-well">{STEPS[step]}</p>

  <div class="rows ui-well">
    <label
      class="key row"
      data-down={check.down}
      data-spent={check.spent}
      style:--amount={check.strength}
      {@attach check.attach}
    >
      <input type="checkbox" class="vh" bind:checked={ready} onchange={onReady} />
      Everything is laid out
      <span class="box" aria-hidden="true">
        <span class="box-fill"></span>
        <svg viewBox="0 0 16 16"><path d="M3.5 8.4 6.6 11.4 12.5 5" pathLength="1" /></svg>
      </span>
    </label>
    <label
      class="key row"
      data-down={wake.down}
      data-spent={wake.spent}
      style:--amount={wake.strength}
      {@attach wake.attach}
    >
      <input type="checkbox" role="switch" class="vh" bind:checked={awake} onchange={onWake} />
      Keep the screen on
      <span class="track" aria-hidden="true"><span class="thumb"></span></span>
    </label>
  </div>

  <button
    type="button"
    class="key next"
    data-down={next.down}
    style:--amount={next.strength}
    onclick={onNext}
    {@attach next.attach}
  >
    <span class="face bar">
      {step === STEPS.length - 1 ? 'Start again' : 'Next step'}
      <svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h11M9.2 3.7 13.5 8l-4.3 4.3" /></svg>
    </span>
  </button>
</div>

{#if tactile}
  <div class="ui-meter" class:is-off={!showStrength || still}>
    <span class="ui-meter-dot" class:is-lit={strength < 1}></span>
    <span class="ui-meter-label">Strength</span>
    <span class="ui-meter-track"><span class="ui-meter-fill" style:transform="scaleX({strength})"></span></span>
    <span class="ui-meter-value">{Math.round(strength * 100)}%</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Presses <span class="ui-count">{presses}</span></span>
  <span class="ui-stat">
    First sign
    <span
      class="ui-count sign"
      class:is-ok={tactile && firstSign !== null}
      class:is-error={!tactile && firstSign !== null}
    >
      {firstSign === null ? '–' : time(firstSign)}
    </span>
  </span>
</p>

<p class="ui-hint" class:is-hit={tactile && Boolean(result)} class:is-miss={!tactile && Boolean(result)}>
  {#if result}
    {result}
  {:else}
    <span class="ui-hint-pointer">Press each control. Then press one again and again.</span>
    <span class="ui-hint-touch">Tap each control. Then tap one again and again.</span>
  {/if}
</p>

<p class="vh" aria-live="polite">{announcement}</p>

<style>
  .recipe {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: var(--s-3);
    user-select: none;
    -webkit-user-select: none;

    /* The feel. Each distance is multiplied by how fresh the press is. */
    --sink: 0.035;
    --sink-small: 0.1;
    --lean: 3px;
    --lift: 0px;
    --grow: 0.05;
    --stretch: 4px;
    --shrunk: 0.55;
    --t: var(--t-spring);
    --spring: var(--ease-spring);
    --pop: var(--ease-pop);
    --slide: var(--ease-spring);
  }

  .recipe.is-lively {
    --sink: 0.07;
    --sink-small: 0.22;
    --lean: 7px;
    --lift: -3px;
    --grow: 0.14;
    --stretch: 9px;
    --shrunk: 0.95;
    --t: 640ms;
    --spring: linear(
      0, 0.04 2%, 0.181 4.5%, 0.427 7.5%, 0.74 11%, 1.008 14.5%, 1.187 18%, 1.262 21%, 1.274 23.5%,
      1.244 26.5%, 1.171 30%, 1.073 34%, 0.982 38.5%, 0.933 43%, 0.925 47%, 0.94 51%, 0.973 56%,
      1.007 62%, 1.021 70%, 1.009 78%, 0.996 88%, 1
    );
    --pop: var(--spring);
    --slide: var(--ease-bounce);
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    padding-right: 14px;
  }

  .dish {
    font-size: 1.125rem;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.018em;
  }

  .at {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    font-variant-numeric: tabular-nums;
  }

  .step {
    padding: 10px 14px;
  }

  .key {
    border: 0;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  /* ---------- Both sides: the look and the state ---------- */

  /* A button's look is on a face inside it. The face moves and the button does not, so a press at
     its very edge cannot shrink it out from under the pointer. */
  .heart,
  .next {
    flex: none;
    padding: 0;
    background: none;
  }

  .heart {
    border-radius: 50%;
  }

  .next {
    border-radius: var(--r-control);
    color: #ffffff;
    font-weight: 600;
    letter-spacing: -0.012em;
  }

  .disc {
    position: relative;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--ui-sunken);
  }

  .heart-icon {
    width: 24px;
    height: 24px;
    overflow: visible;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linejoin: round;
  }

  .heart-fill {
    fill: var(--ui-accent-vivid);
    stroke: var(--ui-accent-vivid);
    opacity: 0;
    transform-box: fill-box;
    transform-origin: center;
  }

  .heart[aria-pressed='true'] .heart-fill {
    opacity: 1;
  }

  .burst {
    position: absolute;
    inset: -14px;
    width: 72px;
    height: 72px;
    fill: none;
    stroke: var(--ui-accent-vivid);
    stroke-width: 4;
    stroke-linecap: round;
    opacity: 0;
    pointer-events: none;
  }

  .row {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 48px;
    padding: 0 14px;
    font-weight: 500;
  }

  .row:first-child {
    border-radius: var(--r-well) var(--r-well) 0 0;
  }

  .row:last-child {
    border-radius: 0 0 var(--r-well) var(--r-well);
    box-shadow: inset 0 1px 0 var(--ui-line);
  }

  .box {
    position: relative;
    flex: none;
    width: 24px;
    height: 24px;
    margin-right: 10px;
    border-radius: var(--r-chip);
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ui-ink) 42%, transparent);
  }

  .box-fill,
  .box svg {
    position: absolute;
    inset: 0;
    opacity: 0;
  }

  .box-fill {
    border-radius: inherit;
    background: var(--ui-accent);
  }

  .box svg {
    margin: auto;
    width: 18px;
    height: 18px;
    fill: none;
    stroke: #ffffff;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .row :checked ~ .box .box-fill,
  .row :checked ~ .box svg {
    opacity: 1;
  }

  .track {
    flex: none;
    width: 44px;
    height: 26px;
    border-radius: var(--r-pill);
    background: color-mix(in srgb, var(--ui-ink) 46%, var(--ui-surface));
  }

  .thumb {
    display: block;
    width: 20px;
    height: 20px;
    margin: 3px;
    border-radius: var(--r-pill);
    background: #ffffff;
  }

  .row :checked ~ .track {
    background: var(--ui-accent);
  }

  .row :checked ~ .track .thumb {
    transform: translateX(18px);
  }

  .row:has(:focus-visible) {
    outline: 2px solid var(--ui-focus);
    outline-offset: -2px;
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--s-2);
    min-height: 48px;
    border-radius: inherit;
    background: var(--ui-accent);
  }

  .arrow {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @media (hover: hover) {
    .heart:hover .disc {
      background: var(--ui-line);
    }

    .row:hover {
      background: color-mix(in srgb, var(--ui-ink) 4%, transparent);
    }

    .next:hover .bar {
      filter: brightness(1.1);
    }
  }

  /* ---------- With: the same controls, moving ---------- */

  .is-tactile .key {
    --fresh: var(--amount);
    /* A press is always felt, however often it is repeated. */
    --give: calc(0.5 + 0.5 * var(--fresh));
    --back: calc(var(--t) * (0.6 + 0.4 * var(--fresh)));
  }

  .is-tactile .key :is(.face, .arrow, .box, .track, .thumb) {
    transition:
      transform var(--back) var(--spring),
      width var(--t-quick) var(--ease-press),
      background-color var(--t-quick) ease;
  }

  .is-tactile .key .thumb {
    transition-timing-function: var(--slide), var(--ease-press), ease;
  }

  .is-tactile .heart-fill,
  .is-tactile .box-fill {
    transform: scale(calc(1 - var(--shrunk) * var(--fresh)));
    transition:
      transform var(--back) var(--pop),
      opacity var(--t-press) ease;
  }

  .is-tactile .heart[aria-pressed='true'] .heart-fill,
  .is-tactile .row :checked ~ .box .box-fill {
    transform: none;
  }

  .is-tactile .box svg {
    transition: opacity var(--t-press) ease;
  }

  /* The tick is drawn from its short end. */
  .is-tactile .box path {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    transition: stroke-dashoffset calc(var(--back) * 0.7) var(--ease-settle);
  }

  .is-tactile .row :checked ~ .box path {
    stroke-dashoffset: 0;
  }

  @media (hover: hover) {
    .is-tactile .heart:hover .disc {
      transform: scale(calc(1 + var(--grow) * var(--fresh)));
    }

    .is-tactile .next:hover .bar {
      transform: translateY(calc(var(--lift) * var(--fresh)));
    }

    .is-tactile .next:hover .arrow {
      transform: translateX(calc(var(--lean) * var(--fresh)));
    }

    .is-tactile .row:hover[data-spent='false'] .box {
      transform: scale(calc(1 + var(--grow) * 1.6 * var(--fresh)));
    }

    /* The thumb leans the way it will go. */
    .is-tactile .row:hover[data-spent='false'] .thumb {
      transform: translateX(calc(var(--lean) * 0.7 * var(--fresh)));
    }

    .is-tactile .row:hover[data-spent='false'] :checked ~ .track .thumb {
      transform: translateX(calc(18px - var(--lean) * 0.7 * var(--fresh)));
    }
  }

  .is-tactile .heart:focus-visible .disc {
    transform: scale(calc(1 + var(--grow) * var(--fresh)));
  }

  .is-tactile .next:focus-visible .arrow {
    transform: translateX(calc(var(--lean) * var(--fresh)));
  }

  .is-tactile .key[data-down='true'] :is(.face, .arrow, .box, .track, .thumb) {
    transition:
      transform var(--t-press) var(--ease-press),
      width var(--t-press) var(--ease-press);
  }

  .is-tactile .heart[data-down='true'] .disc {
    background: color-mix(in srgb, var(--ui-ink) 20%, var(--ui-surface));
    transform: scale(calc(1 - var(--sink-small) * var(--give)));
  }

  .is-tactile .next[data-down='true'] .bar {
    filter: brightness(0.9);
    transform: scale(calc(1 - var(--sink) * var(--give)));
  }

  .is-tactile .next[data-down='true'] .arrow {
    transform: translateX(calc(var(--lean) * 1.7 * var(--give)));
  }

  .is-tactile .row[data-down='true'] {
    background: color-mix(in srgb, var(--ui-ink) 9%, transparent);
  }

  .is-tactile .row[data-down='true'] .box {
    transform: scale(calc(1 - var(--sink-small) * 1.3 * var(--give)));
  }

  .is-tactile.is-lively .row[data-down='true'] .track {
    transform: scale(calc(1 - 0.1 * var(--give)));
  }

  .is-tactile .row[data-down='true'] .thumb {
    width: calc(20px + var(--stretch) * var(--give));
    transform: none;
  }

  .is-tactile .row[data-down='true'] :checked ~ .track .thumb {
    transform: translateX(calc(18px - var(--stretch) * var(--give)));
  }

  .sign {
    min-width: 4.6em;
  }

  .ui-meter-fill {
    transition: transform var(--t-quick) ease-out;
  }

  .ui-meter-value {
    min-width: 2.6em;
    text-align: right;
  }

  /* Nothing travels: a press darkens the control, and the state changes at once. */
  @media (prefers-reduced-motion: reduce) {
    .is-tactile .key :is(.face, .arrow, .box, .box-fill, .heart-fill, .track, .thumb) {
      transform: none !important;
    }

    .is-tactile .key .thumb {
      width: 20px !important;
    }

    .is-tactile .row :checked ~ .track .thumb {
      transform: translateX(18px) !important;
    }
  }

  @media (forced-colors: active) {
    .disc,
    .bar {
      border: 1px solid ButtonText;
    }

    .row:last-child {
      border-top: 1px solid CanvasText;
    }

    .box,
    .track {
      border: 1.5px solid ButtonText;
    }

    .row :checked ~ .box,
    .row :checked ~ .track {
      forced-color-adjust: none;
      border-color: Highlight;
      background: Highlight;
    }

    .row :checked ~ .box .box-fill {
      background: Highlight;
    }

    .row :checked ~ .box svg {
      stroke: HighlightText;
    }

    .thumb {
      forced-color-adjust: none;
      background: ButtonText;
    }

    .row :checked ~ .track .thumb {
      background: HighlightText;
    }
  }
</style>
