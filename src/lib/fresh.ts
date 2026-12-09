/**
 * New cards: the ones added to the deck since this browser last saw it. The deck a visitor
 * has seen is kept in local storage. What was new when a visit began is kept for the length
 * of the visit, so a card stays marked until it is opened or the visit ends.
 */

const KNOWN = 'dg-known-cards';
const FRESH = 'dg-new-cards';
const SLUG = /^[a-z0-9-]{1,64}$/;

function read(store: Storage, key: string): string[] | null {
  try {
    const value: unknown = JSON.parse(store.getItem(key) ?? 'null');
    return Array.isArray(value) ? value.filter((s): s is string => typeof s === 'string' && SLUG.test(s)) : null;
  } catch {
    return null;
  }
}

function write(store: Storage, key: string, slugs: string[]): void {
  try {
    store.setItem(key, JSON.stringify(slugs));
  } catch {
    // Storage blocked: nothing is marked new, which is also right for a first visit.
  }
}

/** Which of the deck's cards are new to this visitor. None are on a first visit. */
export function freshCards(deck: string[]): Set<string> {
  let fresh: string[] | null = null;
  try {
    fresh = read(sessionStorage, FRESH);
    if (!fresh) {
      const known = read(localStorage, KNOWN);
      fresh = known ? deck.filter((slug) => !known.includes(slug)) : [];
      write(sessionStorage, FRESH, fresh);
      write(localStorage, KNOWN, deck);
    }
  } catch {
    fresh = [];
  }
  return new Set(fresh.filter((slug) => deck.includes(slug)));
}

/** A card that has been opened is no longer new. */
export function openedCard(slug: string): void {
  try {
    const fresh = read(sessionStorage, FRESH);
    if (fresh?.includes(slug)) write(sessionStorage, FRESH, fresh.filter((s) => s !== slug));
  } catch {
    // Storage blocked
  }
}
