export type Mode = 'defaults' | 'literal';

/** The one account on the card's server, and what the tray types. */
export const ACCOUNT = 'jdoe';

/** The tray's pace between keys, in ms. */
export const PACE = { start: 260, key: 170, go: 420 };

export const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'] as const;

/**
 * The words the card's keyboard knows, as it would write them. A word it does not know that is
 * one letter away from one of these is corrected to the first such word, as a phone does.
 */
const KNOWN = [
  'Joe', 'Doe', 'Jade', 'Jane', 'John', 'Sam', 'Anna', 'Ann', 'Dan', 'Max', 'Kim', 'Lee', 'Ben', 'Tom', 'Amy', 'Mark', 'Mike', 'Alex',
  'the', 'and', 'you', 'for', 'are', 'was', 'not', 'but', 'can', 'had', 'her', 'his', 'one', 'our', 'out', 'day', 'get', 'has',
  'him', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'did', 'its', 'let', 'say', 'she', 'too', 'use', 'cat',
  'dog', 'sun', 'red', 'hello', 'home', 'test', 'user', 'login', 'mail', 'name', 'love', 'cool', 'game', 'star', 'blue', 'king',
  'admin', 'demo', 'guest', 'team', 'info', 'work', 'shop', 'code', 'more', 'just', 'like', 'time', 'good', 'some', 'what',
];

const known = new Set(KNOWN.map((w) => w.toLowerCase()));

function oneApart(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    let diff = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ++diff > 1) return false;
    return diff === 1;
  }
  const [long, short] = a.length > b.length ? [a, b] : [b, a];
  for (let i = 0; i < long.length; i++) if (long.slice(0, i) + long.slice(i + 1) === short) return true;
  return false;
}

/** What the keyboard offers for a word, best first. Empty when it knows the word or has nothing close. */
export function guesses(word: string): string[] {
  const lower = word.toLowerCase();
  if (!/^[a-z]{3,}$/.test(lower) || known.has(lower)) return [];
  const capital = word[0] !== word[0].toLowerCase();
  return KNOWN.filter((w) => oneApart(lower, w.toLowerCase()))
    .slice(0, 2)
    .map((w) => (capital ? w[0].toUpperCase() + w.slice(1) : w));
}

/** The word that ends at the caret: letters only, as a phone keyboard reads it. */
export const wordBefore = (text: string): string => /[A-Za-z]*$/.exec(text)?.[0] ?? '';

/** A phone keyboard starts a field, and each sentence, on a capital. */
export const startsSentence = (before: string): boolean => before === '' || /[.!?]\s+$/.test(before);
