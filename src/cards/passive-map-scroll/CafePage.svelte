<script lang="ts">
  import { onMount } from 'svelte';
  import { playTactile } from '../../lib/tactile-audio';
  import {
    CAFE,
    CITY,
    HOME,
    HOURS,
    HOUSES,
    LABELS,
    MAIN_ROADS,
    NOTCH,
    PARKS,
    RIVER,
    RUN,
    SEA,
    STREETS,
    ZOOM,
    labelShows,
    scaleOf,
    showZoom,
  } from './city';

  interface Props {
    /** greedy: the map takes every wheel and finger. passive: it waits for Ctrl, ⌘ or a second finger. */
    mode: 'greedy' | 'passive';
    showState?: boolean;
    /** Called when the visitor scrolls or presses in the window while the tray is running. */
    ontakeover?: () => void;
  }

  type Act = 'wheel' | 'zoom' | 'finger' | 'fingers';
  type Note = { text: string; tone?: 'hit' | 'miss' };
  /** One scroll or drag over the map, with the page and the zoom as measured at either end. */
  type Gesture = { act: Act; page: [number, number]; zoom: [number, number] };
  type Grip = { fingers: number; x: number; y: number; spread: number };

  let { mode, showState = false, ontakeover }: Props = $props();

  const greedy = $derived(mode === 'greedy');

  /** A gesture is over once nothing has moved for this long. */
  const REST_MS = 700;
  const NUDGE_MS = 1500;
  const KEY_STEP = 60;

  let frameEl: HTMLDivElement | undefined = $state();
  let scrollEl: HTMLDivElement | undefined = $state();
  let mapEl: HTMLDivElement | undefined = $state();
  let viewEl: HTMLDivElement | undefined = $state();

  let view = $state({ ...HOME });
  let page = $state(0);
  let gesture = $state<Gesture | null>(null);
  let active = $state(false);
  let outcome = $state<Note | null>(null);
  let nudge = $state<'wheel' | 'finger' | null>(null);
  /** A finger or a held pointer moves the map with it, so the map does not glide behind. */
  let held = $state(false);
  let touch = $state(false);
  let isMac = $state(false);
  let said = $state('');
  let ghost = $state<{ x: number; y: number; lift: number; turns: number } | null>(null);

  let restTimer = 0;
  let nudgeTimer = 0;
  let sayTimer = 0;
  let stale = false;
  let runFrom: { page: number; zoom: number } | null = null;
  /** Where the tray has sent the page, so a notch adds to one still gliding. */
  let target = 0;

  const scale = $derived(scaleOf(view.zoom));
  const key = $derived(isMac ? '⌘' : 'Ctrl');
  const moving = $derived(active ? gesture?.act : undefined);

  const place = (x: number, y: number) =>
    `transform:translate(${((x - view.x) * scale).toFixed(2)}px,${((y - view.y) * scale).toFixed(2)}px)`;

  const zoomWords = (from: number, to: number) =>
    showZoom(from) === showZoom(to)
      ? `stayed at zoom ${showZoom(to)}${to === ZOOM.min || to === ZOOM.max ? ', as far as it goes' : ''}`
      : `zoomed ${to < from ? 'out' : 'in'} from ${showZoom(from)} to ${showZoom(to)}`;

  /** Whether the café's pin has left the map, which is what a drag does to it that a zoom does not. */
  function lostCafe(): boolean {
    if (!mapEl) return false;
    const x = Math.abs(CAFE.x - view.x) * scale;
    const y = Math.abs(CAFE.y - view.y) * scale;
    return x > mapEl.clientWidth / 2 || y > mapEl.clientHeight / 2;
  }

  const slideWords = () => (lostCafe() ? 'moved until the café was out of view' : 'moved');

  const pageWords = (from: number, to: number) =>
    from === to ? 'the page did not move' : `the page moved ${Math.abs(to - from)} px`;

  function describe({ act, page: [p0, p1], zoom: [z0, z1] }: Gesture): Note | null {
    if (greedy) {
      switch (act) {
        case 'wheel':
          return { text: `The map took the scroll: it ${zoomWords(z0, z1)}, and ${pageWords(p0, p1)}.`, tone: 'miss' };
        case 'finger':
          return { text: `The map took the swipe: it ${slideWords()}, and ${pageWords(p0, p1)}.`, tone: 'miss' };
        case 'zoom':
          return { text: `The map ${zoomWords(z0, z1)}. It takes the wheel without ${key} too.` };
        case 'fingers':
          return { text: 'Two fingers moved the map, as one finger does too.' };
      }
    }
    switch (act) {
      case 'wheel':
      case 'finger':
        return p0 === p1
          ? null
          : { text: `The page scrolled ${Math.abs(p1 - p0)} px, and the map stayed at zoom ${showZoom(z1)}.`, tone: 'hit' };
      case 'zoom':
        return { text: `The map ${zoomWords(z0, z1)}, and ${pageWords(p0, p1)}.`, tone: 'hit' };
      case 'fingers':
        return { text: `Two fingers moved the map, and ${pageWords(p0, p1)}.`, tone: 'hit' };
    }
  }

  const hint = $derived(outcome ?? (gesture ? describe(gesture) : null));

  const wheelNow = $derived.by(() => {
    if (moving === 'zoom') return `${key} or a pinch zooms the map`;
    if (moving === 'fingers') return 'Two fingers move the map';
    return touch ? 'One finger scrolls the page' : 'The wheel scrolls the page';
  });

  /** Empties the live region first, so the same words said twice are read out twice. */
  function say(text: string) {
    clearTimeout(sayTimer);
    said = '';
    if (text) sayTimer = window.setTimeout(() => (said = text), 60);
  }

  function rest() {
    clearTimeout(restTimer);
    if (!active) return;
    active = false;
    if (gesture && !runFrom) say(describe(gesture)?.text ?? '');
  }

  function stayActive() {
    active = true;
    clearTimeout(restTimer);
    restTimer = window.setTimeout(rest, REST_MS);
  }

  /** Notes what is over the map now. The same kind of gesture again adds to the last one. */
  function begin(act: Act) {
    outcome = null;
    if (!gesture || gesture.act !== act || stale) {
      gesture = { act, page: [page, page], zoom: [view.zoom, view.zoom] };
    }
    stale = false;
    stayActive();
  }

  function measure() {
    if (gesture) gesture = { ...gesture, page: [gesture.page[0], page], zoom: [gesture.zoom[0], view.zoom] };
  }

  function forget() {
    clearTimeout(restTimer);
    active = false;
    gesture = null;
    outcome = null;
  }

  function showNudge(kind: 'wheel' | 'finger') {
    nudge = kind;
    clearTimeout(nudgeTimer);
    nudgeTimer = window.setTimeout(() => (nudge = null), NUDGE_MS);
  }

  function hideNudge() {
    clearTimeout(nudgeTimer);
    nudge = null;
  }

  function look(x: number, y: number, zoom: number) {
    const s = scaleOf(zoom);
    const halfW = Math.min(CITY.width / 2, (mapEl?.clientWidth ?? 0) / 2 / s);
    const halfH = Math.min(CITY.height / 2, (mapEl?.clientHeight ?? 0) / 2 / s);
    view = {
      x: Math.min(CITY.width - halfW, Math.max(halfW, x)),
      y: Math.min(CITY.height - halfH, Math.max(halfH, y)),
      zoom,
    };
  }

  const pan = (dx: number, dy: number) => look(view.x - dx / scale, view.y - dy / scale, view.zoom);

  /** Zooms about a point on the screen, or about the middle, so what is under it stays under it. */
  function zoomTo(level: number, clientX?: number, clientY?: number) {
    const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, level));
    let dx = 0;
    let dy = 0;
    if (mapEl && clientX !== undefined && clientY !== undefined) {
      const box = mapEl.getBoundingClientRect();
      dx = clientX - box.left - box.width / 2;
      dy = clientY - box.top - box.height / 2;
    }
    const next = scaleOf(zoom);
    look(view.x + dx / scale - dx / next, view.y + dy / scale - dy / next, zoom);
  }

  /** The detail: without Ctrl or ⌘ the passive map leaves the wheel alone. A trackpad pinch arrives with ctrlKey set. */
  function onMapWheel(e: WheelEvent) {
    const asked = e.ctrlKey || e.metaKey;
    if (!greedy && !asked) {
      if (e.deltaY === 0) return;
      begin('wheel');
      showNudge('wheel');
      return;
    }
    // Once a scroll of the page is under way the browser no longer lets the map stop it.
    if (!e.cancelable) return;
    e.preventDefault();
    if (e.deltaY === 0) return;
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? NOTCH * 3 : 1;
    begin(asked ? 'zoom' : 'wheel');
    hideNudge();
    const before = view.zoom;
    zoomTo(before - (e.deltaY * unit) / NOTCH, e.clientX, e.clientY);
    measure();
    if (mapEl && Math.floor(before) !== Math.floor(view.zoom)) playTactile(mapEl, 'detent', 0.7);
  }

  function onPageWheel(e: WheelEvent) {
    // The mat scrolls its page when a wheel lands outside a scroll area it knows; this page
    // is one, so the wheel stays here.
    e.stopPropagation();
    if (e.isTrusted) ontakeover?.();
    if (!active || mapEl?.contains(e.target as Node)) return;
    if (!greedy && gesture?.act === 'wheel') stayActive();
    else rest();
  }

  function onScroll() {
    if (!scrollEl) return;
    page = Math.round(scrollEl.scrollTop);
    if (active) {
      measure();
      stayActive();
    } else {
      stale = true;
      if (greedy && gesture) outcome = { text: 'Away from the map, the page scrolls again.' };
    }
  }

  const gripOf = (touches: TouchList): Grip => {
    const [a, b = a] = touches;
    return {
      fingers: Math.min(2, touches.length),
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
      spread: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    };
  };

  function listen(el: HTMLElement, signal: AbortSignal) {
    let grip: Grip | null = null;
    let sawTwo = false;
    let startZoom = 0;
    let drag: { id: number; x: number; y: number } | null = null;

    const onTouch = (e: TouchEvent) => {
      const was = grip;
      grip = e.targetTouches.length ? gripOf(e.targetTouches) : null;
      held = grip !== null;
      if (!grip) {
        sawTwo = false;
        return;
      }
      if (grip.fingers === 2) sawTwo = true;
      const mine = greedy || grip.fingers === 2;
      if (mine && e.cancelable && (e.type === 'touchmove' || grip.fingers === 2)) e.preventDefault();
      if (e.type !== 'touchmove' || !was) return;
      if (!mine) {
        if (sawTwo) return;
        begin('finger');
        showNudge('finger');
        return;
      }
      if (was.fingers !== grip.fingers) return;
      hideNudge();
      begin(sawTwo ? 'fingers' : 'finger');
      pan(grip.x - was.x, grip.y - was.y);
      if (grip.fingers === 2 && was.spread > 0 && grip.spread > 0) {
        zoomTo(view.zoom + Math.log2(grip.spread / was.spread), grip.x, grip.y);
      }
      measure();
    };
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const) {
      el.addEventListener(type, onTouch, { passive: false, signal });
    }

    // Safari on a Mac sends a trackpad pinch as gesture events of its own, not as a wheel.
    const onPinch = (e: Event) => {
      e.preventDefault();
      if (grip) return;
      const { scale: ratio, clientX, clientY } = e as Event & { scale: number; clientX: number; clientY: number };
      if (e.type === 'gesturestart') startZoom = view.zoom;
      begin('zoom');
      zoomTo(startZoom + Math.log2(ratio), clientX, clientY);
      measure();
    };
    el.addEventListener('gesturestart', onPinch, { signal });
    el.addEventListener('gesturechange', onPinch, { signal });

    const drop = () => {
      drag = null;
      held = false;
    };
    el.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch' || e.button !== 0) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
        el.setPointerCapture(e.pointerId);
      },
      { signal },
    );
    el.addEventListener(
      'pointermove',
      (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        if (!held) forget();
        held = true;
        pan(e.clientX - drag.x, e.clientY - drag.y);
        drag = { id: drag.id, x: e.clientX, y: e.clientY };
      },
      { signal },
    );
    el.addEventListener('pointerup', drop, { signal });
    el.addEventListener('pointercancel', drop, { signal });
    el.addEventListener('keydown', onKeydown, { signal });
  }

  function press(by: number) {
    if (view.zoom === (by > 0 ? ZOOM.max : ZOOM.min)) return;
    forget();
    zoomTo(Math.round(view.zoom + by));
    say(`Zoom ${showZoom(view.zoom)}.`);
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const moves: Record<string, [number, number, string]> = {
      ArrowUp: [0, KEY_STEP, 'up'],
      ArrowDown: [0, -KEY_STEP, 'down'],
      ArrowLeft: [KEY_STEP, 0, 'left'],
      ArrowRight: [-KEY_STEP, 0, 'right'],
    };
    const move = moves[e.key];
    const zoomBy = e.key === '+' || e.key === '=' ? 1 : e.key === '-' || e.key === '_' ? -1 : 0;
    if (!move && !zoomBy) return;
    e.preventDefault();
    if (zoomBy) {
      press(zoomBy);
      return;
    }
    forget();
    pan(move[0], move[1]);
    say(`Map moved ${move[2]}.`);
  }

  onMount(() => {
    isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);
    const noHover = window.matchMedia('(hover: none)');
    touch = noHover.matches;
    const controller = new AbortController();
    const { signal } = controller;
    noHover.addEventListener('change', () => (touch = noHover.matches), { signal });
    if (viewEl) listen(viewEl, signal);
    // Only a listener that is not passive can keep the wheel from the page, or from the browser's own zoom.
    mapEl?.addEventListener('wheel', onMapWheel, { passive: false, signal });
    scrollEl?.addEventListener('wheel', onPageWheel, { passive: true, signal });
    // The page can scroll before its wheel event is heard, so the map's gesture ends as the pointer leaves it.
    mapEl?.addEventListener(
      'pointerleave',
      (e) => {
        if (greedy && e.pointerType !== 'touch') rest();
      },
      { signal },
    );
    for (const type of ['pointerdown', 'focusin', 'keydown'] as const) {
      frameEl?.addEventListener(type, () => ontakeover?.(), { passive: true, signal });
    }
    return () => {
      controller.abort();
      clearTimeout(restTimer);
      clearTimeout(nudgeTimer);
      clearTimeout(sayTimer);
    };
  });

  function glide(by: number) {
    if (!scrollEl) return;
    target = Math.min(scrollEl.scrollHeight - scrollEl.clientHeight, target + by);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollEl.scrollTo({ top: target, behavior: still ? 'auto' : 'smooth' });
  }

  /** The tray's pointer, or finger, comes to rest over the middle of the map. */
  export function point() {
    if (!frameEl || !mapEl) return;
    const frame = frameEl.getBoundingClientRect();
    const map = mapEl.getBoundingClientRect();
    ghost = {
      x: map.left - frame.left + map.width * 0.4,
      y: (Math.max(map.top, frame.top) + Math.min(map.bottom, frame.bottom)) / 2 - frame.top,
      lift: 0,
      turns: 0,
    };
    runFrom = { page, zoom: view.zoom };
  }

  const overMap = () => {
    if (!frameEl || !mapEl || !ghost) return false;
    const y = frameEl.getBoundingClientRect().top + ghost.y;
    const map = mapEl.getBoundingClientRect();
    return y >= map.top && y < map.bottom;
  };

  /** One notch of the wheel, down. The map gets a real wheel event, and the page moves unless the map stops it. */
  export function notch() {
    if (!ghost || !frameEl || !mapEl) return;
    ghost.turns += 1;
    const frame = frameEl.getBoundingClientRect();
    const wheel = new WheelEvent('wheel', {
      deltaY: NOTCH,
      clientX: frame.left + ghost.x,
      clientY: frame.top + ghost.y,
      bubbles: true,
      cancelable: true,
    });
    if (!overMap() || mapEl.dispatchEvent(wheel)) glide(NOTCH);
  }

  /** One finger swiping up over the map. */
  export function swipe() {
    if (!ghost) return;
    ghost.lift = RUN.swipe;
    if (!overMap()) {
      glide(RUN.swipe);
    } else if (greedy) {
      begin('finger');
      pan(0, -RUN.swipe);
      measure();
    } else {
      begin('finger');
      showNudge('finger');
      glide(RUN.swipe);
    }
  }

  /** The finger leaves the glass and comes back for the next swipe. */
  export function lift() {
    if (ghost) ghost.lift = 0;
  }

  export function finish() {
    if (!runFrom) return;
    const { page: from, zoom } = runFrom;
    const how = touch ? `${RUN.swipes} swipes up` : `${RUN.notches} notches down`;
    const map = view.zoom === zoom ? (greedy ? `the map ${slideWords()}` : 'the map stayed put') : `the map ${zoomWords(zoom, view.zoom)}`;
    release();
    outcome = greedy
      ? { text: `${how}: ${map}, and ${pageWords(from, page)}.`, tone: 'miss' }
      : { text: `${how}: ${pageWords(from, page)}, and ${map}.`, tone: 'hit' };
    say(outcome.text);
  }

  export function release() {
    clearTimeout(restTimer);
    active = false;
    ghost = null;
    runFrom = null;
  }

  export function reset() {
    release();
    forget();
    hideNudge();
    say('');
    view = { ...HOME };
    target = 0;
    stale = false;
    scrollEl?.scrollTo({ top: 0, behavior: 'auto' });
    page = 0;
  }
</script>

<div class="frame" bind:this={frameEl}>
  <div class="scroll" bind:this={scrollEl} onscroll={onScroll}>
    <div class="head">
      <p class="title">Quay Street Café</p>
      <p class="line">Coffee and toast by the ferry steps.</p>
    </div>

    <div class="map" class:is-greedy={greedy} class:is-held={held} bind:this={mapEl}>
      <div
        class="view"
        role="application"
        aria-label="Map, with a pin on Quay Street Café"
        aria-describedby={`pms-${mode}-keys`}
        tabindex="0"
        bind:this={viewEl}
      >
        <svg class="city" viewBox="0 0 1 1" aria-hidden="true">
          <g style={`transform:translate(${(-view.x * scale).toFixed(2)}px,${(-view.y * scale).toFixed(2)}px) scale(${scale.toFixed(4)})`}>
            <path class="street" d={STREETS} />
            <path class="house" d={HOUSES} />
            <path class="park" d={PARKS} />
            <path class="river" d={RIVER} />
            <path class="sea" d={SEA} />
            <path class="road-edge" d={MAIN_ROADS} />
            <path class="road" d={MAIN_ROADS} />
          </g>
        </svg>
        {#each LABELS as label (label.text)}
          <span class={['label', `is-${label.kind}`]} class:is-off={!labelShows(label, view.zoom)} style={place(label.x, label.y)} aria-hidden="true">
            <span>{label.text}</span>
          </span>
        {/each}
        <span class="pin" style={place(CAFE.x, CAFE.y)} aria-hidden="true">
          <svg viewBox="0 0 24 30">
            <path d="M12 29C7 22.4 2 17.4 2 11.6a10 10 0 0 1 20 0C22 17.4 17 22.4 12 29Z" />
            <circle cx="12" cy="11.6" r="3.8" />
          </svg>
        </span>
      </div>
      <p class="vh" id={`pms-${mode}-keys`}>Arrow keys move the map. Plus and minus zoom it.</p>
      <div class="zoom">
        <button type="button" class="ui-btn ui-btn-icon" aria-label="Zoom in" aria-disabled={view.zoom >= ZOOM.max} onclick={() => press(1)}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9" /></svg>
        </button>
        <button type="button" class="ui-btn ui-btn-icon" aria-label="Zoom out" aria-disabled={view.zoom <= ZOOM.min} onclick={() => press(-1)}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9" /></svg>
        </button>
      </div>
      {#if !greedy}
        <p class="nudge" class:is-on={nudge !== null} aria-hidden="true">
          {#if nudge === 'finger' || (nudge === null && touch)}
            Use two fingers to move the map
          {:else}
            <kbd>{key}</kbd> + scroll to zoom
          {/if}
        </p>
      {/if}
    </div>

    <div class="hours">
      <p class="title">Opening hours</p>
      <dl>
        {#each HOURS as [days, time] (days)}
          <div>
            <dt>{days}</dt>
            <dd>{time}</dd>
          </div>
        {/each}
      </dl>
    </div>
  </div>

  {#if ghost}
    <span class="ghost" class:is-finger={touch} style={`left:${ghost.x}px;top:${ghost.y}px;--lift:${-ghost.lift}px`} aria-hidden="true">
      {#if !touch}
        <svg class="arrow" viewBox="0 0 24 24"><path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z" /></svg>
        <svg class="mouse" viewBox="0 0 16 24">
          <rect x="1.5" y="1.5" width="13" height="21" rx="6.5" />
          {#key ghost.turns}
            <path class:is-turning={ghost.turns > 0} d="M8 6v4" />
          {/key}
        </svg>
      {/if}
    </span>
  {/if}
</div>
<p class="vh" role="status">{said}</p>

{#if !greedy}
  <div class="ui-meter" class:is-off={!showState}>
    <span class="ui-meter-dot" class:is-lit={active}></span>
    <span class="ui-meter-label meter-text">{wheelNow}</span>
  </div>
{:else}
  <div class="ui-meter-gap" aria-hidden="true"></div>
{/if}

<p class="ui-stats">
  <span class="ui-stat">
    Page scrolled
    <span class="ui-count wide" class:is-ok={!greedy && hint?.tone === 'hit' && page > 0}>{page} px</span>
  </span>
  <span class="ui-stat">
    Map zoom
    <span class="ui-count" class:is-error={greedy && hint?.tone === 'miss' && showZoom(view.zoom) !== showZoom(HOME.zoom)}>{showZoom(view.zoom)}</span>
  </span>
</p>

<p class="ui-hint" class:is-hit={hint?.tone === 'hit'} class:is-miss={hint?.tone === 'miss'}>
  {#if hint}
    {hint.text}
  {:else}
    <span class="ui-hint-pointer">Rest the pointer on the map, then scroll down to the opening hours.</span>
    <span class="ui-hint-touch">Swipe up from the map to reach the opening hours.</span>
  {/if}
</p>

<style>
  .frame {
    position: relative;
    display: flex;
    flex: 1 1 0;
    min-height: 236px;
    max-height: 300px;
    overflow: hidden;
    border-radius: var(--r-well);
    background: var(--ui-surface);
    box-shadow: 0 0 0 1px var(--ui-line);
  }

  .scroll {
    --thumb: color-mix(in srgb, var(--ui-ink) 28%, transparent);
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden auto;
    overscroll-behavior: contain;
  }

  /* A finger that reaches the end of this page carries on to the real one. */
  @media (hover: none) {
    .scroll {
      overscroll-behavior: auto;
    }
  }

  @supports not selector(::-webkit-scrollbar) {
    .scroll {
      scrollbar-width: thin;
      scrollbar-color: var(--thumb) transparent;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .scroll::-webkit-scrollbar {
      width: 10px;
    }

    .scroll::-webkit-scrollbar-thumb {
      border: 3px solid transparent;
      border-radius: var(--r-pill);
      background: var(--thumb) padding-box;
    }
  }

  .head,
  .hours {
    display: grid;
    gap: var(--s-1);
    padding: var(--s-3) 14px;
  }

  .title {
    font-weight: 600;
    letter-spacing: -0.014em;
  }

  .line {
    color: var(--ui-muted);
    font-size: var(--fs-small);
    line-height: 1.4;
  }

  .hours {
    padding-block: 14px;
  }

  .hours dl {
    margin: 0;
  }

  .hours dl div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
    min-height: 40px;
    font-size: var(--fs-small);
  }

  .hours dl div + div {
    border-top: 1px solid var(--ui-line);
  }

  .hours dt {
    color: var(--ui-muted);
  }

  .hours dd {
    margin: 0;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  /* ---------- The map ---------- */
  .map {
    --land: #f1efe9;
    --house: #e3dfd5;
    --park: #cfe6c4;
    --water: #b4d8ec;
    --water-ink: #2f6684;
    --road: #ffffff;
    --road-edge: #cfcabd;
    position: relative;
    height: 172px;
    overflow: hidden;
    border-block: 1px solid var(--ui-line);
    background: var(--land);
  }

  .is-greedy {
    --land: #e3e5e7;
    --house: #d3d7da;
    --park: #cad1cb;
    --water: #b9c4cc;
    --water-ink: #46535d;
    --road: #f5f6f7;
    --road-edge: #b9bfc4;
  }

  /* The detail, for a finger: one scrolls the page over the map, and two are the map's. */
  .view {
    position: absolute;
    inset: 0;
    touch-action: pan-x pan-y;
    cursor: grab;
    -webkit-user-select: none;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  .is-greedy .view {
    touch-action: none;
  }

  .is-held .view {
    cursor: grabbing;
  }

  /* The ring is drawn over the map, whose streets would cover an outline of its own. */
  .view:focus-visible {
    outline: none;
  }

  .view:focus-visible::after {
    content: "";
    position: absolute;
    inset: 2px;
    z-index: 1;
    border: 2px solid var(--ui-accent);
    border-radius: var(--r-chip);
    pointer-events: none;
  }

  /* One unit wide and centred, so a point on the map is placed from the middle whatever the width. */
  .city {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 1px;
    height: 1px;
    overflow: visible;
    pointer-events: none;
  }

  .city g,
  .label,
  .pin {
    transition: transform 180ms var(--ease-settle);
  }

  .is-held .city g,
  .is-held .label,
  .is-held .pin {
    transition: none;
  }

  .city path {
    fill: none;
  }

  .city .street {
    stroke: var(--road);
    stroke-width: 15;
  }

  .city .house {
    fill: var(--house);
  }

  .city .park {
    fill: var(--park);
    stroke: var(--park);
    stroke-width: 6;
    stroke-linejoin: round;
  }

  .city .river {
    stroke: var(--water);
    stroke-width: 90;
  }

  .city .sea {
    fill: var(--water);
  }

  .city .road-edge {
    stroke: var(--road-edge);
    stroke-width: 27;
  }

  .city .road {
    stroke: var(--road);
    stroke-width: 24;
  }

  .label,
  .pin {
    position: absolute;
    left: 50%;
    top: 50%;
    pointer-events: none;
  }

  .label span {
    position: absolute;
    transform: translate(-50%, -50%);
    color: var(--ui-muted);
    font-size: var(--fs-micro);
    font-weight: 500;
    line-height: 1;
    white-space: nowrap;
    transition: opacity var(--t-quick) ease;
  }

  .label.is-off span {
    opacity: 0;
  }

  .label.is-water span {
    color: var(--water-ink);
  }

  .label.is-district span {
    padding: 3px 6px;
    border-radius: var(--r-chip);
    background: var(--land);
    color: var(--ui-ink);
    font-weight: 600;
  }

  .pin svg {
    position: absolute;
    left: -14px;
    top: -34px;
    width: 28px;
    height: 35px;
    fill: var(--ui-accent);
    stroke: #ffffff;
    stroke-width: 1.6;
    overflow: visible;
  }

  .pin circle {
    fill: #ffffff;
    stroke: none;
  }

  .zoom {
    position: absolute;
    top: 10px;
    right: 10px;
    display: grid;
    gap: var(--s-3);
  }

  .zoom .ui-btn {
    touch-action: manipulation;
  }

  .zoom .ui-btn[aria-disabled="true"] {
    color: color-mix(in srgb, var(--ui-muted) 60%, var(--ui-surface));
    cursor: default;
  }

  .nudge {
    position: absolute;
    left: 50%;
    bottom: 10px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 30px;
    padding: 0 var(--s-3);
    border-radius: var(--r-pill);
    background: #17191c;
    color: #ffffff;
    font-size: var(--fs-label);
    font-weight: 500;
    white-space: nowrap;
    opacity: 0;
    transform: translate(-50%, 4px);
    pointer-events: none;
    transition:
      opacity 160ms ease,
      transform var(--t-settle) var(--ease-settle);
  }

  .nudge.is-on {
    opacity: 1;
    transform: translate(-50%, 0);
  }

  .nudge kbd {
    padding: 2px 5px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.2);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    line-height: 1.2;
  }

  /* ---------- The tray's pointer ---------- */
  .ghost {
    position: absolute;
    z-index: 1;
    pointer-events: none;
  }

  .ghost svg {
    position: absolute;
    filter: drop-shadow(0 1px 1.5px rgba(0, 0, 0, 0.28));
  }

  .arrow {
    left: -4px;
    top: -2px;
    width: 24px;
    height: 24px;
    fill: #111922;
    stroke: #ffffff;
    stroke-width: 1.8;
    stroke-linejoin: round;
  }

  .mouse {
    left: 22px;
    top: 6px;
    width: 18px;
    height: 27px;
    fill: #ffffff;
    stroke: #111922;
    stroke-width: 1.8;
    stroke-linecap: round;
  }

  .mouse .is-turning {
    animation: pms-turn 360ms var(--ease-settle);
  }

  @keyframes pms-turn {
    0% {
      transform: translateY(-2px);
    }

    45% {
      transform: translateY(5px);
    }
  }

  .ghost.is-finger {
    width: 40px;
    height: 40px;
    margin: -20px 0 0 -20px;
    border-radius: 50%;
    background: rgba(17, 25, 34, 0.32);
    box-shadow: 0 0 0 2px #ffffff;
    transform: translateY(var(--lift));
    transition: transform 420ms var(--ease-settle);
  }

  /* A sentence, so it wraps inside the window rather than running past it. */
  .meter-text {
    flex: 1 1 auto;
    min-width: 0;
  }

  /* Room for "192 px" from the start, so the line does not grow and wrap as the page scrolls. */
  .wide {
    min-width: 5.4em;
  }
</style>
