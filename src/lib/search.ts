/**
 * Deck search:
 * - Exact and prefix matches on title, category, keywords and summary
 * - When nothing matches at all, a second pass forgives one wrong, missing, extra
 *   or swapped letter in words of 4 letters or more (never mixed with real matches)
 * - When that fails too, picks the nearest card by name for the empty slot
 */

export interface Hay {
  title: string;
  titleWords: string[];
  category: string;
  keywords: string[];
  summaryWords: string[];
}

export const normalise = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const splitTokens = (query: string): string[] => normalise(query).split(' ').filter(Boolean);

/** True when `a` and `b` differ by at most one wrong, missing, extra or adjacent swapped letter. */
function withinOneEdit(a: string, b: string): boolean {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  while (i < la && i < lb && a[i] === b[i]) i++;
  if (i === la && i === lb) return true;
  if (la === lb) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return i + 1 < la && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/** Optimal string alignment distance (wrong, missing, extra or adjacent swapped letter). */
function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev2 = Array.from({ length: n + 1 }, () => 0);
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = Array.from({ length: n + 1 }, () => 0);
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, prev2[j - 2] + 1);
      }
      cur[j] = best;
    }
    prev2 = prev;
    prev = cur;
  }
  return prev[n];
}

function exactTokenScore(h: Hay, token: string): number {
  if (h.title.startsWith(token)) return 100;
  if (h.titleWords.some((w) => w.startsWith(token))) return 80;
  if (h.title.includes(token)) return 60;
  if (h.category.startsWith(token)) return 50;
  if (h.keywords.some((w) => w.startsWith(token))) return 40;
  if (token.length >= 3 && h.summaryWords.some((w) => w.startsWith(token))) return 20;
  return 0;
}

function fuzzyTokenScore(h: Hay, token: string): number {
  const exact = exactTokenScore(h, token);
  if (exact) return exact;
  if (token.length < 4) return 0;
  const match = (w: string) => w.length >= 4 && withinOneEdit(token, w);
  if (h.titleWords.some(match)) return 70;
  if (match(h.category)) return 45;
  if (h.keywords.some(match)) return 35;
  if (h.summaryWords.some(match)) return 15;
  return 0;
}

function scoreWith(h: Hay, tokens: readonly string[], scorer: (hay: Hay, token: string) => number): number {
  let total = 0;
  for (const token of tokens) {
    const s = scorer(h, token);
    if (!s) return 0;
    total += s;
  }
  return total;
}

/** Scores every item. Runs the typo pass only when no item has a real match, so the two never mix. */
export function rankDeck<T extends { hay: Hay }>(items: readonly T[], tokens: readonly string[]): number[] {
  if (!tokens.length) return items.map(() => 1);
  const exact = items.map((item) => scoreWith(item.hay, tokens, exactTokenScore));
  if (exact.some((score) => score > 0)) return exact;
  return items.map((item) => scoreWith(item.hay, tokens, fuzzyTokenScore));
}

/** Nearest card by title when both real and typo searches find nothing. */
export function nearestByName<T extends { hay: Hay }>(items: readonly T[], tokens: readonly string[]): T | null {
  if (!tokens.length || !items.length) return null;
  const query = tokens.join(' ');
  let best: T | null = null;
  let bestScore = Infinity;
  let bestDist = Infinity;
  for (const item of items) {
    const h = item.hay;
    const fullDist = editDistance(query, h.title);
    const fullRatio = fullDist / Math.max(query.length, h.title.length, 1);
    let tokenSum = 0;
    let rawSum = 0;
    for (const token of tokens) {
      let minRatio = Infinity;
      let minDist = Infinity;
      for (const word of h.titleWords) {
        const d = editDistance(token, word);
        const r = d / Math.max(token.length, word.length, 1);
        if (r < minRatio || (r === minRatio && d < minDist)) {
          minRatio = r;
          minDist = d;
        }
      }
      tokenSum += minRatio;
      rawSum += minDist;
    }
    const tokenRatio = tokenSum / tokens.length;
    const score = Math.min(fullRatio, tokenRatio);
    const dist = fullRatio <= tokenRatio ? fullDist : rawSum;
    if (score < bestScore - 1e-6 || (Math.abs(score - bestScore) <= 1e-6 && dist < bestDist)) {
      best = item;
      bestScore = score;
      bestDist = dist;
    }
  }
  return best;
}
