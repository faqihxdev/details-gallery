/**
 * Warm-up: fetches what a page needs before anyone opens it, so a card does not stall on
 * HTML, a stylesheet, a script or a font just as its flight should begin.
 *
 * - While the deck is idle: the shared stylesheet, component runtime, fonts and first card
 * - On touch devices without hover: the cards currently visible on screen once scrolling settles,
 *   kept in a bounded in-memory cache so navigation reuses the warm or in-flight HTML directly
 * - When the pointer comes to rest on a link, or the link is pressed, tapped or focused: its page,
 *   and for a card the page's own styles (plus scripts once the tap is sure)
 * - Once a card's pair has landed: the same for the next card
 *
 * Nothing is fetched for a visitor who has asked to save data, or has no connection.
 */

import { whenLanded } from './flight';

const CARD_PATH = '/details/';
const CARD_LINK = `a[href^="${CARD_PATH}"]`;
const FONTS = ['500 1em "Instrument Sans"', '400 1em "Instrument Sans"', '500 1em "IBM Plex Mono"'];

/** How long the pointer rests on a link before its page is fetched, and how far it may drift meanwhile. */
const REST_MS = 50;
const STILL_PX = 5;
/** A thumb naturally wobbles a few pixels during a tap without scrolling; keep the tap fetch alive inside this radius. */
const TOUCH_STILL_PX = 16;

/** How long a warmed page is reused in memory, and when an unsettled fetch counts as stalled. */
const PAGE_MS = 180_000;
const STALL_MS = 4000;
const MAX_PAGES = 16;
const VIEWPORT_CONCURRENCY = 2;
const VIEWPORT_LIMIT = 8;
const SCROLL_SETTLE_MS = 220;
const DEAL_RETRY_MS = 350;
const MAX_DEAL_RETRIES = 4;

interface WarmPage {
  html: string;
  mediaType: DOMParserSupportedType;
  redirected?: string;
}

interface PageEntry {
  at: number;
  settled: boolean;
  promise: Promise<WarmPage | null>;
  abort?: () => void;
}

/** When each asset was asked for. */
const asked = new Map<string, number>();
/** Warmed or in-flight same-origin HTML responses, shared with Astro's router. */
const pages = new Map<string, PageEntry>();
/** Active low-priority viewport warms that can be cancelled when scrolling starts. */
const backgroundCalls = new Map<string, AbortController>();

let parser: DOMParser | null = null;
let started = false;
let sharedDone = false;
let viewportObserver: IntersectionObserver | null = null;
const visibleSlots = new Set<HTMLElement>();
let viewportQueue: string[] = [];
let viewportActive = 0;
let settleTimer = 0;
let dealRetries = 0;
let pageEpoch = 0;

const mayFetch = (): boolean =>
  navigator.onLine && (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData !== true;

const isTouchOnly = (): boolean => window.matchMedia('(hover: none)').matches;

const whenIdle = (fn: () => void): void => {
  if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 4000 });
  else setTimeout(fn, 1500);
};

const isFresh = (at: number): boolean => performance.now() - at < PAGE_MS;

const isHere = (href: string): boolean => {
  const at = asked.get(href);
  return at !== undefined && (href.startsWith('/_astro/') || isFresh(at));
};

const hasFreshPage = (href: string): boolean => {
  const entry = pages.get(href);
  return entry !== undefined && isFresh(entry.at);
};

function prunePages(): void {
  const now = performance.now();
  for (const [href, entry] of pages) {
    if (now - entry.at >= PAGE_MS) pages.delete(href);
  }
  while (pages.size >= MAX_PAGES) {
    const oldest = pages.keys().next().value;
    if (!oldest) break;
    pages.delete(oldest);
  }
}

function preloadModule(href: string): void {
  if (isHere(href)) return;
  asked.set(href, performance.now());
  const link = document.createElement('link');
  link.rel = 'modulepreload';
  link.href = href;
  document.head.append(link);
}

function fetchAsset(href: string, signal?: AbortSignal, priority?: 'low'): Promise<void> {
  if (isHere(href)) return Promise.resolve();
  const at = performance.now();
  asked.set(href, at);
  const init: RequestInit & { priority?: 'low' } = {
    credentials: 'same-origin',
    signal,
    ...(priority ? { priority } : {}),
  };
  return fetch(href, init)
    .then((res) => (res.ok ? res.text() : Promise.reject(new Error('bad status'))))
    .then(
      () => {},
      () => {
        if (asked.get(href) === at) asked.delete(href);
      },
    );
}

function fetchPage(
  href: string,
  options: { signal?: AbortSignal; priority?: 'low'; abort?: () => void } = {},
): Promise<WarmPage | null> {
  const existing = pages.get(href);
  if (existing && isFresh(existing.at)) return existing.promise;

  prunePages();
  const at = performance.now();
  let call: AbortController | null = null;
  let signal = options.signal;
  let abort = options.abort;
  if (!signal) {
    call = new AbortController();
    signal = call.signal;
    abort = () => call?.abort();
  }
  const init: RequestInit & { priority?: 'low' } = {
    credentials: 'same-origin',
    signal,
    ...(options.priority ? { priority: options.priority } : {}),
  };

  const entry: PageEntry = {
    at,
    settled: false,
    abort,
    promise: Promise.resolve(null),
  };
  entry.promise = fetch(href, init)
    .then(async (res): Promise<WarmPage | null> => {
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type') ?? '';
      const mediaType = contentType.split(';', 1)[0]!.trim();
      if (mediaType !== 'text/html' && mediaType !== 'application/xhtml+xml') return null;
      const html = await res.text();
      return {
        html,
        mediaType,
        redirected: res.redirected ? res.url : undefined,
      };
    })
    .catch(() => null)
    .then((result) => {
      entry.settled = true;
      entry.abort = undefined;
      if (!result && pages.get(href) === entry) pages.delete(href);
      return result;
    });

  pages.set(href, entry);
  return entry.promise;
}

function warmFiles(element: HTMLElement | null, signal?: AbortSignal, priority?: 'low'): Promise<void>[] {
  const files = element?.dataset.warm;
  if (!files) return [];
  const waits: Promise<void>[] = [];
  for (const href of files.split(' ')) {
    if (href.endsWith('.css')) waits.push(fetchAsset(href, signal, priority));
    // A script cannot be called off, so it waits until it is sure to be wanted.
    else if (!signal) preloadModule(href);
  }
  return waits;
}

function warm(url: string, call?: AbortController): void {
  // User intent takes ownership of any in-flight background warm so scrolling does not cancel it.
  backgroundCalls.delete(url);
  const signal = call?.signal;
  void fetchPage(url, call ? { signal, abort: () => call.abort() } : undefined);
  if (!url.startsWith(CARD_PATH)) return;
  // A tap can beat the idle callback. Navigation still uses the new page's own links after a deploy.
  warmFiles(document.body, signal);
  warmFiles(document.querySelector(`a[href="${CSS.escape(url)}"]`), signal);
}

function warmShared(): void {
  if (sharedDone) return;
  const sample =
    document.querySelector<HTMLAnchorElement>(`[data-pm-field] .pm-slot[data-filtered="false"] ${CARD_LINK}`) ??
    document.querySelector<HTMLAnchorElement>(`[data-pm-field] ${CARD_LINK}`);
  if (!sample) return;
  sharedDone = true;
  warm(sample.pathname);
  for (const font of FONTS) void document.fonts?.load(font).catch(() => {});
}

function warmNext(): void {
  const next = document.querySelector<HTMLAnchorElement>('.pm-turn[rel="next"]');
  if (next) warm(next.pathname);
}

function cancelViewportWarm(): void {
  clearTimeout(settleTimer);
  settleTimer = 0;
  viewportQueue = [];
  for (const call of backgroundCalls.values()) call.abort();
  backgroundCalls.clear();
}

function teardownViewportWarm(): void {
  cancelViewportWarm();
  viewportObserver?.disconnect();
  viewportObserver = null;
  visibleSlots.clear();
}

function pumpViewport(): void {
  if (!mayFetch() || document.hidden) {
    cancelViewportWarm();
    return;
  }
  while (viewportActive < VIEWPORT_CONCURRENCY && viewportQueue.length > 0) {
    const href = viewportQueue.shift()!;
    if (hasFreshPage(href) || backgroundCalls.has(href)) continue;
    const call = new AbortController();
    backgroundCalls.set(href, call);
    viewportActive += 1;
    const cssWaits = href.startsWith(CARD_PATH)
      ? warmFiles(document.querySelector(`a[href="${CSS.escape(href)}"]`), call.signal, 'low')
      : [];
    const pageWait = fetchPage(href, { signal: call.signal, priority: 'low', abort: () => call.abort() });
    void Promise.all([pageWait, ...cssWaits]).finally(() => {
      if (backgroundCalls.get(href) === call) backgroundCalls.delete(href);
      viewportActive -= 1;
      pumpViewport();
    });
  }
}

function slotPath(slot: HTMLElement): string | null {
  if (slot.dataset.filtered === 'true') return null;
  const link = slot.querySelector<HTMLAnchorElement>('a[href^="/"]');
  const path = link?.pathname;
  return path && path !== window.location.pathname ? path : null;
}

function flushViewportWarm(): void {
  settleTimer = 0;
  if (!viewportObserver || !mayFetch() || document.hidden || !isTouchOnly()) return;
  if (!document.querySelector('[data-pm-field]')) return;
  const midY = window.innerHeight / 2;
  const candidates: { href: string; dist: number }[] = [];
  let hiddenByDeal = false;
  for (const slot of visibleSlots) {
    if (!slot.isConnected) {
      visibleSlots.delete(slot);
      continue;
    }
    const href = slotPath(slot);
    if (!href || hasFreshPage(href) || backgroundCalls.has(href)) continue;
    const rect = slot.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0 || rect.bottom <= 0 || rect.top >= window.innerHeight) continue;
    const card = slot.querySelector('.pm-card');
    if (card && !card.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
      hiddenByDeal = true;
      continue;
    }
    candidates.push({ href, dist: Math.abs((rect.top + rect.bottom) / 2 - midY) });
  }
  candidates.sort((a, b) => a.dist - b.dist);
  viewportQueue = candidates.slice(0, VIEWPORT_LIMIT).map((item) => item.href);
  pumpViewport();
  // On fast phones and tablets the first pass can run mid-deal while later cards are still at opacity 0.
  if (hiddenByDeal && dealRetries < MAX_DEAL_RETRIES) {
    dealRetries += 1;
    settleTimer = window.setTimeout(flushViewportWarm, DEAL_RETRY_MS);
  }
}

function scheduleViewportWarm(): void {
  if (!viewportObserver || !mayFetch() || document.hidden) return;
  dealRetries = 0;
  clearTimeout(settleTimer);
  settleTimer = window.setTimeout(flushViewportWarm, SCROLL_SETTLE_MS);
}

function setupViewportWarm(): void {
  teardownViewportWarm();
  if (!isTouchOnly()) return;
  const field = document.querySelector('[data-pm-field]');
  if (!field || !('IntersectionObserver' in window)) return;
  viewportObserver = new IntersectionObserver(
    (entries) => {
      let added = false;
      for (const entry of entries) {
        const slot = entry.target as HTMLElement;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.2) {
          if (!visibleSlots.has(slot)) added = true;
          visibleSlots.add(slot);
        } else {
          visibleSlots.delete(slot);
        }
      }
      if (added) scheduleViewportWarm();
    },
    { threshold: [0, 0.2] },
  );
  for (const slot of field.querySelectorAll<HTMLElement>('.pm-slot')) {
    viewportObserver.observe(slot);
  }
}

function raceAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T | null> {
  if (signal.aborted) return Promise.resolve(null);
  return new Promise<T | null>((resolve) => {
    const onAbort = () => resolve(null);
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      () => {
        signal.removeEventListener('abort', onAbort);
        resolve(null);
      },
    );
  });
}

async function preloadStyleLinks(doc: Document, signal: AbortSignal): Promise<boolean> {
  const added: HTMLLinkElement[] = [];
  const waits: Promise<boolean>[] = [];
  for (const el of doc.querySelectorAll('head link[rel=stylesheet]')) {
    const href = el.getAttribute('href');
    if (!href) continue;
    const persist = el.getAttribute('data-astro-transition-persist');
    const existing =
      (persist !== null && document.querySelector(`[data-astro-transition-persist="${CSS.escape(persist)}"]`)) ||
      document.querySelector(`link[rel=stylesheet][href="${CSS.escape(href)}"]`);
    if (existing) continue;
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'style';
    link.href = href;
    added.push(link);
    waits.push(
      new Promise<boolean>((resolve) => {
        link.addEventListener('load', () => resolve(true), { once: true });
        link.addEventListener('error', () => resolve(false), { once: true });
        document.head.append(link);
      }),
    );
  }
  if (!waits.length) return true;
  const results = await raceAbort(Promise.all(waits), signal);
  if (signal.aborted || !results || !results.every(Boolean)) {
    for (const link of added) link.remove();
    return false;
  }
  return true;
}

/** The other page of this site that an event's link leads to. */
function pageAt(e: Event): string | null {
  if (!mayFetch() || !(e.target instanceof Element)) return null;
  const link = e.target.closest<HTMLAnchorElement>('a[href^="/"]');
  if (!link || link.search) return null;
  const path = link.pathname;
  return path && path !== window.location.pathname ? path : null;
}

export function initWarm(): void {
  if (started || typeof document === 'undefined') return;
  started = true;

  let aimed: string | null = null;
  let at = { x: 0, y: 0 };
  let resting = 0;
  let tap: { down: PointerEvent; page: string; call: AbortController } | null = null;

  /** The finger went on to scroll, so the page it came down on is not wanted. */
  const dropTap = () => {
    tap?.call.abort();
    tap = null;
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      // A sideways drag through a hand can end in pointerup instead of pointercancel.
      if (
        tap &&
        e.pointerId === tap.down.pointerId &&
        Math.hypot(e.clientX - tap.down.clientX, e.clientY - tap.down.clientY) > TOUCH_STILL_PX
      ) {
        dropTap();
      }
      return;
    }
    const page = pageAt(e);
    if (page === aimed && Math.hypot(e.clientX - at.x, e.clientY - at.y) < STILL_PX) return;
    aimed = page;
    at = { x: e.clientX, y: e.clientY };
    clearTimeout(resting);
    if (page) resting = window.setTimeout(() => warm(page), REST_MS);
  };
  const onScroll = () => {
    dropTap();
    aimed = null;
    clearTimeout(resting);
    cancelViewportWarm();
    scheduleViewportWarm();
  };
  const onChoice = (e: Event) => {
    const page = pageAt(e);
    if (page) warm(page);
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') {
      onChoice(e);
      return;
    }
    dropTap();
    const page = e.isPrimary && pageAt(e);
    if (!page) return;
    tap = { down: e, page, call: new AbortController() };
    warm(page, tap.call);
  };
  const onUp = (e: PointerEvent) => {
    if (!tap || e.pointerId !== tap.down.pointerId) return;
    warm(tap.page);
    tap = null;
  };

  if (!import.meta.env.DEV) {
    document.addEventListener('astro:before-preparation', (event) => {
      if (event.formData || event.to.origin !== window.location.origin || event.to.search) return;
      const key = event.to.pathname;
      const entry = pages.get(key);
      if (!entry || !isFresh(entry.at)) return;
      backgroundCalls.delete(key);
      // Keep a fresh in-flight request so pressing Next twice or re-tapping on a slow network
      // attaches to it instead of restarting; evict only if the request has been pending long enough to be stalled.
      event.signal.addEventListener(
        'abort',
        () => {
          if (!entry.settled && performance.now() - entry.at >= STALL_MS && pages.get(key) === entry) {
            pages.delete(key);
            entry.abort?.();
          }
        },
        { once: true },
      );
      const prevLoad = event.loader;
      event.loader = async () => {
        const page = await raceAbort(entry.promise, event.signal);
        if (event.signal.aborted) {
          // Match Astro's defaultLoader: preventDefault stops astro:after-preparation from firing
          // for an aborted navigation (router.js skips location.href when signal.aborted is true).
          event.preventDefault();
          return;
        }
        if (!page) {
          if (pages.get(key) === entry) pages.delete(key);
          await prevLoad();
          return;
        }
        if (page.redirected) {
          const redirectedTo = new URL(page.redirected);
          if (redirectedTo.origin !== event.to.origin) {
            event.preventDefault();
            return;
          }
          const fragment = event.to.hash;
          event.to = redirectedTo;
          event.to.hash = fragment;
        }
        parser ??= new DOMParser();
        const doc = parser.parseFromString(page.html, page.mediaType);
        doc.querySelectorAll('noscript').forEach((el) => el.remove());
        if (!doc.querySelector('[name="astro-view-transitions-enabled"]')) {
          event.preventDefault();
          return;
        }
        const stylesOk = await preloadStyleLinks(doc, event.signal);
        if (event.signal.aborted) {
          event.preventDefault();
          return;
        }
        if (!stylesOk) {
          if (pages.get(key) === entry) pages.delete(key);
          await prevLoad();
          return;
        }
        event.newDocument = doc;
      };
    });
  }

  // Not pointerover: it also fires for cards that slide or scroll under a pointer nobody moved.
  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  document.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('pointerup', onUp, { passive: true });
  document.addEventListener('pointercancel', dropTap, { passive: true });
  document.addEventListener('contextmenu', dropTap, { passive: true });
  document.addEventListener('focusin', onChoice, { passive: true });
  const resumeWarm = () => {
    if (document.hidden || !mayFetch()) return;
    warmShared();
    warmNext();
    scheduleViewportWarm();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelViewportWarm();
    else resumeWarm();
  });
  window.addEventListener('online', resumeWarm);

  document.addEventListener('astro:before-swap', () => {
    pageEpoch += 1;
    dropTap();
    aimed = null;
    clearTimeout(resting);
    teardownViewportWarm();
  });
  const onPage = async () => {
    const epoch = ++pageEpoch;
    await whenLanded();
    if (epoch !== pageEpoch) return;
    whenIdle(() => {
      if (epoch !== pageEpoch) return;
      setupViewportWarm();
      if (!mayFetch() || document.hidden) return;
      warmShared();
      warmNext();
    });
  };
  document.addEventListener('astro:after-swap', onPage);
  void onPage();
}
