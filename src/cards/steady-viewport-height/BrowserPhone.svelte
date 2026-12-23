<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import { BUTTON, PHONE, TOOLBAR, screenHeight, shownPart, type Unit } from './viewport';

  interface Props {
    unit: Unit;
    showHeight?: boolean;
  }

  let { unit, showHeight = false }: Props = $props();

  let stageEl: HTMLDivElement | undefined = $state();
  let rigEl: HTMLDivElement | undefined = $state();
  let pageEl: HTMLDivElement | undefined = $state();
  let buyEl: HTMLButtonElement | undefined = $state();

  /** Real pixels in one unit of the drawing. */
  let u = 1;
  let scrolled = $state(0);
  /** How far the toolbar has slid away, in units. */
  let away = $state(0);
  let settling = $state(false);
  /** Where a scroll the visitor did not make by hand is going, in units, while it runs. */
  let heading: number | null = null;
  let outcome = $state<{ text: string; tone: 'hit' | 'miss' } | null>(null);
  let said = $state('');
  let restTimer = 0;
  let sayTimer = 0;

  const shown = $derived(shownPart(unit, scrolled, away));
  const percent = $derived(Math.round(shown * 100));
  const coveredAtFirst = $derived(shownPart(unit, 0, 0) < 1);

  const stillMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function say(text: string) {
    clearTimeout(sayTimer);
    said = '';
    sayTimer = window.setTimeout(() => (said = text), 60);
  }

  /** The toolbar follows the scroll, away on the way down and back on the way up, then settles one way. */
  function onScroll() {
    if (!pageEl) return;
    const next = Math.max(0, pageEl.scrollTop / u);
    const moved = next - scrolled;
    if (moved === 0) return;
    scrolled = next;
    settling = false;
    away = next === 0 ? 0 : Math.max(0, Math.min(TOOLBAR, away + moved));
    if (heading === null) outcome = null;
    clearTimeout(restTimer);
    restTimer = window.setTimeout(() => {
      const arrived = heading === TOOLBAR && scrolled >= TOOLBAR;
      heading = null;
      settling = true;
      away = arrived || away > TOOLBAR / 2 ? TOOLBAR : 0;
    }, 140);
  }

  function scrollTo(units: number) {
    if (!pageEl) return;
    const top = Math.ceil(units * u);
    if (Math.abs(pageEl.scrollTop - top) < 1) return;
    heading = units;
    pageEl.scrollTo({ top, behavior: stillMotion() ? 'auto' : 'smooth' });
  }

  function report(text: string, tone: 'hit' | 'miss') {
    outcome = { text, tone };
    say(text);
  }

  function buy(e: MouseEvent) {
    const button = e.currentTarget as HTMLElement;
    playTactile(button, 'select');
    if (shown < 1 && heading === null) report(`Bought by pressing the ${percent}% of the button that showed.`, 'miss');
    else if (coveredAtFirst) report('Bought, but only after scrolling to bring the button into view.', 'miss');
    else report('Bought. The whole button was in view from the start.', 'hit');
  }

  /** The toolbar takes a press meant for the button beneath it. */
  function pressToolbar(e: MouseEvent) {
    const box = buyEl?.getBoundingClientRect();
    if (!box || e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) return;
    playTactile(e.currentTarget as HTMLElement, 'miss', 0.8);
    report('Pressed the toolbar. The button is underneath it.', 'miss');
  }

  /** A browser scrolls a control into view when a key moves focus to it. */
  function onFocus() {
    if (shown === 1 || !buyEl?.matches(':focus-visible')) return;
    scrollTo(TOOLBAR);
    say('The page scrolled to bring Buy ticket out from under the toolbar.');
  }

  export function scrollALittle() {
    outcome = null;
    if (scrolled < TOOLBAR || away < TOOLBAR) {
      if (scrolled >= TOOLBAR) {
        settling = true;
        away = TOOLBAR;
      } else scrollTo(TOOLBAR);
    }
  }

  export function reset() {
    outcome = null;
    said = '';
    scrollTo(0);
  }

  onMount(() => {
    const fit = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const was = scrolled;
      u = Math.min(width / (PHONE.width + 8), height / (PHONE.height + 12));
      rigEl?.style.setProperty('--u', `${u}px`);
      if (!pageEl || was === 0) return;
      pageEl.scrollTop = was * u;
      scrolled = pageEl.scrollTop / u;
    });
    if (stageEl) fit.observe(stageEl);
    return () => {
      fit.disconnect();
      clearTimeout(restTimer);
      clearTimeout(sayTimer);
    };
  });
</script>

<div class="vp-stage" bind:this={stageEl}>
  <div
    class="vp-rig"
    bind:this={rigEl}
    style:--w={PHONE.width}
    style:--h={PHONE.height}
    style:--bezel={PHONE.bezel}
    style:--status={PHONE.status}
    style:--bar={TOOLBAR}
    style:--first={screenHeight(unit)}
    style:--btn={BUTTON.height}
    style:--below={BUTTON.below}
  >
    <div class="vp-phone">
      <div class="vp-screen">
        <div class="vp-status" aria-hidden="true"><i></i></div>
        <div class="vp-view">
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <div class="vp-page" role="region" aria-label="Ferry page, first screen 100{unit} tall" tabindex="0" bind:this={pageEl} onscroll={onScroll}>
            <div class="vp-first">
              <svg class="vp-sea" viewBox="0 0 192 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
                <circle class="vp-sun" cx="130" cy="42" r="14" />
                <path class="vp-hill" d="M-60 104V84Q-20 58 24 78T96 74Q128 56 164 76T252 72V104Z" />
                <path class="vp-water" d="M-60 100H252V150H-60Z" />
                <path class="vp-cabin" d="M66 74h50q4 0 4 4v18H62V78q0-4 4-4Z" />
                <path class="vp-funnel" d="M82 58h13v16H82Z" />
                <path class="vp-glass" d="M69 81h9v8h-9Z M84 81h9v8h-9Z M99 81h9v8h-9Z" />
                <path class="vp-hull" d="M44 96h98l-12 18q-2 3-6 3H64q-4 0-6-3Z" />
                <path class="vp-wave" d="M42 128q8-5 16 0t16 0 M92 134q8-5 16 0t16 0t16 0" />
              </svg>
              <p class="vp-title">Harbour ferry</p>
              <p class="vp-line">Next boat 9:20, 25 min across</p>
              <button type="button" class="ui-btn ui-btn-primary vp-buy" bind:this={buyEl} onclick={buy} onfocus={onFocus}>
                Buy ticket
              </button>
              {#if showHeight}
                <div class="vp-mark" aria-hidden="true"><span>100{unit}</span></div>
              {/if}
            </div>
            <div class="vp-next">
              <p class="vp-next-title">Later today</p>
              <ul>
                <li><b>10:05</b> North pier</li>
                <li><b>11:40</b> North pier</li>
                <li><b>13:15</b> Lighthouse</li>
              </ul>
            </div>
          </div>
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div
            class="vp-toolbar"
            class:is-settling={settling}
            style:translate="0 calc(var(--u) * {away})"
            aria-hidden="true"
            onclick={pressToolbar}
          >
            <svg viewBox="0 0 16 16"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>
            <span>ferry.example</span>
            <svg viewBox="0 0 16 16"><path d="M5.5 5.5h7v7h-7Z M3.5 10.5v-7h7" /></svg>
            <i class="vp-home"></i>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

<p class="ui-hint" class:is-hit={outcome?.tone === 'hit'} class:is-miss={outcome?.tone === 'miss'}>
  {#if outcome}
    {outcome.text}
  {:else}
    <span>
      <span class="ui-hint-pointer">Press</span><span class="ui-hint-touch">Tap</span>
      Buy ticket.
      {percent === 100 ? 'All of it shows' : `Only ${percent}% of it shows`}{away === TOOLBAR ? ' with the toolbar away.' : ' above the toolbar.'}
    </span>
  {/if}
</p>
<p class="vh" role="status">{said}</p>

<style>
  .vp-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 270px;
    container-type: size;
  }

  /* Before the script measures the stage, its size alone sets the scale. */
  .vp-rig {
    --u: min(calc(100cqw / 212), calc(100cqh / 364));
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
  }

  .vp-phone {
    width: calc(var(--u) * var(--w));
    height: calc(var(--u) * var(--h));
    padding: calc(var(--u) * var(--bezel));
    border-radius: calc(var(--u) * 26);
    background: #1f2429;
    box-shadow: 0 calc(var(--u) * 5) calc(var(--u) * 12) rgba(24, 39, 62, 0.16);
  }

  .vp-screen {
    height: 100%;
    overflow: hidden;
    border-radius: calc(var(--u) * 20);
    background: var(--ui-surface);
    color: var(--ui-ink);
    isolation: isolate;
  }

  .vp-status {
    display: grid;
    place-items: center;
    height: calc(var(--u) * var(--status));
  }

  .vp-status i {
    width: calc(var(--u) * 40);
    height: calc(var(--u) * 9);
    border-radius: 999px;
    background: #1f2429;
  }

  .vp-view {
    position: relative;
    height: calc(100% - var(--u) * var(--status));
    overflow: hidden;
  }

  .vp-page {
    height: 100%;
    overflow-y: auto;
    scrollbar-width: none;
  }

  .vp-page::-webkit-scrollbar {
    display: none;
  }

  .vp-page:focus-visible {
    outline-offset: -3px;
    border-radius: 0 0 calc(var(--u) * 20) calc(var(--u) * 20);
  }

  .vp-first {
    position: relative;
    display: flex;
    flex-direction: column;
    height: calc(var(--u) * var(--first));
    padding: 0 calc(var(--u) * 12) calc(var(--u) * var(--below));
  }

  .vp-sea {
    flex: 1 1 0;
    min-height: 0;
    width: 100%;
    border-radius: calc(var(--u) * 10);
    background: #dfe9f2;
  }

  .vp-sun {
    fill: #f2c84b;
  }

  .vp-hill {
    fill: #bccad6;
  }

  .vp-water {
    fill: #8fb4cf;
  }

  .vp-cabin {
    fill: #ffffff;
  }

  .vp-funnel {
    fill: #d9694f;
  }

  .vp-glass {
    fill: #56718a;
  }

  .vp-hull {
    fill: #2f4356;
  }

  .vp-wave {
    fill: none;
    stroke: #ffffff;
    stroke-width: 2;
    stroke-linecap: round;
    opacity: 0.75;
  }

  .vp-title {
    flex: none;
    margin: calc(var(--u) * 10) 0 0;
    font-size: calc(var(--u) * 16);
    font-weight: 700;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .vp-line {
    flex: none;
    margin: calc(var(--u) * 2) 0 calc(var(--u) * 12);
    font-size: calc(var(--u) * 11.5);
    line-height: 1.3;
    color: var(--ui-muted);
    white-space: nowrap;
  }

  .vp-buy {
    flex: none;
    width: 100%;
    height: calc(var(--u) * var(--btn));
    min-height: 0;
    padding: 0;
    font-size: calc(var(--u) * 13);
  }

  /* The button stays 44 px to a finger, however small the drawn phone is. */
  .vp-buy::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: max(44px, 100%);
    translate: 0 -50%;
  }

  .vp-next {
    height: calc(var(--u) * 112);
    padding: calc(var(--u) * 10) calc(var(--u) * 12) 0;
    background: var(--ui-sunken);
    font-size: calc(var(--u) * 11.5);
    line-height: calc(var(--u) * 21);
  }

  .vp-next-title {
    margin: 0;
    font-size: calc(var(--u) * 12.5);
    font-weight: 700;
  }

  .vp-next ul {
    margin: 0;
    padding: 0;
    list-style: none;
    color: var(--ui-muted);
  }

  .vp-next b {
    display: inline-block;
    width: calc(var(--u) * 36);
    color: var(--ui-ink);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .vp-toolbar {
    position: absolute;
    inset: auto 0 0;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: calc(var(--u) * 8);
    height: calc(var(--u) * var(--bar));
    padding: calc(var(--u) * 7) calc(var(--u) * 12) 0;
    border-top: 1px solid var(--ui-line);
    background: var(--ui-sunken);
    color: var(--ui-muted);
  }

  .vp-toolbar.is-settling {
    transition: translate var(--t-settle) var(--ease-settle);
  }

  .vp-toolbar span {
    flex: 1;
    height: calc(var(--u) * 25);
    border-radius: 999px;
    background: var(--ui-surface);
    box-shadow: inset 0 0 0 1px var(--ui-line);
    font-size: calc(var(--u) * 11);
    line-height: calc(var(--u) * 25);
    text-align: center;
  }

  .vp-toolbar svg {
    flex: none;
    width: calc(var(--u) * 16);
    height: calc(var(--u) * 25);
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .vp-home {
    position: absolute;
    left: 50%;
    bottom: calc(var(--u) * 5);
    width: calc(var(--u) * 60);
    height: calc(var(--u) * 4);
    translate: -50% 0;
    border-radius: 999px;
    background: var(--ui-ink);
    opacity: 0.8;
  }

  .vp-mark {
    position: absolute;
    inset: calc(var(--u) * 2) calc(var(--u) * 3);
    border: 1.5px dashed var(--ui-accent);
    border-radius: calc(var(--u) * 12);
    pointer-events: none;
  }

  .vp-mark span {
    position: absolute;
    left: calc(var(--u) * 14);
    top: calc(var(--u) * 6);
    padding: 0 calc(var(--u) * 6);
    border-radius: 999px;
    background: var(--ui-accent);
    color: #ffffff;
    font-family: var(--font-mono);
    font-size: max(10px, calc(var(--u) * 10));
    font-weight: 500;
    line-height: 1.6;
  }

  @media (max-width: 719px) {
    .vp-stage {
      min-height: 380px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .vp-toolbar.is-settling {
      transition: none;
    }
  }
</style>
