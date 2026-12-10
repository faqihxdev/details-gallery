export const COUNTRIES: readonly string[] = [
  'Argentina',
  'Australia',
  'Austria',
  'Belgium',
  'Brazil',
  'Canada',
  'Chile',
  'China',
  'Colombia',
  'Croatia',
  'Denmark',
  'Egypt',
  'Estonia',
  'Finland',
  'France',
  'Germany',
  'Greece',
  'Iceland',
  'India',
  'Indonesia',
  'Ireland',
  'Italy',
  'Japan',
  'Kenya',
  'Malaysia',
  'Mexico',
  'Morocco',
  'Netherlands',
  'New Zealand',
  'Nigeria',
  'Norway',
  'Pakistan',
  'Panama',
  'Peru',
  'Philippines',
  'Poland',
  'Portugal',
  'Singapore',
  'South Korea',
  'Spain',
  'Sweden',
  'Switzerland',
  'Thailand',
  'Turkey',
  'United Kingdom',
  'United States',
  'Vietnam',
];

/** How long the typed letters wait for the next one before they are forgotten, as in a native select. */
export const TYPE_RESET_MS = 500;

/** Options a Page Up or Page Down moves by. */
export const PAGE = 10;

/**
 * The option typed letters lead to, searching from `start` and wrapping round, as in the APG
 * select-only combobox. Letters that are all the same, such as "ppp", cycle through the options
 * that start with that letter. Returns -1 when nothing matches.
 */
export function matchIndex(search: string, start: number): number {
  const n = COUNTRIES.length;
  const order = Array.from({ length: n }, (_, k) => (start + k) % n);
  const lower = search.toLowerCase();
  const hit = order.find((i) => COUNTRIES[i].toLowerCase().startsWith(lower));
  if (hit !== undefined) return hit;
  const same = lower.length > 1 && [...lower].every((c) => c === lower[0]);
  if (!same) return -1;
  return order.find((i) => COUNTRIES[i].toLowerCase().startsWith(lower[0])) ?? -1;
}

const repeats = (search: string): boolean => [...search].every((c) => c === search[0]);

/**
 * Where a search starts, as a native select does it. A first letter, or the same letter again,
 * looks after the current option, so pressing it steps on. More letters refine the current
 * option, so "un" stays on United Kingdom rather than hopping to United States. `fresh` is a
 * select with nothing chosen, where a first letter looks from the top.
 */
export function searchStart(search: string, current: number, fresh: boolean): number {
  const lower = search.toLowerCase();
  if (lower.length > 1 && !repeats(lower)) return current;
  return fresh ? 0 : current + 1;
}

export const isCycling = (search: string): boolean => search.length > 1 && repeats(search.toLowerCase());

/** Where letters typed one after another lead from `current`, or -1 if nowhere. */
export function follow(typed: string, current: number, fresh: boolean): number {
  let at = current;
  let search = '';
  let found = -1;
  for (const char of typed) {
    search += char;
    const to = matchIndex(search, searchStart(search, at, fresh && search.length === 1 && found < 0));
    if (to < 0) {
      search = '';
      continue;
    }
    at = to;
    found = to;
  }
  return found;
}

export const keys = (n: number): string => (n === 1 ? '1 key' : `${n} keys`);

export type RunId = 'por' | 'ppp';

/** What the tray presses on both selects, one key at a time: Down opens each list, then the letters. */
export const RUNS: Record<RunId, { label: string; keys: string[] }> = {
  por: { label: 'por', keys: ['ArrowDown', 'p', 'o', 'r'] },
  ppp: { label: 'p three times', keys: ['ArrowDown', 'p', 'p', 'p'] },
};

/** Pauses in the tray's runs: before the list opens, and between keys, slow enough to follow. */
export const PACE = { start: 450, key: 420 } as const;
