/** A watercolour course's lessons, in the order they were uploaded. */
export const UPLOADED: readonly string[] = [
  'Lesson 7: Skies',
  'Lesson 2: Materials',
  'Lesson 11: Portraits',
  'Lesson 1: Welcome',
  'Lesson 9: Water',
  'Lesson 4: Washes',
  'Lesson 12: Final piece',
  'Lesson 5: Layering',
  'Lesson 10: Light',
  'Lesson 3: Brushes',
  'Lesson 8: Trees',
  'Lesson 6: Colour mixing',
];

/** What the Add field offers next, one after another. */
export const SUGGESTIONS: readonly string[] = [
  'Lesson 13: Framing',
  'Lesson 2b: Paper',
  'Lesson 20: Exhibition',
  'Lesson 100: Thank you',
];

export const MOST = 16;

export type SortMode = 'plain' | 'natural';

/** How most lists are sorted: letters the way people read them, but digits one at a time. */
const plain = (a: string, b: string): number => a.localeCompare(b);

/** One collator for every comparison: digits are read as whole numbers. */
const natural = new Intl.Collator(undefined, { numeric: true }).compare;

export const COMPARE: Record<SortMode, (a: string, b: string) => number> = { plain, natural };

/**
 * The rows that are out of reading order: everything outside the longest run of rows that
 * already reads in order. For 1, 10, 11, 12, 2 … 9, that is 10, 11 and 12.
 */
export function outOfOrder(names: readonly string[]): Set<string> {
  const ranked = [...names].sort(natural);
  const rank = names.map((name) => ranked.indexOf(name));
  // Longest increasing run, kept as the index of each run's last row, with a link back.
  const tails: number[] = [];
  const back: number[] = new Array(rank.length).fill(-1);
  rank.forEach((r, i) => {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (rank[tails[mid]] < r) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0) back[i] = tails[lo - 1];
    tails[lo] = i;
  });
  const kept = new Set<number>();
  for (let i = tails.length ? tails[tails.length - 1] : -1; i !== -1; i = back[i]) kept.add(i);
  return new Set(names.filter((_, i) => !kept.has(i)));
}

/** The part of a lesson's name before the colon, as people say it: "Lesson 10". */
export const shortName = (name: string): string => name.split(':')[0].trim() || name;

/** Splits a name into its runs of digits and the text between, so numbers can be shown as one. */
export const pieces = (name: string): { text: string; digits: boolean }[] =>
  name.split(/(\d+)/).filter(Boolean).map((text) => ({ text, digits: /^\d+$/.test(text) }));

export function listOf(names: readonly string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
