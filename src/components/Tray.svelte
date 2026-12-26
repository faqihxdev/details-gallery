<script lang="ts">
  import { onDestroy, onMount, tick, type Snippet } from 'svelte';
  import { runs } from '../lib/demo-runs.svelte';
  import { whenLanded } from '../lib/flight';
  import type { Drawing, Hand, Play, Pointer, Side } from '../lib/hand';
  import { hushTactile } from '../lib/tactile-audio';

  interface Props {
    /** The demo, played on the Without card and then on the With card. */
    play: Play;
    /** What plays it. A card about hovering names the mouse, one about a phone names the finger, and one with a hand of its own hides the pointer. */
    pointer?: Pointer;
    /** Puts back what outlives a card, such as a saved draft, before both cards start afresh. */
    before?: () => void;
    /** Hears that the demo is over: `kept` when the cards stay as it left them, and not when they start afresh. */
    after?: (kept: boolean) => void;
    /** Whether the demo starts by itself when the page opens. Not where it would hide something the visitor came back to. */
    auto?: boolean;
    /** Names the group of settings for a screen reader, such as "Both lists". */
    label?: string;
    /** Settings that apply to both cards. */
    children?: Snippet;
  }

  let { play, pointer = 'any', before, after, auto = true, label = 'Both cards', children }: Props = $props();

  /** Holds 'off' once the visitor has stopped a demo that started by itself. */
  const AUTO_KEY = 'dg-demo-auto';
  /** Time to see both cards before the demo starts by itself, in ms. */
  const LOOK = 500;
  /** Time to read how a side ended, in ms. Side by side, the Without card stays in view while the hand goes on,
      and a longer stop looks like the end. Stacked, the page scrolls away from it. */
  const READ = { beside: 600, stacked: 900, last: 1200 };

  let trayEl: HTMLDivElement | undefined = $state();
  let overlayEl: HTMLDivElement | undefined = $state();
  let playing = $state<Side | null>(null);
  let note = $state('');
  /** The switch for demos that start by themselves. It is there only once they are off, and until the page changes. */
  let autoplay = $state<'on' | 'off' | null>(null);
  const drawing: Drawing = $state({ x: 0, y: 0, shown: false, down: false, touch: false, key: '', file: '' });

  /** What started a demo. */
  type By = 'press' | 'key' | 'itself';
  let run: { hand?: Hand; abort: AbortController; by: By } | null = null;
  /** Nothing has touched the cards since this page opened, so the first auto-play needs no rebuild. */
  let fresh = true;
  /** What the button said when it was pressed. The demo can end by itself before the press is let go. */
  let pressed: 'play' | 'stop' | null = null;

  /** The hand is fetched when someone is about to use it, so a card's page does not wait for it. */
  const fetchHand = () => import('../lib/hand');

  const pair = () => trayEl?.parentElement?.querySelector<HTMLElement>('.pm-pair');
  const setEl = () => trayEl?.closest<HTMLElement>('.pm-set');
  const beside = () => {
    const [without, withCard] = pair()?.querySelectorAll(':scope > .pm-pair-card') ?? [];
    return without?.getBoundingClientRect().top === withCard?.getBoundingClientRect().top;
  };
  const button = () => trayEl?.querySelector<HTMLElement>('[data-pm-play]');

  async function settleSlide() {
    const moving = setEl()?.getAnimations().filter((a) => a.playState === 'running') ?? [];
    if (moving.length) await Promise.allSettled(moving.map((a) => a.finished));
  }

  function stop(kept: boolean) {
    if (!run) return;
    const { hand, abort, by } = run;
    run = null;
    abort.abort();
    playing = null;
    hushTactile(false);
    for (const [type, listen] of LISTENERS) window.removeEventListener(type, listen, true);
    hand?.end();
    overlayEl?.hidePopover();
    if (!kept) {
      before?.();
      runs.count += 1;
    }
    after?.(kept);
    return by;
  }

  /** A demo nobody pressed for leaves no focus in the cards, where the visitor's next key would press something. */
  function letGo() {
    const { activeElement } = document;
    if (activeElement instanceof HTMLElement && pair()?.contains(activeElement)) activeElement.blur();
  }

  /** The visitor goes on from where the demo is. */
  function handOver() {
    if (stop(true) === 'itself') letGo();
    note = 'Demo stopped. Your turn.';
  }

  /** The visitor wants it over. The cards start afresh, since a demo cut short can leave a dialog open or a clock running. */
  async function quit(withButton: boolean) {
    const by = stop(false);
    note = 'Demo stopped.';
    // Whoever stops a demo they did not ask for has no use for the next one either.
    if (withButton && by === 'itself') {
      setAutoplay('off');
      note = 'Demo stopped. The next cards wait for Play demo.';
    }
    await tick();
    if (by === 'itself') letGo();
    else if (by === 'key' || document.activeElement === document.body) button()?.focus({ preventScroll: true });
  }

  function onPlay(event: MouseEvent) {
    const meant = pressed;
    pressed = null;
    if (run) {
      void quit(true);
      return;
    }
    if (meant !== 'stop') void start(event.detail === 0 ? 'key' : 'press');
  }

  async function start(by: By) {
    if (!button()) return;
    const abort = new AbortController();
    run = { abort, by };
    // Sound without a press would come as a surprise, and most browsers block it.
    hushTactile(by === 'itself');
    for (const [type, listen] of LISTENERS) window.addEventListener(type, listen, { capture: true, passive: false });
    playing = 'without';
    try {
      const { Hand } = await fetchHand();
      if (abort.signal.aborted) return;
      const hand = new Hand(drawing, pointer, abort.signal);
      run.hand = hand;
      before?.();
      const cards = pair();
      const active = document.activeElement;
      if (cards?.querySelector('.pm-pair-card:hover') || (active instanceof Node && cards?.contains(active))) {
        fresh = false;
      }
      if (by !== 'itself' || !fresh) {
        runs.count += 1;
        await tick();
      }
      fresh = false;
      if (abort.signal.aborted) return;
      await settleSlide();
      if (abort.signal.aborted) return;
      const box = button()?.getBoundingClientRect();
      if (!box) return;
      overlayEl?.showPopover();
      for (const side of ['without', 'with'] as const) {
        const root = pair()?.querySelector<HTMLElement>(`:scope > .pm-${side} .pm-window`);
        if (!root) throw new Error(`The demo has no ${side} card`);
        playing = side;
        note = side === 'with' ? 'Playing the With card.' : by === 'itself' ? 'The demo plays by itself. Escape stops it.' : 'Playing the Without card.';
        await hand.start(side, root, side === 'without' ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : undefined);
        await play(hand);
        await hand.rest(side === 'with' ? READ.last : beside() ? READ.beside : READ.stacked);
      }
      stop(true);
      note = 'Demo finished.';
      // The demo moved focus into the With card, where the next Enter would press something.
      if (by === 'key') button()?.focus({ preventScroll: true });
      else if (by === 'itself') letGo();
    } catch (error) {
      if (abort.signal.aborted) return;
      const gone = run?.hand?.leftBehind;
      stop(true);
      note = 'Demo stopped.';
      if (!gone) console.error(error);
    }
  }

  // ---------- Starting by itself ----------

  function savedOff(): boolean {
    try {
      return localStorage.getItem(AUTO_KEY) === 'off';
    } catch {
      return false;
    }
  }

  function setAutoplay(to: 'on' | 'off') {
    autoplay = to;
    try {
      if (to === 'off') localStorage.setItem(AUTO_KEY, 'off');
      else localStorage.removeItem(AUTO_KEY);
    } catch {
      // Storage can be blocked, and then the choice lasts for this card.
    }
  }

  /** Starts once the cards lie still and the tab is in view, unless the visitor has already begun something. */
  async function startItself(signal: AbortSignal) {
    await whenLanded();
    if (signal.aborted) return;
    void fetchHand();
    const cards = [...(pair()?.querySelectorAll(':scope > .pm-pair-card') ?? [])];
    await Promise.allSettled([...cards, ...(setEl() ? [setEl()!] : [])].flatMap((el) => el.getAnimations()).map((dealt) => dealt.finished));
    do {
      if (document.hidden) await new Promise((done) => document.addEventListener('visibilitychange', done, { once: true, signal }));
      await new Promise((done) => setTimeout(done, LOOK));
      if (signal.aborted || run) return;
    } while (document.hidden);
    void start('itself');
  }

  onMount(() => {
    // Chips that fold to an icon on a phone keep a tooltip alongside their text label.
    for (const chip of trayEl?.querySelectorAll<HTMLElement>(':scope > .pm-chip:not([title]), form > .pm-chip:not([title])') ?? []) {
      const text = chip.textContent?.replace(/\s+/g, ' ').trim();
      if (text) chip.title = text;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (savedOff()) {
      autoplay = 'off';
      return;
    }
    if (!auto) return;
    const waiting = new AbortController();
    const { signal } = waiting;
    const begun = (event: Event) => {
      if (!event.isTrusted || isModifier(event)) return;
      fresh = false;
      waiting.abort();
    };
    const touched = (event: Event) => {
      if (!event.isTrusted || !(event.target instanceof Node) || !pair()?.contains(event.target)) return;
      fresh = false;
    };
    for (const type of ['pointerdown', 'keydown', 'wheel', 'dragenter']) {
      window.addEventListener(type, begun, { capture: true, passive: true, signal });
    }
    for (const type of ['pointerover', 'pointermove', 'focusin', 'keydown']) {
      window.addEventListener(type, touched, { capture: true, passive: true, signal });
    }
    void startItself(signal);
    return () => waiting.abort();
  });

  // ---------- The visitor's own hand ----------

  /** On its own it does nothing yet, and is often the start of leaving the tab. */
  const isModifier = (event: Event) => event instanceof KeyboardEvent && ['Shift', 'Control', 'Alt', 'Meta'].includes(event.key);

  /** Whether the visitor's own event would reach what the demo is using. */
  const onCards = (event: Event): boolean =>
    event.isTrusted && event.target instanceof Element && event.target.closest('.pm-pair .pm-window') !== null;

  /** The cards are taken, so the way to have them back shows itself. */
  function nudge() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    button()?.animate({ transform: ['scale(1)', 'scale(1.08)', 'scale(1)'] }, { duration: 260, easing: 'ease-out' });
  }

  /** While the hand has the cards, the visitor's presses do nothing to them. */
  function onPress(event: Event) {
    if (!event.isTrusted || !(event.target instanceof Element) || button()?.contains(event.target)) return;
    if (event.type === 'pointerdown' && event instanceof PointerEvent) {
      const box = button()?.getBoundingClientRect();
      const { clientX: x, clientY: y } = event;
      if (box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) {
        // A dialog in the card covers the button, and the press was still for the button.
        pressed = 'stop';
        void quit(true);
        return;
      }
    }
    if (onCards(event)) {
      event.stopImmediatePropagation();
      if (event.type === 'mousedown' || event.type === 'click') event.preventDefault();
      if (event.type === 'click') nudge();
    } else if (event.type === 'mousedown' && !event.target.closest('a, button, input, select, textarea, label')) {
      // A press on the bare mat would take the focus from the field the demo is typing in.
      event.preventDefault();
    }
  }

  /** The page scrolls as ever. What scrolls inside a card is the demo's. */
  function onScroll(event: Event) {
    if (!onCards(event) || !(event.target instanceof Element)) return;
    event.stopImmediatePropagation();
    if (!event.cancelable) return;
    if (event.type === 'touchstart') {
      if (event.target.matches('input[type="range"]')) event.preventDefault();
      return;
    }
    for (let el: Element | null = event.target; el && !el.matches('.pm-window'); el = el.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(el);
      const down = /auto|scroll/.test(overflowY) && el.scrollHeight - el.clientHeight > 1;
      const across = /auto|scroll/.test(overflowX) && el.scrollWidth - el.clientWidth > 1;
      if (down || across) {
        event.preventDefault();
        return;
      }
    }
  }

  /** Runs on the button itself. A key held down is one press, and not one for each repeat. */
  function onButtonDown(event: PointerEvent | KeyboardEvent) {
    if (event instanceof KeyboardEvent && event.key !== 'Enter' && event.key !== ' ') return;
    if (event instanceof KeyboardEvent && event.repeat) event.preventDefault();
    else pressed = run ? 'stop' : 'play';
  }

  /** The press left the button, so it will not click it. A finger leaves after every tap, before its click. */
  function onButtonLeave(event: PointerEvent) {
    if (event.type === 'pointercancel' || event.pointerType === 'mouse') pressed = null;
  }

  function onKey(event: Event) {
    if (!event.isTrusted || !(event instanceof KeyboardEvent) || isModifier(event)) return;
    if (event.key === 'Escape') {
      event.stopImmediatePropagation();
      void quit(false);
    } else if (onCards(event)) {
      // The demo put the focus here, and the key was meant for the page. Tab is how a keyboard steps in.
      event.stopImmediatePropagation();
      if (event.key === 'Tab') handOver();
      else if (!event.ctrlKey && !event.metaKey && !event.altKey && !/^F\d/.test(event.key)) event.preventDefault();
    }
  }

  /** A mouse over the cards would open and close what the hand is using. */
  function onHover(event: Event) {
    if (event.isTrusted && event.target instanceof Node && pair()?.contains(event.target)) event.stopImmediatePropagation();
  }

  /** A real file over the page is on its way into a card. */
  const onDrop = (event: Event) => event.isTrusted && handOver();
  const onHide = () => document.hidden && handOver();
  /** On the way to another page. Scrolling on would move that page too. */
  const onAway = () => handOver();
  /** If the pair begins sliding aside for Notes mid-demo, stop before the hand aims at old coordinates. */
  const onSlide = (event: Event) => {
    if (event instanceof TransitionEvent && event.propertyName === 'transform' && event.target === setEl()) handOver();
  };

  const HOVERS = ['move', 'over', 'out', 'enter', 'leave'].flatMap((name) => [`pointer${name}`, `mouse${name}`]);
  const PRESSES = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick'];
  const SCROLLS = ['wheel', 'touchstart', 'touchmove', 'touchend'];
  const LISTENERS: [string, (event: Event) => void][] = [
    ...PRESSES.map((name): [string, (event: Event) => void] => [name, onPress]),
    ...SCROLLS.map((name): [string, (event: Event) => void] => [name, onScroll]),
    ['dragenter', onDrop],
    ['keydown', onKey],
    ['visibilitychange', onHide],
    ['astro:before-preparation', onAway],
    ['transitionstart', onSlide],
    ...HOVERS.map((name): [string, (event: Event) => void] => [name, onHover]),
  ];

  // A dialog the demo opens goes above the overlay, so the overlay is raised again when the pointer presses.
  $effect(() => {
    if (drawing.down || !drawing.shown || !overlayEl?.matches(':popover-open')) return;
    overlayEl.hidePopover();
    overlayEl.showPopover();
  });

  onDestroy(() => stop(true));
</script>

<!-- Over the pair on every card: the button that plays the demo, then the settings for both cards. -->
<div class="pm-tray" role="group" aria-label={label} data-pm-scroll="x" bind:this={trayEl}>
  <button type="button" class="pm-chip pm-play" data-pm-play data-state={playing ?? 'idle'} title={playing ? 'Stop demo' : 'Play demo'} onpointerenter={fetchHand} onfocus={fetchHand} onpointerdown={onButtonDown} onkeydown={onButtonDown} onpointerleave={onButtonLeave} onpointercancel={onButtonLeave} onclick={onPlay}>
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d={playing ? 'M4.5 4.5h7v7h-7Z' : 'M5 3.2v9.6L12.8 8Z'} />
    </svg>
    <span class="pm-play-name">
      <span class:is-off={playing}>Play demo</span>
      <span class:is-off={!playing}>Stop demo</span>
    </span>
  </button>
  {@render children?.()}
  {#if autoplay}
    <button type="button" class="pm-chip pm-autoplay" aria-pressed={autoplay === 'on'} onclick={() => setAutoplay(autoplay === 'on' ? 'off' : 'on')}>
      <span>Autoplay</span>
      <span class="pm-led" aria-hidden="true"></span>
    </button>
  {/if}
  <p class="vh" role="status">{note}</p>
</div>
<div class="pm-tray-gap" aria-hidden="true"></div>

<div class="pm-hand" popover="manual" aria-hidden="true" bind:this={overlayEl}>
  <div
    class="pm-hand-at"
    class:is-shown={drawing.shown && pointer !== 'drawn'}
    class:is-down={drawing.down}
    class:is-touch={drawing.touch}
    style:transform={`translate3d(${drawing.x}px, ${drawing.y}px, 0)`}
  >
    {#if drawing.touch}
      <i class="pm-hand-finger"></i>
    {:else}
      <svg class="pm-hand-arrow" viewBox="0 0 24 24"><path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z" /></svg>
    {/if}
    {#if drawing.key}
      <kbd class="pm-hand-key">{drawing.key}</kbd>
    {/if}
    {#if drawing.file}
      <span class="pm-hand-file">
        <svg viewBox="0 0 16 16"><path d="M4 1.75h5.5L12.5 4.75v9.5H4ZM9.5 1.75v3h3M6.25 8.25h4M6.25 10.75h2.75" /></svg>
        {drawing.file}
      </span>
    {/if}
  </div>
</div>
