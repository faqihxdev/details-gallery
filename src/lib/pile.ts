/**
 * The pile the visitor chose on the deck goes with them across card pages:
 * - Kept in sessionStorage (the tab's own storage, matching deck.ts) with an in-memory fallback
 *   when storage is blocked
 * - History entries opened from the deck count their steps back to it in history.state.deckSteps,
 *   so Back to deck returns to the same filter, search, mode and scroll after any number of steps
 * - Browsers keep only the last 50 or so entries, so they also carry the deck's search part of the
 *   address, and Back to deck opens the deck anew with it once its own entry has been dropped
 * - Rewrites the incoming document in astro:before-swap before the swap and view transition, so
 *   links, Notes and the back chip are right before they can be painted, warmed or pressed
 */

import { whenLanded } from './flight';
import { applyPile, type DeckPile } from './pile-apply';

const PILE_KEY = 'dg-pile';
/** An address that has not moved by then, in ms, is not going to. */
const GONE_AFTER = 400;

let memoryPile: DeckPile | null = null;
let storageBlocked = false;
let started = false;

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

function readSteps(state: unknown): number {
  if (!state || typeof state !== 'object') return 0;
  const { deckSteps } = state as { deckSteps?: unknown };
  return typeof deckSteps === 'number' && Number.isInteger(deckSteps) && deckSteps > 0 ? deckSteps : 0;
}

function readSearch(state: unknown): string {
  const { deckSearch } = (state ?? {}) as { deckSearch?: unknown };
  return typeof deckSearch === 'string' ? deckSearch : '';
}

/** Going back further than the browser remembers does nothing and says nothing. Without the Navigation API this is a guess. */
function remembers(steps: number): boolean {
  const here = 'navigation' in window ? window.navigation.currentEntry?.index : undefined;
  return steps <= (here ?? window.history.length - 1);
}

function markBootDone(doc: Document): void {
  for (const script of doc.querySelectorAll<HTMLScriptElement>('script[data-pm-pile-boot]')) {
    script.dataset.astroExec = '';
  }
}

export function initPile(): void {
  if (started || typeof document === 'undefined') return;
  started = true;

  let pending: { deckSteps: number; deckSearch: string } | null = null;
  let pendingReturnSlug: string | null = null;
  /** The address has moved but the deck is not here yet. A second press would find no steps left and lose the pile. */
  let returning = false;
  /** The deck's entry turned out to be gone. */
  let forgotten = false;

  document.addEventListener('astro:before-swap', ({ from, to, navigationType, newDocument }) => {
    let nextSteps = readSteps(window.history.state);
    let deckSearch = readSearch(window.history.state);
    if (navigationType !== 'traverse' && navigationType !== 'replace') {
      if (from.pathname === '/') {
        nextSteps = 1;
        deckSearch = window.location.search;
      } else if (nextSteps > 0) {
        nextSteps += 1;
      }
    }
    pending = to.pathname !== '/' && navigationType !== 'traverse' && nextSteps > 0 ? { deckSteps: nextSteps, deckSearch } : null;

    if (to.pathname !== '/') {
      applyPile(newDocument, nextSteps, storageBlocked ? memoryPile : undefined);
    }
    markBootDone(newDocument);
  });

  // Written right after ClientRouter's pushState so rapid Next presses always see the new count.
  document.addEventListener('astro:after-swap', () => {
    if (!pending) return;
    window.history.replaceState({ ...window.history.state, ...pending }, '');
    pending = null;
  });

  // Capture runs before ClientRouter's bubble click listener so Back to deck never starts a push
  // navigation to /#card-..., while still letting tactile-audio's capture listener play sound.
  document.addEventListener(
    'click',
    (e) => {
      if (!navigator.onLine || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const back = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('[data-back-to-deck]') : null;
      if (!back) return;
      if (returning) {
        e.preventDefault();
        return;
      }
      const slug = back.dataset.backToDeck || null;
      const steps = readSteps(window.history.state);
      if (steps > 0 && !forgotten && remembers(steps)) {
        e.preventDefault();
        pendingReturnSlug = slug;
        returning = true;
        const from = window.location.href;
        window.history.go(-steps);
        window.setTimeout(() => {
          if (!returning || window.location.href !== from) return;
          returning = false;
          forgotten = true;
          back.click();
          forgotten = false;
        }, GONE_AFTER);
        return;
      }
      if (steps > 0) back.search = readSearch(window.history.state);
      if (slug) pendingReturnSlug = slug;
    },
    { capture: true },
  );

  // A page the browser kept comes back with its variables as they were.
  window.addEventListener('pageshow', () => {
    returning = false;
  });

  document.addEventListener('astro:page-load', () => {
    returning = false;
    const slug = pendingReturnSlug;
    pendingReturnSlug = null;
    if (window.location.pathname !== '/' || !slug) return;
    const focusCard = () => {
      // One held over the deck gets the focus, and the light that comes with it, once it is down.
      if (document.activeElement !== document.body || document.querySelector('[data-held]')) return;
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
