/**
 * Warm-up: fetches what a page needs before anyone opens it, so the first card does not
 * stall on a stylesheet, a script or a font just as its flight should begin.
 *
 * - While the deck is idle: the stylesheet, the component runtime and the fonts that every
 *   card page shares
 * - When the pointer comes to rest on a link, or the link is pressed, tapped or focused: its page,
 *   and for a card the page's own script
 *
 * Nothing is fetched when the visitor has asked to save data.
 */

const CARD_PATH = '/details/';
const CARD_LINK = `a[href^="${CARD_PATH}"]`;
const FONTS = ['500 1em "Instrument Sans"', '400 1em "Instrument Sans"', '500 1em "IBM Plex Mono"'];

/** How long the pointer rests on a link before its page is fetched, and how far it may drift meanwhile. */
const REST_MS = 50;
const STILL_PX = 5;

const fetched = new Set<string>();
let started = false;
let sharedDone = false;

const savingData = (): boolean =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

const whenIdle = (fn: () => void): void => {
  if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 4000 });
  else setTimeout(fn, 1500);
};

function preloadModule(href: string): void {
  if (fetched.has(href)) return;
  fetched.add(href);
  const link = document.createElement('link');
  link.rel = 'modulepreload';
  link.href = href;
  document.head.append(link);
}

function fetchQuietly(href: string): void {
  if (fetched.has(href)) return;
  fetched.add(href);
  void fetch(href, { credentials: 'same-origin' }).catch(() => fetched.delete(href));
}

/** Fetches a page. A card's page is also read, for the stylesheets and scripts it will ask for. */
async function warm(url: string): Promise<void> {
  if (fetched.has(url)) return;
  fetched.add(url);
  try {
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) return;
    const html = await response.text();
    if (!url.startsWith(CARD_PATH)) return;
    const page = new DOMParser().parseFromString(html, 'text/html');
    const have = new Set(Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'), (l) => l.getAttribute('href')));
    for (const link of page.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')) {
      const href = link.getAttribute('href')!;
      if (!have.has(href)) fetchQuietly(href);
    }
    for (const link of page.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"][href]')) preloadModule(link.getAttribute('href')!);
  } catch {
    fetched.delete(url);
  }
}

function warmShared(): void {
  if (sharedDone || savingData()) return;
  const sample = document.querySelector<HTMLAnchorElement>(`[data-pm-field] ${CARD_LINK}`);
  if (!sample) return;
  sharedDone = true;
  whenIdle(() => {
    void warm(sample.pathname);
    for (const font of FONTS) void document.fonts?.load(font).catch(() => {});
  });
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
  let tap: PointerEvent | null = null;

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      // A sideways drag through a hand can end in pointerup instead of pointercancel.
      if (tap && Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > STILL_PX) tap = null;
      return;
    }
    const page = pageAt(e);
    if (page === aimed && Math.hypot(e.clientX - at.x, e.clientY - at.y) < STILL_PX) return;
    aimed = page;
    at = { x: e.clientX, y: e.clientY };
    clearTimeout(resting);
    if (page) resting = window.setTimeout(() => void warm(page), REST_MS);
  };
  const onScroll = () => {
    tap = null;
    aimed = null;
    clearTimeout(resting);
  };
  const onChoice = (e: Event) => {
    const page = pageAt(e);
    if (page) void warm(page);
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') tap = e.isPrimary ? e : null;
    else onChoice(e);
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== tap?.pointerId) return;
    tap = null;
    onChoice(e);
  };
  const cancelTap = () => { tap = null; };
  // Not pointerover: it also fires for cards that slide or scroll under a pointer nobody moved.
  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  document.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('pointerup', onUp, { passive: true });
  document.addEventListener('pointercancel', cancelTap, { passive: true });
  document.addEventListener('contextmenu', cancelTap, { passive: true });
  document.addEventListener('focusin', onChoice, { passive: true });

  document.addEventListener('astro:page-load', warmShared);
  warmShared();
}
