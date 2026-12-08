/**
 * Warm-up: fetches what a card page needs before anyone opens one, so the first card does
 * not stall on a stylesheet, a script or a font just as its flight should begin.
 *
 * - While the deck is idle: the stylesheet, the component runtime and the fonts that every
 *   card page shares
 * - When a link to a card is pointed at, focused or touched: that card's own script
 *
 * Nothing is fetched when the visitor has asked to save data.
 */

const CARD_LINK = 'a[href^="/details/"]';
const FONTS = ['500 1em "Instrument Sans"', '400 1em "Instrument Sans"', '500 1em "IBM Plex Mono"'];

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

/** Reads a card page and fetches the stylesheets and scripts it will ask for. */
async function warm(url: string): Promise<void> {
  if (fetched.has(url)) return;
  fetched.add(url);
  try {
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) return;
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const have = new Set(Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'), (l) => l.getAttribute('href')));
    for (const link of page.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')) {
      const href = link.getAttribute('href')!;
      if (!have.has(href)) fetchQuietly(href);
    }
    for (const island of page.querySelectorAll('astro-island')) {
      for (const name of ['renderer-url', 'component-url', 'before-hydration-url']) {
        const href = island.getAttribute(name);
        if (href) preloadModule(href);
      }
    }
  } catch {
    fetched.delete(url);
  }
}

function warmShared(): void {
  if (sharedDone || savingData()) return;
  const sample = document.querySelector<HTMLAnchorElement>(CARD_LINK);
  if (!sample) return;
  sharedDone = true;
  whenIdle(() => {
    void warm(sample.pathname);
    for (const font of FONTS) void document.fonts?.load(font).catch(() => {});
  });
}

export function initWarm(): void {
  if (started || typeof document === 'undefined') return;
  started = true;

  const onIntent = (e: Event) => {
    if (savingData() || !(e.target instanceof Element)) return;
    const link = e.target.closest<HTMLAnchorElement>(CARD_LINK);
    if (link && link.pathname !== window.location.pathname) void warm(link.pathname);
  };
  document.addEventListener('pointerover', onIntent, { passive: true });
  document.addEventListener('focusin', onIntent, { passive: true });
  document.addEventListener('touchstart', onIntent, { passive: true });

  document.addEventListener('astro:page-load', warmShared);
  warmShared();
}
