/** What the shop suggests, in the order it ranks them. */
const PHRASES = [
  'running shorts',
  'running shoes',
  'running jacket',
  'running socks',
  'running belt',
  'running shoes women',
  'running shoes women wide fit',
  'running shoes women trail',
  'running shoes men',
  'running shoes kids',
  'running shorts women',
  'running jacket waterproof',
  'rain jacket',
  'rain jacket women',
  'rucksack',
  'cycling helmet',
  'cycling shorts',
  'cycling gloves',
  'climbing shoes',
  'swimming goggles',
  'swimming costume',
  'ski jacket',
  'ski gloves',
  'sports bra',
  'socks',
  'trail shoes',
  'walking boots',
  'walking boots women',
  'yoga mat',
  'yoga leggings',
];

/** The list has room for this many suggestions. */
export const ROWS = 3;

/** Leading spaces are ignored; a trailing one is kept, so "running " suggests whole words. */
export const queryOf = (text: string): string => text.trimStart().toLowerCase();

export function suggest(text: string): string[] {
  const q = queryOf(text);
  if (!q.trim()) return [];
  return PHRASES.filter((phrase) => phrase.startsWith(q)).slice(0, ROWS);
}

/** Every suggestion leads somewhere; anything else finds nothing. The same search always finds the same number. */
export function resultsFor(text: string): number {
  const q = queryOf(text).trim();
  if (!PHRASES.includes(q)) return 0;
  let hash = 0;
  for (const char of q) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return 6 + (hash % 120);
}

export const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

export type Step = { key: string; wait: number };

const TYPE_MS = 150;

/** What the tray does in both boxes: type "run", go down to the second suggestion, add " women" and search. */
export const RUN: Step[] = [
  ...[...'run'].map((key, i) => ({ key, wait: i === 0 ? 300 : TYPE_MS })),
  { key: 'ArrowDown', wait: 900 },
  { key: 'ArrowDown', wait: 700 },
  ...[...' women'].map((key, i) => ({ key, wait: i === 0 ? 1100 : TYPE_MS })),
  { key: 'Enter', wait: 900 },
];
