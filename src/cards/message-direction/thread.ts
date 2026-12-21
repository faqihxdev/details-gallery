export type Mode = 'page' | 'own';

export interface Message {
  id: number;
  /** Who sent it. Empty for the visitor's own replies, which carry no name line. */
  name: string;
  /** How long ago, as the name line shows it. */
  ago: string;
  text: string;
  /** The language, where the thread knows it, so a screen reader can switch voice. */
  lang?: string;
}

/** The thread both cards start from: a group planning Friday dinner. */
export const SEED: readonly Omit<Message, 'id'>[] = [
  { name: 'Sam', ago: '9 min', text: 'Dinner on Friday at 7?', lang: 'en' },
  // "I'm coming!"
  { name: 'ليلى', ago: '8 min', text: 'أنا قادمة!', lang: 'ar' },
  // "2 bottles of wine on me!"
  { name: 'נועה', ago: '6 min', text: '2 בקבוקי יין עליי!', lang: 'he' },
];

/** What Send a sample reply types, one per press, in turn. */
export const SAMPLES: readonly { text: string; lang: string }[] = [
  // "I'll bring dessert!"
  { text: 'سأحضر الحلوى!', lang: 'ar' },
  // "20 minutes and I'm there!"
  { text: '20 דקות ואני שם!', lang: 'he' },
  // "7:30 works for me."
  { text: '7:30 يناسبني.', lang: 'ar' },
];

/** The tray's pace, in ms. */
export const PACE = { start: 240, key: 95, send: 520 };

/** The longest reply the box takes, so a pasted essay cannot stretch the card. */
export const MAX_REPLY = 160;

export type Kind = 'word' | 'number' | 'mark';

export interface Segment {
  text: string;
  /** Index among the tokens; undefined for the spaces between them. */
  token?: number;
  kind?: Kind;
}

const TOKEN = /(\p{L}[\p{L}\p{M}'’]*)|(\p{Nd}+(?:[.:,]\p{Nd}+)*)|(\S)/gu;

/** Splits text into words, numbers and single marks, keeping the spaces between them. */
export function segment(text: string): Segment[] {
  const out: Segment[] = [];
  let at = 0;
  let token = 0;
  for (const match of text.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    if (start > at) out.push({ text: text.slice(at, start) });
    const kind: Kind = match[1] ? 'word' : match[2] ? 'number' : 'mark';
    out.push({ text: match[0], token: token++, kind });
    at = start + match[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

const RTL_LETTER = /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u;
const LETTER = /\p{L}/u;

/** The direction its writer meant: that of the first letter, as dir="auto" decides it. */
export function writtenRtl(text: string): boolean {
  for (const char of text) if (LETTER.test(char)) return RTL_LETTER.test(char);
  return false;
}

const WEIGHT: Record<Kind, number> = { word: 3, number: 2, mark: 1 };

export interface Spot {
  /** The middle of the token, across. */
  x: number;
  /** The top of its line. */
  y: number;
}

/**
 * The tokens that sit out of place in a layout: read line by line in the text's own direction,
 * they come out of the order they were typed in. The rest are the longest run that keeps its
 * order, preferring to keep words, so a number or a mark is what gets named.
 */
export function outOfPlace(spots: readonly Spot[], kinds: readonly Kind[], rtl: boolean): Set<number> {
  // Arabic, Hebrew and Latin fonts sit at slightly different heights on one line, so tops
  // closer than half a line count as the same line.
  const tops = [...new Set(spots.map((s) => s.y))].sort((a, b) => a - b);
  const lineOf = new Map<number, number>();
  tops.forEach((top, i) => lineOf.set(top, i > 0 && top - tops[i - 1] < 9 ? lineOf.get(tops[i - 1])! : i));
  const order = spots
    .map((spot, i) => [spot, i] as const)
    .sort(([a, i], [b, j]) => lineOf.get(a.y)! - lineOf.get(b.y)! || (rtl ? b.x - a.x : a.x - b.x) || i - j);
  const seq = order.map(([, i]) => i);
  const best = seq.map((i) => WEIGHT[kinds[i]]);
  const prev = seq.map(() => -1);
  for (let b = 0; b < seq.length; b++) {
    for (let a = 0; a < b; a++) {
      const take = best[a] + WEIGHT[kinds[seq[b]]];
      if (seq[a] < seq[b] && take > best[b]) {
        best[b] = take;
        prev[b] = a;
      }
    }
  }
  const kept = new Set<number>();
  let end = best.indexOf(Math.max(-1, ...best));
  while (end >= 0) {
    kept.add(seq[end]);
    end = prev[end];
  }
  return new Set(seq.filter((i) => !kept.has(i)));
}

/** "! and 20", for the result lines. */
export function listOf(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
