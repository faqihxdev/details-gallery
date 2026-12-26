/**
 * Warm-up: fetches what a page needs before anyone opens it, so the first card does not
 * stall on a stylesheet, a script or a font just as its flight should begin.
 *
 * - While the deck is idle: the stylesheet, the component runtime and the fonts that every
 *   card page shares
 * - When the pointer comes to rest on a link, or the link is pressed, tapped or focused: its page,
 *   and for a card the page's own scripts and styles
 * - Once a card's pair has landed: the same for the next card
 *
 * Nothing is fetched when the visitor has asked to save data.
 */

import { whenLanded } from './flight';

const CARD_PATH = '/details/';
const CARD_LINK = `a[href^="${CARD_PATH}"]`;
const FONTS = ['500 1em "Instrument Sans"', '400 1em "Instrument Sans"', '500 1em "IBM Plex Mono"'];

/** How long the pointer rests on a link before its page is fetched, and how far it may drift meanwhile. */
const REST_MS = 50;
const STILL_PX = 5;

/** How long the browser uses a page without asking for it again, less a little (public/_headers). */
const PAGE_MS = 55_000;

/** When each page and file was asked for. */
const asked = new Map<string, number>();
let started = false;
let sharedDone = false;

const savingData = (): boolean =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

const whenIdle = (fn: () => void): void => {
  if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 4000 });
  else setTimeout(fn, 1500);
};

const isHere = (href: string): boolean => {
  const at = asked.get(href);
  return at !== undefined && (href.startsWith('/_astro/') || performance.now() - at < PAGE_MS);
};

function preloadModule(href: string): void {
  if (isHere(href)) return;
  asked.set(href, performance.now());
  const link = document.createElement('link');
  link.rel = 'modulepreload';
  link.href = href;
  document.head.append(link);
}

function fetchQuietly(href: string, signal?: AbortSignal): void {
  if (isHere(href)) return;
  asked.set(href, performance.now());
  void fetch(href, { credentials: 'same-origin', signal }).catch(() => asked.delete(href));
}

function warmFiles(element: HTMLElement | null, signal?: AbortSignal): void {
  const files = element?.dataset.warm;
  if (!files) return;
  for (const href of files.split(' ')) {
    if (href.endsWith('.css')) fetchQuietly(href, signal);
    // A script cannot be called off, so it waits until it is sure to be wanted.
    else if (!signal) preloadModule(href);
  }
}

function warm(url: string, signal?: AbortSignal): void {
  fetchQuietly(url, signal);
  if (!url.startsWith(CARD_PATH)) return;
  // A tap can beat the idle callback. Navigation still uses the new page's own links after a deploy.
  warmFiles(document.body, signal);
  warmFiles(document.querySelector(`a[href="${CSS.escape(url)}"]`), signal);
}

function warmShared(): void {
  if (sharedDone || savingData()) return;
  const sample =
    document.querySelector<HTMLAnchorElement>(`[data-pm-field] .pm-slot[data-filtered="false"] ${CARD_LINK}`) ??
    document.querySelector<HTMLAnchorElement>(`[data-pm-field] ${CARD_LINK}`);
  if (!sample) return;
  sharedDone = true;
  whenIdle(() => {
    if (!sample.isConnected) {
      sharedDone = false;
      return;
    }
    warm(sample.pathname);
    for (const font of FONTS) void document.fonts?.load(font).catch(() => {});
  });
}

function warmNext(): void {
  const next = document.querySelector<HTMLAnchorElement>('.pm-turn[rel="next"]');
  if (!next || savingData()) return;
  void whenLanded().then(() => whenIdle(() => next.isConnected && warm(next.pathname)));
}

/** The other page of this site that an event's link leads to. */
function pageAt(e: Event): string | null {
  if (savingData() || !(e.target instanceof Element)) return null;
  const path = e.target.closest<HTMLAnchorElement>('a[href^="/"]')?.pathname;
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
      if (tap && Math.hypot(e.clientX - tap.down.clientX, e.clientY - tap.down.clientY) > STILL_PX) dropTap();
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
    warm(page, tap.call.signal);
  };
  const onUp = (e: PointerEvent) => {
    if (!tap || e.pointerId !== tap.down.pointerId) return;
    warm(tap.page);
    tap = null;
  };
  // Not pointerover: it also fires for cards that slide or scroll under a pointer nobody moved.
  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  document.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('pointerup', onUp, { passive: true });
  document.addEventListener('pointercancel', dropTap, { passive: true });
  document.addEventListener('contextmenu', dropTap, { passive: true });
  document.addEventListener('focusin', onChoice, { passive: true });

  document.addEventListener('astro:before-swap', onScroll);
  const onPageLoad = () => {
    warmShared();
    warmNext();
  };
  document.addEventListener('astro:page-load', onPageLoad);
  onPageLoad();
}
