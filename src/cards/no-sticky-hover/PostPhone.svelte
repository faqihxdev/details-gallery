<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import type { Pointer } from './pointer';

  interface Props {
    /** With keeps its hover style inside @media (hover: hover). Without always applies it. */
    guarded: boolean;
    pointer: Pointer;
    showHover?: boolean;
    /** Called when the visitor taps this phone, so a tap being played stops in both. */
    ontakeover: () => void;
  }

  type Id = 'like' | 'share' | 'save';

  const BUTTONS: readonly { id: Id; name: string; icon: string; toggles: boolean }[] = [
    { id: 'like', name: 'Like', toggles: true, icon: 'M8 13.4 2.9 8.3a3.15 3.15 0 0 1 4.45-4.45L8 4.5l.65-.65A3.15 3.15 0 0 1 13.1 8.3Z' },
    { id: 'share', name: 'Share', toggles: false, icon: 'M8 10V2.4M5.2 5.1 8 2.4l2.8 2.7M4.9 7.4H3.4v6.1h9.2V7.4h-1.5' },
    { id: 'save', name: 'Save', toggles: true, icon: 'M4.4 2.7h7.2v10.6L8 10.6l-3.6 2.7Z' },
  ];
  const nameOf = (id: Id) => BUTTONS.find((b) => b.id === id)?.name ?? '';

  let { guarded, pointer, showHover = false, ontakeover }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let rigEl: HTMLDivElement | undefined = $state();
  let screenEl: HTMLDivElement | undefined = $state();

  let on = $state({ like: false, save: false });
  let shares = $state(12);
  /** The button :hover matches, by the browser's rules: a tap leaves it there until the next tap. */
  let hovered = $state<Id | null>(null);
  /** The drawn finger's press, which :active cannot see. */
  let pressed = $state<Id | null>(null);
  let finger = $state<{ x: number; y: number; down: boolean } | null>(null);

  let taps = $state(0);
  let leftLit = $state(0);
  let result = $state<{ text: string; tone?: 'hit' | 'miss' } | null>(null);
  let spoken = $state('');
  let playRun = 0;

  const counts = $derived<Record<Id, string>>({ like: String(on.like ? 129 : 128), share: String(shares), save: '' });

  // A new way of pointing starts over, so the result line never reports the old one.
  $effect.pre(() => {
    void pointer;
    stopPlay();
    hovered = null;
    result = null;
  });

  function say(text: string, tone?: 'hit' | 'miss', speak = true) {
    result = { text, tone };
    if (!speak) return;
    spoken = '';
    void tick().then(() => (spoken = text));
  }

  const buttonOf = (id: Id) => screenEl?.querySelector<HTMLButtonElement>(`[data-id="${id}"]`);

  /** Does what the button is for. Returns what happened and whether the button is now on. */
  function act(id: Id): { done: string; state: 'on' | 'off' | 'once' } {
    const button = buttonOf(id);
    if (id === 'share') {
      shares += 1;
      if (button) playTactile(button, 'press');
      return { done: 'Shared the photo', state: 'once' };
    }
    on[id] = !on[id];
    if (button) playTactile(button, on[id] ? (id === 'like' ? 'like-on' : 'check-on') : id === 'like' ? 'like-off' : 'check-off');
    const done = id === 'like' ? (on.like ? 'Liked the photo' : 'Unliked the photo') : on.save ? 'Saved the photo' : 'Unsaved the photo';
    return { done, state: on[id] ? 'on' : 'off' };
  }

  /** `sticks` is whether :hover still matches the button now that the finger has gone. */
  function tapped(id: Id, sticks: boolean, speak = true) {
    const { done, state } = act(id);
    hovered = sticks ? id : null;
    taps += 1;
    if (guarded) {
      if (state === 'once') say(`${done}. The button lit only while pressed.`, 'hit', speak);
      else if (state === 'on') say(`${done}. Only the filled icon stays, to say it is on.`, 'hit', speak);
      else say(`${done}. The button looks off again.`, 'hit', speak);
      return;
    }
    if (!sticks) {
      say(`${done}. This browser let go of the button by itself.`);
      return;
    }
    leftLit += 1;
    if (state === 'once') say(`${done}, but the button stays lit, as if it were on.`, 'miss', speak);
    else if (state === 'on') say(`${done}. The button stays lit until you tap something else.`, undefined, speak);
    else say(`${done}, but the button stays lit, as if it were still on.`, 'miss', speak);
  }

  function onButton(id: Id, event: MouseEvent) {
    if (event.detail === 0) {
      const { done } = act(id);
      say(`${done} from the keyboard.`);
      return;
    }
    if (pointer !== 'mouse') {
      tapped(id, pointer === 'finger' || !!buttonOf(id)?.matches(':hover'));
      return;
    }
    const { done } = act(id);
    taps += 1;
    // A laptop's touch screen: it reports a device that hovers, so a tap sticks in both cards.
    if (event instanceof PointerEvent && event.pointerType === 'touch') {
      leftLit += 1;
      say(`${done}. This device can hover, so a tap leaves the button lit.`, 'miss');
    } else say(`${done}.`);
  }

  /** A tap on anything else in the drawn phone takes :hover off the button. */
  function onScreen(event: MouseEvent) {
    ontakeover();
    if (pointer === 'finger' && !(event.target as Element).closest('button')) leave();
  }

  function leave(speak = true) {
    if (!hovered) return;
    const name = nameOf(hovered);
    hovered = null;
    if (!guarded) say(`Tapped something else, so ${name} is no longer lit.`, undefined, speak);
  }

  /** On a real touch screen and under a real mouse, the browser knows what :hover matches. */
  function readHover(event: Event) {
    if (pointer === 'finger' || finger) return;
    const now = (screenEl?.querySelector<HTMLElement>('.nh-btn:hover')?.dataset.id as Id | undefined) ?? null;
    if (pointer === 'touch' && !now) leave(!!screenEl?.contains(event.target as Node));
    else hovered = now;
  }

  /** Leaving the page from a button lands on nothing, so no pointerover follows. */
  function onPointerOut(event: PointerEvent) {
    if (pointer === 'mouse' && event.pointerType === 'mouse' && !event.relatedTarget) hovered = null;
  }

  // ---------- The finger that taps by itself ----------

  const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

  export function stopPlay() {
    playRun += 1;
    finger = null;
    pressed = null;
  }

  /** Taps a button with a drawn finger. Gives back the result line, or nothing if it was stopped. */
  export async function tap(id: Id): Promise<string> {
    stopPlay();
    const run = playRun;
    const button = buttonOf(id)?.getBoundingClientRect();
    const screen = screenEl?.getBoundingClientRect();
    if (!button || !screen) return '';
    hovered = null;
    result = null;
    finger = { x: button.left + button.width / 2 - screen.left, y: button.top + button.height / 2 - screen.top, down: false };
    await wait(420);
    if (run !== playRun) return '';
    finger.down = true;
    pressed = id;
    await wait(320);
    if (run !== playRun) return '';
    finger.down = false;
    pressed = null;
    tapped(id, true, false);
    void wait(420).then(() => {
      if (run === playRun) finger = null;
    });
    return result?.text ?? '';
  }

  onMount(() => {
    const fit = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      rigEl?.style.setProperty('--u', `${Math.min(width / 212, height / 236)}px`);
    });
    if (stageEl) fit.observe(stageEl);
    return () => {
      fit.disconnect();
      playRun += 1;
    };
  });
</script>

<svelte:window onclick={readHover} onpointerover={readHover} onpointerout={onPointerOut} />

<div class="nh-stage ui-well" bind:this={stageEl}>
  <div class="nh-rig" bind:this={rigEl}>
    <div class="nh-phone">
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="nh-screen" class:is-guarded={guarded} data-pointer={pointer} bind:this={screenEl} onclick={onScreen}>
        <svg class="nh-photo" viewBox="0 0 176 256" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <path fill="#f9dcb8" d="M0 0h176v256H0Z" />
          <circle cx="122" cy="146" r="17" fill="#fff6e4" />
          <path fill="#a9bccb" d="M0 188 44 136l26 30 24-22 40 40 18-14 24 20v66H0Z" />
          <path fill="#7fa3b8" d="M0 198h176v58H0Z" />
          <path fill="none" stroke="#c9dbe2" stroke-width="3" stroke-linecap="round" d="M98 209h48M110 217h26M20 212h26" />
          <path fill="#4f7a5d" d="M0 226q50-12 98 2t78 0v28H0Z" />
          <path fill="#e2694a" d="M40 240 62 204l22 36Z" />
          <path fill="#8f3a2a" d="M54 240l8-18 8 18Z" />
        </svg>
        <div class="nh-bar" role="group" aria-label="Photo actions">
          {#each BUTTONS as { id, name, icon, toggles } (id)}
            <!-- The empty listener is what makes :active answer in Safari on an iPhone. -->
            <button
              type="button"
              class="nh-btn"
              class:is-hovered={pointer !== 'mouse' && hovered === id}
              class:is-pressed={pressed === id}
              class:is-last={id === 'save'}
              data-id={id}
              aria-pressed={toggles ? on[id as 'like' | 'save'] : undefined}
              ontouchstart={() => {}}
              onclick={(e) => onButton(id, e)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d={icon} /></svg>
              <span class="vh">{name}</span>
              {#if counts[id]}<span class="nh-count">{counts[id]}</span>{/if}
            </button>
          {/each}
        </div>
        <p class="nh-caption"><b>Mara</b> First morning at the lake</p>
        {#if finger}
          <i class="nh-finger" class:is-down={finger.down} style:left={`${finger.x}px`} style:top={`${finger.y}px`} aria-hidden="true"></i>
        {/if}
        <i class="nh-home" aria-hidden="true"></i>
      </div>
    </div>
  </div>
</div>

{#if guarded}
  <div class="ui-meter" class:is-off={!showHover} aria-hidden="true">
    <span class="ui-meter-dot" class:is-lit={hovered !== null}></span>
    <span class="ui-meter-label">Matches <span class="nh-code">:hover</span></span>
    <span class="ui-meter-value nh-value">{hovered ? nameOf(hovered) : 'Nothing'}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">Taps <span class="ui-count">{taps}</span></span>
  <span class="ui-stat">Left lit <span class="ui-count" class:is-error={leftLit > 0}>{leftLit}</span></span>
</p>

<p class="ui-hint" class:is-hit={result?.tone === 'hit'} class:is-miss={result?.tone === 'miss'}>
  {#if result}
    {result.text}
  {:else if pointer === 'mouse'}
    Point at a button, then move away.
  {:else}
    Tap Share. Then tap Like twice, on and off again.
  {/if}
</p>
<p class="vh" role="status">{spoken}</p>

<style>
  .nh-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 260px;
    overflow: hidden;
    container-type: size;
  }

  /* The phone stands on the foot of the stage and runs out of its top, so the buttons are large
     enough to tap. Before the script measures the stage, its size alone sets the scale. */
  .nh-rig {
    --u: min(calc(100cqw / 212), calc(100cqh / 236));
    position: absolute;
    inset: auto 0 calc(var(--u) * 8);
    display: grid;
    justify-items: center;
  }

  .nh-phone {
    width: calc(var(--u) * 188);
    height: calc(var(--u) * 376);
    padding: calc(var(--u) * 6);
    border-radius: calc(var(--u) * 26);
    background: #1f2429;
  }

  .nh-screen {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    border-radius: calc(var(--u) * 20);
    background: var(--ui-surface);
    color: var(--ui-ink);
    -webkit-tap-highlight-color: transparent;
  }

  /* A fingertip stands in for the touch screen when the visitor points with a mouse. */
  .nh-screen[data-pointer='finger'],
  .nh-screen[data-pointer='finger'] .nh-btn {
    cursor:
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='34' height='34' viewBox='0 0 34 34'%3E%3Ccircle cx='17' cy='17' r='15' fill='%23edcbb3' fill-opacity='.72' stroke='%23a27d68'/%3E%3C/svg%3E")
        17 17,
      pointer;
  }

  .nh-photo {
    flex: 1;
    display: block;
    width: 100%;
    min-height: 0;
  }

  .nh-bar {
    flex: none;
    display: flex;
    gap: calc(var(--u) * 2);
    padding: calc(var(--u) * 5) calc(var(--u) * 6) calc(var(--u) * 2);
  }

  .nh-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: calc(var(--u) * 4);
    min-width: 44px;
    height: max(44px, calc(var(--u) * 36));
    padding: 0 calc(var(--u) * 9);
    border: 0;
    border-radius: var(--r-pill);
    background: transparent;
    color: var(--ui-muted);
    font: inherit;
    font-size: max(12px, calc(var(--u) * 11));
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition:
      background-color var(--t-quick) ease,
      color var(--t-quick) ease;
  }

  .nh-btn.is-last {
    margin-left: auto;
  }

  .nh-btn svg {
    flex: none;
    width: calc(var(--u) * 19);
    height: calc(var(--u) * 19);
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: transform var(--t-spring) var(--ease-spring);
  }

  .nh-btn[aria-pressed='true'] {
    color: var(--ui-accent);
  }

  .nh-btn[aria-pressed='true'] svg {
    fill: currentColor;
  }

  /* Without: the hover style applies wherever :hover matches, so a tap leaves it on. */
  .nh-screen:not(.is-guarded, [data-pointer='finger']) .nh-btn:hover,
  .nh-screen:not(.is-guarded) .nh-btn.is-hovered {
    background: var(--ui-accent-strong);
    color: var(--ui-accent-ink);
  }

  /* With: the same style, only on a device whose main pointer can hover. */
  @media (hover: hover) {
    .nh-screen.is-guarded[data-pointer='mouse'] .nh-btn:hover {
      background: var(--ui-accent-strong);
      color: var(--ui-accent-ink);
    }
  }

  .nh-btn:active,
  .nh-btn.is-pressed {
    background: var(--ui-accent-strong);
    color: var(--ui-accent-ink);
  }

  .nh-btn:active svg,
  .nh-btn.is-pressed svg {
    transform: scale(0.9);
    transition: transform var(--t-press) var(--ease-press);
  }

  .nh-caption {
    flex: none;
    margin: 0;
    padding: 0 calc(var(--u) * 14) calc(var(--u) * 18);
    overflow: hidden;
    color: var(--ui-muted);
    font-size: max(11px, calc(var(--u) * 10));
    line-height: 1.4;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .nh-caption b {
    color: var(--ui-ink);
    font-weight: 600;
  }

  .nh-home {
    position: absolute;
    left: 50%;
    bottom: calc(var(--u) * 6);
    width: calc(var(--u) * 56);
    height: calc(var(--u) * 4);
    translate: -50% 0;
    border-radius: var(--r-pill);
    background: #17191c;
    opacity: 0.8;
    pointer-events: none;
  }

  /* The flat skin and outline of the hand on Thumb reach. */
  .nh-finger {
    position: absolute;
    width: 34px;
    height: 34px;
    margin: -17px 0 0 -17px;
    border: 1px solid #a27d68;
    border-radius: 50%;
    background: rgb(237 203 179 / 72%);
    transform: scale(1.3);
    opacity: 0.5;
    pointer-events: none;
    transition:
      transform var(--t-quick) var(--ease-press),
      opacity var(--t-quick) ease;
  }

  .nh-finger.is-down {
    transform: none;
    opacity: 1;
  }

  .nh-code {
    font-family: var(--font-mono);
    font-size: var(--fs-label);
  }

  .nh-value {
    margin-left: auto;
    font-family: inherit;
    font-size: var(--fs-small);
    font-weight: 600;
  }

  @media (max-width: 719px) {
    .nh-stage {
      min-height: 330px;
    }
  }
</style>
