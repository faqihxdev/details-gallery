/**
 * The pile the visitor chose on the deck goes with them across card pages:
 * - Kept in sessionStorage (the tab's own storage, matching deck.ts) with an in-memory fallback
 *   when storage is blocked
 * - History entries opened from the deck count their steps back to it in history.state.deckSteps,
 *   so Back to deck returns to the same filter, search, mode and scroll after any number of steps
 * - Rewrites the incoming document in astro:before-swap before the swap and view transition, so
 *   links, Notes and the back chip are right before they can be painted, warmed or pressed
 */

import { whenLanded } from './flight';

const PILE_KEY = 'dg-pile';
const CARD_PATH = /^\/details\/([^/]+)/;
const SLUG_RE = /^[a-z0-9-]+$/;
const SVG_NS = 'http://www.w3.org/2000/svg';

interface PileItem {
  slug: string;
  title: string;
  warm?: string;
}

interface DeckPile {
  name: string;
  items: PileItem[];
}

let memoryPile: DeckPile | null = null;
let storageBlocked = false;
let started = false;

const isSafeWarm = (warm: unknown): warm is string =>
  typeof warm === 'string' && warm.length > 0 && warm.split(' ').every((href) => href.startsWith('/_astro/'));

function parsePile(raw: string | null): DeckPile | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const { name, items } = parsed as { name?: unknown; items?: unknown };
  if (typeof name !== 'string' || !name || !Array.isArray(items) || items.length === 0) return null;
  const clean: PileItem[] = [];
  for (const entry of items) {
    if (!entry || typeof entry !== 'object') return null;
    const { slug, title, warm } = entry as { slug?: unknown; title?: unknown; warm?: unknown };
    if (typeof slug !== 'string' || !SLUG_RE.test(slug) || typeof title !== 'string' || !title) return null;
    clean.push(isSafeWarm(warm) ? { slug, title, warm } : { slug, title });
  }
  return { name, items: clean };
}

/** Human-readable name of the current narrowed pile for screen readers in Notes. */
export function pileName(filter: string, query: string): string {
  const q = query.trim();
  if (filter !== 'All' && q) return `${filter}, search “${q}”`;
  if (filter !== 'All') return filter;
  return `search “${q}”`;
}

/** Saves the narrowed pile for this tab, or clears it when the whole deck is shown. */
export function savePile(pile: DeckPile | null): void {
  memoryPile = pile;
  try {
    if (pile) sessionStorage.setItem(PILE_KEY, JSON.stringify(pile));
    else sessionStorage.removeItem(PILE_KEY);
    storageBlocked = false;
  } catch {
    storageBlocked = true;
  }
}

function readPile(): DeckPile | null {
  if (storageBlocked) return memoryPile;
  try {
    return parsePile(sessionStorage.getItem(PILE_KEY));
  } catch {
    storageBlocked = true;
    return memoryPile;
  }
}

function readSteps(state: unknown): number {
  if (!state || typeof state !== 'object') return 0;
  const { deckSteps, afterDeck } = state as { deckSteps?: unknown; afterDeck?: unknown };
  if (typeof deckSteps === 'number' && Number.isInteger(deckSteps) && deckSteps > 0) return deckSteps;
  return afterDeck ? 1 : 0;
}

function makeTurn(doc: Document, rel: 'prev' | 'next', item: PileItem | null, existing: Element): Element {
  if (!item) {
    const none = doc.createElement('span');
    none.className = 'pm-turn-none';
    none.setAttribute('aria-hidden', 'true');
    return none;
  }
  const isPrev = rel === 'prev';
  const kind = isPrev ? 'Previous card: ' : 'Next card: ';
  const href = `/details/${item.slug}`;
  const link = doc.createElement('a');
  link.className = isPrev ? 'pm-chip pm-turn' : 'pm-chip pm-turn pm-turn-next';
  link.setAttribute('href', href);
  link.setAttribute('rel', rel);
  link.title = kind + item.title;
  const warm = item.warm || (existing.getAttribute('href') === href ? existing.getAttribute('data-warm') : '');
  if (warm) link.setAttribute('data-warm', warm);

  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  const path = doc.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', isPrev ? 'M10 3.5 5.5 8 10 12.5' : 'M6 3.5 10.5 8 6 12.5');
  svg.append(path);

  const label = doc.createElement('span');
  label.className = 'pm-turn-label';
  const prefix = doc.createElement('span');
  prefix.className = 'pm-turn-kind';
  prefix.textContent = kind;
  label.append(prefix, item.title);

  if (isPrev) link.append(svg, label);
  else link.append(label, svg);
  return link;
}

function applyBackLabel(doc: Document, fromDeck: boolean): void {
  const back = doc.querySelector<HTMLAnchorElement>('[data-back-to-deck][data-back-direct]');
  if (!back) return;
  const text = fromDeck ? 'Back to deck' : 'details.gallery';
  back.title = text;
  const label = back.lastElementChild;
  if (label) label.textContent = text;
}

function applyCardPile(doc: Document, slug: string, steps: number): void {
  applyBackLabel(doc, steps > 0);
  const mid = doc.querySelector<HTMLElement>('[data-pm-card-slug]');
  if (!mid || steps <= 0) return;
  const pile = readPile();
  if (!pile) return;
  const index = pile.items.findIndex((item) => item.slug === slug);
  if (index < 0) return;

  const first = mid.firstElementChild;
  const last = mid.lastElementChild;
  if (first) first.replaceWith(makeTurn(doc, 'prev', index > 0 ? pile.items[index - 1] : null, first));
  if (last) last.replaceWith(makeTurn(doc, 'next', index < pile.items.length - 1 ? pile.items[index + 1] : null, last));

  const pos = doc.querySelector<HTMLElement>('[data-pm-pile-pos]');
  if (pos) {
    const shown = doc.createElement('span');
    shown.setAttribute('aria-hidden', 'true');
    shown.textContent = `${index + 1} / ${pile.items.length}`;
    const sr = doc.createElement('span');
    sr.className = 'vh';
    sr.textContent = `Card ${index + 1} of ${pile.items.length} in ${pile.name}`;
    pos.replaceChildren(shown, sr);
  }
}

function markBootDone(doc: Document): void {
  for (const script of doc.querySelectorAll<HTMLScriptElement>('script[data-pm-pile-boot], script[data-pm-back-boot]')) {
    script.dataset.astroExec = '';
  }
}

export function initPile(): void {
  if (started || typeof document === 'undefined') return;
  started = true;

  let pendingSteps: number | null = null;
  let pendingReturnSlug: string | null = null;

  document.addEventListener('astro:before-swap', ({ from, to, navigationType, newDocument }) => {
    let nextSteps = 0;
    if (to.pathname === '/') {
      pendingSteps = null;
    } else if (navigationType === 'traverse') {
      nextSteps = readSteps(window.history.state);
      pendingSteps = null;
    } else if (navigationType === 'replace') {
      nextSteps = readSteps(window.history.state);
      pendingSteps = nextSteps > 0 ? nextSteps : null;
    } else {
      const prevSteps = readSteps(window.history.state);
      nextSteps = from.pathname === '/' ? 1 : prevSteps > 0 ? prevSteps + 1 : 0;
      pendingSteps = nextSteps > 0 ? nextSteps : null;
    }

    const cardSlug = CARD_PATH.exec(to.pathname)?.[1] ?? null;
    if (cardSlug) applyCardPile(newDocument, cardSlug, nextSteps);
    else if (to.pathname !== '/') applyBackLabel(newDocument, nextSteps > 0);
    markBootDone(newDocument);
  });

  // Written right after ClientRouter's pushState so rapid Next presses always see the new count.
  document.addEventListener('astro:after-swap', () => {
    if (pendingSteps === null) return;
    window.history.replaceState({ ...window.history.state, deckSteps: pendingSteps }, '');
    pendingSteps = null;
  });

  let handledBackClick: Event | null = null;

  // Capture runs before ClientRouter's bubble click listener so Back to deck never starts a push
  // navigation to /#card-..., while still letting tactile-audio's capture listener play sound.
  document.addEventListener(
    'click',
    (e) => {
      if (!navigator.onLine || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const back = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('[data-back-to-deck]') : null;
      if (!back) return;
      const slug = back.dataset.backToDeck || null;
      const steps = readSteps(window.history.state);
      if (steps > 0) {
        e.preventDefault();
        handledBackClick = e;
        pendingReturnSlug = slug;
        window.history.go(-steps);
      } else if (slug) {
        pendingReturnSlug = slug;
      }
    },
    { capture: true },
  );

  // Stop tactile-audio's bubble back listener from also calling history.back() on step 1.
  document.addEventListener('click', (e) => {
    if (e !== handledBackClick) return;
    handledBackClick = null;
    e.stopImmediatePropagation();
  });

  document.addEventListener('astro:page-load', () => {
    const slug = pendingReturnSlug;
    pendingReturnSlug = null;
    if (window.location.pathname !== '/' || !slug) return;
    const focusCard = () => {
      if (document.activeElement !== document.body) return;
      const links = document.querySelectorAll<HTMLElement>(
        `[data-deck-slug="${slug}"], #card-${slug} .pm-mobile-link`,
      );
      const link = Array.from(links).find((el) => el.getClientRects().length > 0);
      if (!link) return;
      const { top, bottom } = link.getBoundingClientRect();
      link.focus({ preventScroll: bottom > 0 && top < window.innerHeight });
    };
    requestAnimationFrame(focusCard);
    void whenLanded().then(focusCard);
  });
}
