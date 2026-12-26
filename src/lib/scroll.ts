/**
 * Scrolling without scrollbars:
 * - Edge fades show that there is more content in a direction
 * - A thin indicator appears while scrolling and fades out when it stops;
 *   hovering the edge widens it, and it can be pressed or dragged
 * - On a framed mat (see mat.css) keys and the wheel reach the content from anywhere,
 *   and the scroll position is restored on back and forward
 */

const IDLE_MS = 900;
const MIN_THUMB = 28;
const TRACK_INSET = 6;
/** An edge fades in over this many pixels of scrolling, so it is never behind what it covers. */
const FADE_PX = 24;
const STORE_KEY = 'dg-scroll';

type Axis = 'x' | 'y';

interface ScrollWork {
  read: () => void;
  write: () => void;
}

interface Tracked extends ScrollWork {
  measure: () => void;
  refresh: () => void;
  destroy: () => void;
}

const pending = new Set<ScrollWork>();
let frame = 0;

/** The rails, fades and phone glare need the same layout. Measure all of them before any writes. */
export function scrollFrame(read: () => void, write: () => void) {
  const work = { read, write };
  const refresh = () => {
    pending.add(work);
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const batch = Array.from(pending);
      pending.clear();
      for (const item of batch) item.read();
      for (const item of batch) item.write();
    });
  };
  const cancel = () => {
    pending.delete(work);
    if (!pending.size && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  return { refresh, cancel };
}

let cleanup: (() => void) | null = null;
let tracked: Tracked[] = [];
let lastNavigation: string | null = null;
let listening = false;
/** The deck sets the height of its mat only after the scroll controls have mounted. */
export let savedDeckTop = 0;

function readStore(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(STORE_KEY) || '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, number>): void {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Storage can be unavailable (private mode); positions then last for the page only.
  }
}

const entryKey = () => `${(history.state as { index?: number } | null)?.index ?? 0}:${location.pathname}`;

function track(el: HTMLElement, axis: Axis, host: HTMLElement | null, signal: AbortSignal): Tracked {
  const isDocument = el === document.documentElement;
  const startVar = axis === 'y' ? '--fade-top' : '--fade-left';
  const endVar = axis === 'y' ? '--fade-bottom' : '--fade-right';
  // The fades are not inherited (see mat.css), so each is set on the element that draws it
  // and changing one restyles that element alone. The page's own fades are the two edges.
  const startEl = isDocument ? document.querySelector<HTMLElement>('.pm-edge-top') : el;
  const endEl = isDocument ? document.querySelector<HTMLElement>('.pm-edge-bottom') : el;
  let shownStart = '';
  let shownEnd = '';

  // The rail is the strip you can hover, press or drag; the thumb is what you see in it.
  let rail: HTMLElement | null = null;
  let thumb: HTMLElement | null = null;
  if (axis === 'y' && host) {
    rail = document.createElement('div');
    rail.className = isDocument ? 'pm-rail pm-rail-fixed' : 'pm-rail';
    rail.setAttribute('aria-hidden', 'true');
    rail.hidden = true;
    thumb = document.createElement('i');
    thumb.className = 'pm-thumb';
    rail.append(thumb);
    host.append(rail);
  }

  let idle = 0;
  let lastPos = -1;
  let max = 0;
  let travel = 0;
  let length = 0;
  let slide: Animation | undefined;
  let railHeight = 0;
  let railTop = -1;
  let railRight = -1;
  let dragFrom: { y: number; pos: number } | null = null;
  let boxDirty = true;
  let seen = { pos: 0, view: 0, full: 0, scrollable: false, top: 0, right: 0, under: 0 };

  const readBox = (
    pos = axis === 'y' ? el.scrollTop : el.scrollLeft,
    view = axis === 'y' ? el.clientHeight : el.clientWidth,
    full = axis === 'y' ? el.scrollHeight : el.scrollWidth,
  ) => {
    boxDirty = false;
    const style = isDocument ? null : getComputedStyle(el);
    const scrollable = full - view > 1 && (!style || style[axis === 'y' ? 'overflowY' : 'overflowX'] !== 'visible');
    let top = 0;
    let right = 0;
    let under = 0;
    // The track keeps clear of what stands over the content at either end: the bar above,
    // and the row of pills or sections a phone keeps at its foot (mat.css).
    if (rail && scrollable && isDocument) {
      const page = getComputedStyle(el);
      top = parseFloat(page.scrollPaddingTop) || 0;
      under = top + (parseFloat(page.scrollPaddingBottom) || 0);
    } else if (rail && scrollable && style && host) {
      const a = el.getBoundingClientRect();
      const b = host.getBoundingClientRect();
      under = (parseFloat(style.scrollPaddingTop) || 0) + (parseFloat(style.scrollPaddingBottom) || 0);
      top = a.top - b.top + (parseFloat(style.scrollPaddingTop) || 0);
      // The mat's own thumb is placed from the mat's edge (mat.css), however narrow what scrolls is.
      right = host.classList.contains('pm-mat') ? 0 : b.right - a.right;
    }
    // A thumb that keeps inside the mat's rim (mat.css) stops as far above its foot.
    // The variable can be a calc(), which only the thumb's own right resolves to pixels.
    if (rail && thumb && scrollable && getComputedStyle(rail).getPropertyValue('--thumb-in')) {
      under += parseFloat(getComputedStyle(thumb).right) || 0;
    }
    seen = { pos, view, full, scrollable, top, right, under };
  };

  const read = () => {
    const pos = axis === 'y' ? el.scrollTop : el.scrollLeft;
    const view = axis === 'y' ? el.clientHeight : el.clientWidth;
    const full = axis === 'y' ? el.scrollHeight : el.scrollWidth;
    if (boxDirty || view !== seen.view || full !== seen.full) {
      readBox(pos, view, full);
      return;
    }
    seen.pos = pos;
  };

  const write = () => {
    const { pos, view, full, scrollable, top, right, under } = seen;
    max = full - view;

    // Scaled screens can stop a fraction of a pixel short of the end.
    const fade = (beyond: number) => (scrollable ? Math.min(1, Math.max(0, (beyond - 1) / FADE_PX)).toFixed(2) : '0');
    const start = fade(pos);
    const end = fade(max - pos);
    if (start !== shownStart) {
      startEl?.style.setProperty(startVar, start);
      shownStart = start;
    }
    if (end !== shownEnd) {
      endEl?.style.setProperty(endVar, end);
      if (axis === 'y' && !isDocument) el.toggleAttribute('data-more-bottom', end !== '0');
      shownEnd = end;
    }

    if (!rail || !thumb) return;
    if (!scrollable) {
      rail.classList.remove('is-on');
      if (!rail.hidden) rail.hidden = true;
      lastPos = pos;
      return;
    }
    if (rail.hidden) rail.hidden = false;

    const trackLen = view - under - TRACK_INSET * 2;
    if (railHeight !== trackLen) {
      railHeight = trackLen;
      rail.style.height = `${trackLen.toFixed(1)}px`;
    }
    if (railTop !== top || railRight !== right) {
      railTop = top;
      railRight = right;
      rail.style.transform = `translate3d(${(-right).toFixed(1)}px, ${(top + TRACK_INSET).toFixed(1)}px, 0)`;
    }
    const size = Math.max(MIN_THUMB, (trackLen * view) / full);
    if (!slide || length !== size || travel !== trackLen - size) {
      length = size;
      travel = trackLen - length;
      thumb.style.height = `${length.toFixed(1)}px`;
      // Seeking a paused animation lets Chrome keep its layer list as the thumb moves.
      slide?.cancel();
      slide = thumb.animate({ transform: ['translateY(0)', `translateY(${travel}px)`] }, { duration: 1000, fill: 'both' });
      slide.pause();
    }
    slide.currentTime = (1000 * pos) / max;

    if (lastPos !== -1 && pos !== lastPos) {
      rail.classList.add('is-on');
      window.clearTimeout(idle);
      idle = window.setTimeout(() => rail?.classList.remove('is-on'), IDLE_MS);
    }
    lastPos = pos;
  };

  const { refresh, cancel } = scrollFrame(read, write);
  const refreshBox = () => {
    boxDirty = true;
    refresh();
  };

  if (rail && thumb) {
    const railEl = rail;
    const thumbEl = thumb;
    const setPos = (value: number) => {
      el.scrollTop = Math.min(max, Math.max(0, value));
    };

    railEl.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0 || travel <= 0) return;
        e.preventDefault();
        if (e.target !== thumbEl) {
          // A press on the rail brings the thumb under the pointer, then carries on as a drag.
          const y = e.clientY - railEl.getBoundingClientRect().top - length / 2;
          setPos((y / travel) * max);
        }
        dragFrom = { y: e.clientY, pos: el.scrollTop };
        railEl.setPointerCapture(e.pointerId);
        railEl.classList.add('is-drag');
      },
      { signal },
    );
    railEl.addEventListener(
      'pointermove',
      (e) => {
        if (!dragFrom) return;
        setPos(dragFrom.pos + ((e.clientY - dragFrom.y) / travel) * max);
      },
      { signal },
    );
    const endDrag = () => {
      dragFrom = null;
      railEl.classList.remove('is-drag');
    };
    railEl.addEventListener('pointerup', endDrag, { signal });
    railEl.addEventListener('pointercancel', endDrag, { signal });
    railEl.addEventListener('lostpointercapture', endDrag, { signal });
  }

  (isDocument ? window : el).addEventListener('scroll', refresh, { passive: true, signal });
  // A card dealing in reaches past the content for a moment; measure again once it has settled.
  el.addEventListener('animationend', refreshBox, { passive: true, signal });
  const observer = new ResizeObserver(refreshBox);
  observer.observe(el);
  if (host && host !== el && host !== document.body) observer.observe(host);
  for (const child of Array.from(el.children)) observer.observe(child);
  window.addEventListener('resize', refreshBox, { passive: true, signal });

  return {
    read,
    write,
    measure: () => readBox(),
    refresh: refreshBox,
    destroy: () => {
      observer.disconnect();
      cancel();
      window.clearTimeout(idle);
      slide?.cancel();
      rail?.remove();
      startEl?.style.removeProperty(startVar);
      endEl?.style.removeProperty(endVar);
      if (axis === 'y' && !isDocument) el.removeAttribute('data-more-bottom');
    },
  };
}

/** Measures every edge and rail now. The deck calls it once its cards are placed, before they are first seen. */
export function measureScroll(): void {
  for (const item of tracked) item.measure();
  for (const item of tracked) item.write();
}

export function mountScroll(): void {
  unmountScroll();

  if (!listening) {
    listening = true;
    document.addEventListener('astro:before-preparation', (e) => {
      lastNavigation = (e as Event & { navigationType?: string }).navigationType ?? null;
    });
  }

  const controller = new AbortController();
  const { signal } = controller;

  const mat = document.querySelector<HTMLElement>('.pm-mat');
  const main = document.querySelector<HTMLElement>('.pm-scroll');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrolls = (el: HTMLElement) => getComputedStyle(el).overflowY !== 'visible';
  // A card page's pair is what scrolls on a phone (pair.css).
  const pair = main?.querySelector<HTMLElement>('.pm-pair-main .pm-pair');
  let isFramed = false;
  let isPairFramed = false;
  const readFramed = () => {
    isFramed = Boolean(main) && scrolls(main!);
    isPairFramed = Boolean(pair) && scrolls(pair!);
  };
  readFramed();
  window.addEventListener('resize', readFramed, { passive: true, signal });

  const bar = mat?.querySelector<HTMLElement>('.pm-bar');
  let barObserver: ResizeObserver | null = null;
  if (mat && bar) {
    // The stylesheet already knows the bar's usual heights, so this seldom has to write.
    const setBar = () => {
      const height = `${bar.offsetHeight}px`;
      if (getComputedStyle(mat).getPropertyValue('--bar-h').trim() !== height) {
        mat.style.setProperty('--bar-h', height);
        for (const item of tracked) item.refresh();
      }
    };
    barObserver = new ResizeObserver(setBar);
    barObserver.observe(bar);
    window.addEventListener('resize', setBar, { passive: true, signal });
    setBar();
  }

  tracked.push(track(document.documentElement, 'y', document.body, signal));
  // The pair's parent is Svelte's, so its rail goes on the mat.
  if (pair) tracked.push(track(pair, 'y', mat, signal));
  document.querySelectorAll<HTMLElement>('[data-pm-scroll]').forEach((el) => {
    const axis: Axis = el.dataset.pmScroll === 'x' ? 'x' : 'y';
    const host = el === main ? mat : el.parentElement;
    tracked.push(track(el, axis, host, signal));
  });
  const siteMenu = document.querySelector<HTMLElement>('.pm-bar-page .pm-site-menu:not([data-pm-scroll])');
  if (siteMenu) tracked.push(track(siteMenu, 'y', null, signal));
  if (!main?.querySelector('[data-pm-field]')) measureScroll();

  if (main) {
    // Remember where each history entry was scrolled to.
    const store = readStore();
    const path = location.pathname;
    const deck = main.querySelector('[data-pm-field]');
    let saveTimer = 0;
    const save = () => {
      window.clearTimeout(saveTimer);
      saveTimer = 0;
      writeStore(store);
    };
    const note = () => {
      // On the way back the address changes first, while this page may still be gliding.
      if (location.pathname !== path) return;
      store[entryKey()] = Math.round(isFramed ? main.scrollTop : window.scrollY);
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(save, 160);
    };
    main.addEventListener('scroll', note, { passive: true, signal });
    // Astro restores the place of a page that scrolls itself, but does so before the deck has a height.
    if (deck) window.addEventListener('scroll', note, { passive: true, signal });
    window.addEventListener('pagehide', save, { signal });
    signal.addEventListener('abort', () => {
      if (saveTimer) save();
    });

    const loadType = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
    const returning = lastNavigation === 'traverse' || (lastNavigation === null && loadType !== 'navigate');
    const saved = store[entryKey()];
    if (returning) {
      if (deck) savedDeckTop = saved ?? 0;
      else if (isFramed && saved) main.scrollTop = saved;
    } else {
      // A visit from outside starts the count of entries again, on a key that can be taken.
      if (saved !== undefined) {
        delete store[entryKey()];
        writeStore(store);
      }
      if (isFramed && location.hash.length > 1) {
        document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
      }
    }
    lastNavigation = null;

    /** What scrolls inside the mat, where the page itself does not. */
    const inside = () => (isFramed ? main : isPairFramed ? pair! : null);

    // The page itself does not scroll on a framed mat, so keys pressed with nothing focused
    // and the wheel over the bar would otherwise do nothing.
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
        const active = document.activeElement;
        if (active && active !== document.body && active !== main) return;
        const target = inside();
        if (!target || target.scrollHeight <= target.clientHeight) return;
        const page = target.clientHeight * 0.88;
        let top: number | null = null;
        let to: number | null = null;
        if (e.key === 'ArrowDown') top = 56;
        else if (e.key === 'ArrowUp') top = -56;
        else if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) top = page;
        else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) top = -page;
        else if (e.key === 'Home') to = 0;
        else if (e.key === 'End') to = target.scrollHeight;
        if (top === null && to === null) return;
        e.preventDefault();
        const behavior: ScrollBehavior = reduce.matches ? 'auto' : 'smooth';
        if (to !== null) target.scrollTo({ top: to, behavior });
        else target.scrollBy({ top: top!, behavior });
      },
      { signal },
    );

    // Browsers differ on whether a wheel over the bar or the rail scrolls the content behind
    // it. Step in only if the browser has not scrolled it, before the event or just after.
    let owed = 0;
    let owedTimer = 0;
    const known = new Map<HTMLElement, number>();
    const watch = (target: HTMLElement) => {
      if (known.has(target)) return;
      known.set(target, target.scrollTop);
      target.addEventListener('scroll', () => known.set(target, target.scrollTop), { passive: true, signal });
    };
    watch(main);
    if (pair) watch(pair);
    mat?.addEventListener(
      'wheel',
      (e) => {
        if (e.defaultPrevented || e.ctrlKey || !(e.target instanceof Element) || e.target.closest('[data-pm-scroll]')) return;
        const notes = e.target.closest('.pm-notes')?.querySelector<HTMLElement>('[data-pm-scroll]');
        const target = notes ?? inside();
        if (!target) return;
        watch(target);
        if (target.scrollTop !== known.get(target)) return;
        const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? target.clientHeight : 1;
        owed += e.deltaY * unit;
        if (owedTimer) return;
        const before = target.scrollTop;
        owedTimer = window.setTimeout(() => {
          owedTimer = 0;
          if (target.scrollTop === before) target.scrollTop = before + owed;
          owed = 0;
        }, 90);
      },
      { passive: true, signal },
    );
    signal.addEventListener('abort', () => window.clearTimeout(owedTimer));
  }

  cleanup = () => {
    controller.abort();
    barObserver?.disconnect();
    for (const item of tracked) item.destroy();
    tracked = [];
  };
}

export function unmountScroll(): void {
  savedDeckTop = 0;
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
}
