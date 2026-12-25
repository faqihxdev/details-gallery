<script lang="ts">
  import { onDestroy, tick, type Snippet } from 'svelte';
  import { runs } from '../lib/demo-runs.svelte';
  import type { Drawing, Hand, Play, Pointer, Side } from '../lib/hand';

  interface Props {
    /** The demo, played on the Without card and then on the With card. */
    play: Play;
    /** What plays it. A card about hovering names the mouse, one about a phone names the finger, and one with a hand of its own hides the pointer. */
    pointer?: Pointer;
    /** Puts back what outlives a card, such as a saved draft, before both cards start afresh. */
    before?: () => void;
    /** Hears that the demo is over: `kept` when the cards stay as it left them, and not when they start afresh. */
    after?: (kept: boolean) => void;
    /** Names the group of settings for a screen reader, such as "Both lists". */
    label?: string;
    /** Settings that apply to both cards. */
    children?: Snippet;
  }

  let { play, pointer = 'any', before, after, label = 'Both cards', children }: Props = $props();

  /** How far the visitor's mouse goes over a card before it takes over, in px. The button is right over
      the cards, so less than this is often a hand that only moved on after the press. */
  const TAKEOVER = 120;
  /** Time to read how a side ended, in ms. Side by side, the Without card stays in view while the hand goes on,
      and a longer stop looks like the end. Stacked, the page scrolls away from it. */
  const READ = { beside: 600, stacked: 900, last: 1200 };

  let trayEl: HTMLDivElement | undefined = $state();
  let overlayEl: HTMLDivElement | undefined = $state();
  let playing = $state<Side | null>(null);
  let note = $state('');
  const drawing: Drawing = $state({ x: 0, y: 0, shown: false, down: false, touch: false, key: '', file: '' });

  let run: { hand?: Hand; abort: AbortController; byKey: boolean } | null = null;
  /** What the button said when it was pressed. The demo can end by itself before the press is let go. */
  let pressed: 'play' | 'stop' | null = null;

  /** The hand is fetched when someone is about to use it, so a card's page does not wait for it. */
  const fetchHand = () => import('../lib/hand');

  const pair = () => trayEl?.parentElement?.querySelector<HTMLElement>('.pm-pair');
  const beside = () => {
    const [without, withCard] = pair()?.querySelectorAll(':scope > .pm-pair-card') ?? [];
    return without?.getBoundingClientRect().top === withCard?.getBoundingClientRect().top;
  };
  const button = () => trayEl?.querySelector<HTMLElement>('[data-pm-play]');

  function stop(kept: boolean, visitor?: PointerEvent) {
    if (!run) return;
    const { hand, abort, byKey } = run;
    run = null;
    abort.abort();
    playing = null;
    for (const [type, listen] of LISTENERS) window.removeEventListener(type, listen, true);
    hand?.end(visitor);
    overlayEl?.hidePopover();
    if (!kept) {
      before?.();
      runs.count += 1;
    }
    after?.(kept);
    return byKey;
  }

  /** The visitor goes on from where the demo is. */
  function handOver(visitor?: PointerEvent) {
    stop(true, visitor);
    note = 'Demo stopped. Your turn.';
  }

  /** The visitor wants it over. The cards start afresh, since a demo cut short can leave a dialog open or a clock running. */
  async function quit() {
    const byKey = stop(false);
    note = 'Demo stopped.';
    await tick();
    if (byKey || document.activeElement === document.body) button()?.focus({ preventScroll: true });
  }

  async function start(event: MouseEvent) {
    const meant = pressed;
    pressed = null;
    if (run) {
      void quit();
      return;
    }
    if (meant === 'stop') return;
    const abort = new AbortController();
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    run = { abort, byKey: event.detail === 0 };
    travelled = 0;
    for (const [type, listen] of LISTENERS) window.addEventListener(type, listen, { capture: true, passive: true });
    playing = 'without';
    try {
      const { Hand } = await fetchHand();
      if (abort.signal.aborted) return;
      const hand = new Hand(drawing, pointer, abort.signal);
      run.hand = hand;
      before?.();
      runs.count += 1;
      await tick();
      if (abort.signal.aborted) return;
      overlayEl?.showPopover();
      for (const side of ['without', 'with'] as const) {
        const root = pair()?.querySelector<HTMLElement>(`:scope > .pm-${side} .pm-window`);
        if (!root) throw new Error(`The demo has no ${side} card`);
        playing = side;
        note = side === 'without' ? 'Playing the Without card.' : 'Playing the With card.';
        await hand.start(side, root, side === 'without' ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : undefined);
        await play(hand);
        await hand.rest(side === 'with' ? READ.last : beside() ? READ.beside : READ.stacked);
      }
      const byKey = stop(true);
      note = 'Demo finished.';
      // The demo moved focus into the With card, where the next Enter would press something.
      if (byKey) button()?.focus({ preventScroll: true });
    } catch (error) {
      if (abort.signal.aborted) return;
      stop(true);
      note = 'Demo stopped.';
      console.error(error);
    }
  }

  // ---------- The visitor's own hand ----------

  let travelled = 0;
  let last: PointerEvent | null = null;

  const onButton = (event: Event) => event.target instanceof Node && button()?.contains(event.target);

  function onPress(event: Event) {
    if (!event.isTrusted) return;
    if (event.type !== 'pointerdown' || !(event instanceof PointerEvent)) {
      handOver();
      return;
    }
    if (onButton(event)) return;
    const box = button()?.getBoundingClientRect();
    const { clientX: x, clientY: y } = event;
    if (box && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom) {
      // A dialog in the card covers the button, and the press was still for the button.
      pressed = 'stop';
      void quit();
    } else handOver(event);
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
    if (!event.isTrusted || !(event instanceof KeyboardEvent)) return;
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
    if (onButton(event) && (event.key === 'Enter' || event.key === ' ')) return;
    if (event.key === 'Escape') {
      event.stopImmediatePropagation();
      void quit();
    } else handOver();
  }

  /** The visitor's mouse is kept from the cards while the hand has them, until it plainly wants them. */
  function onHover(event: Event) {
    if (!event.isTrusted || !(event.target instanceof Node) || !pair()?.contains(event.target)) return;
    event.stopImmediatePropagation();
    if (event.type !== 'pointermove' || !(event instanceof PointerEvent)) return;
    if (!(event.target instanceof Element) || !event.target.closest('.pm-pair-card')) return;
    if (last && event.timeStamp - last.timeStamp < 400) travelled += Math.hypot(event.clientX - last.clientX, event.clientY - last.clientY);
    else travelled = 0;
    last = event;
    if (travelled > TAKEOVER) handOver(event);
  }

  const onHide = () => document.hidden && handOver();

  const HOVERS = ['move', 'over', 'out', 'enter', 'leave'].flatMap((name) => [`pointer${name}`, `mouse${name}`]);
  const LISTENERS: [string, (event: Event) => void][] = [
    ['pointerdown', onPress],
    ['wheel', onPress],
    ['dragenter', onPress],
    ['keydown', onKey],
    ['visibilitychange', onHide],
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
<div class="pm-tray" role="group" aria-label={label} bind:this={trayEl}>
  <button type="button" class="pm-chip pm-play" data-pm-play data-state={playing ?? 'idle'} onpointerenter={fetchHand} onfocus={fetchHand} onpointerdown={onButtonDown} onkeydown={onButtonDown} onpointerleave={onButtonLeave} onpointercancel={onButtonLeave} onclick={start}>
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d={playing ? 'M4.5 4.5h7v7h-7Z' : 'M5 3.2v9.6L12.8 8Z'} />
    </svg>
    <span class="pm-play-name">
      <span class:is-off={playing}>Play demo</span>
      <span class:is-off={!playing}>Stop demo</span>
    </span>
  </button>
  {@render children?.()}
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
