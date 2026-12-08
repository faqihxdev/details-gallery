/**
 * Bookmarks: the cards a visitor has marked to come back to. They are kept in this
 * browser's local storage and nowhere else.
 */

/** The bookmark glyph, drawn in a 16 unit box. */
export const BOOKMARK_PATH = 'M4.25 2.25h7.5a1 1 0 0 1 1 1V14L8 10.9 3.25 14V3.25a1 1 0 0 1 1-1Z';

const KEY = 'dg-bookmarks';
const SLUG = /^[a-z0-9-]{1,64}$/;
const LIMIT = 200;

let known: Set<string> | null = null;
let blocked = false;

function load(): Set<string> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(stored)) return new Set();
    return new Set(stored.filter((s): s is string => typeof s === 'string' && SLUG.test(s)).slice(0, LIMIT));
  } catch {
    return new Set();
  }
}

export const bookmarks = (): ReadonlySet<string> => (known ??= load());

export const isBookmarked = (slug: string): boolean => bookmarks().has(slug);

/** Where storage is blocked the bookmark still holds until the tab is closed. */
export function setBookmark(slug: string, on: boolean): void {
  // Read again first, so a change made in another tab is not written over.
  const next = blocked && known ? new Set(known) : load();
  if (on) next.add(slug);
  else next.delete(slug);
  known = next;
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]));
  } catch {
    blocked = true;
  }
}

/** Calls back when another tab changes the bookmarks. Returns a function that stops it. */
export function onBookmarksElsewhere(fn: () => void): () => void {
  const heard = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    known = null;
    fn();
  };
  window.addEventListener('storage', heard);
  return () => window.removeEventListener('storage', heard);
}
