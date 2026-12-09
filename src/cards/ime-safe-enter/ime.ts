/**
 * A small stand-in for a Japanese input method, for visitors who have none. Letters build
 * kana, Space offers the words it knows, Enter confirms. A real IME does the same in front
 * of the page, and the page sees it only through composition events and isComposing.
 */

const VOWEL_ROWS: Record<string, string> = {
  '': 'あいうえお',
  k: 'かきくけこ',
  s: 'さしすせそ',
  t: 'たちつてと',
  n: 'なにぬねの',
  h: 'はひふへほ',
  m: 'まみむめも',
  r: 'らりるれろ',
  g: 'がぎぐげご',
  z: 'ざじずぜぞ',
  d: 'だぢづでど',
  b: 'ばびぶべぼ',
  p: 'ぱぴぷぺぽ',
};

const KANA: Record<string, string> = {
  ya: 'や', yu: 'ゆ', yo: 'よ',
  wa: 'わ', wo: 'を',
  shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ', ji: 'じ',
  sha: 'しゃ', shu: 'しゅ', sho: 'しょ', she: 'しぇ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', che: 'ちぇ',
  ja: 'じゃ', ju: 'じゅ', jo: 'じょ', je: 'じぇ',
  fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ',
  xtu: 'っ', ltu: 'っ',
  '-': 'ー', ',': '、', '.': '。', '?': '？', '!': '！',
};

for (const [row, kana] of Object.entries(VOWEL_ROWS)) {
  [...'aiueo'].forEach((vowel, i) => (KANA[row + vowel] = kana[i]));
}

// Small ya, yu and yo after the i column: kya, nyu, ryo and so on.
for (const row of ['k', 'n', 'h', 'm', 'r', 'g', 'b', 'p']) {
  const i = VOWEL_ROWS[row][1];
  KANA[`${row}ya`] = `${i}ゃ`;
  KANA[`${row}yu`] = `${i}ゅ`;
  KANA[`${row}yo`] = `${i}ょ`;
}

const KEYS = Object.keys(KANA);
const CONSONANT = /^[bcdfghjkmpqrstvwxyz]$/;

/** Turns as much of `romaji` into kana as can be read so far; the rest waits for more letters. */
export function toKana(romaji: string): { kana: string; rest: string } {
  let kana = '';
  let i = 0;
  while (i < romaji.length) {
    const rest = romaji.slice(i);
    const [a, b] = rest;
    if (b !== undefined && a === b && CONSONANT.test(a)) {
      kana += 'っ';
      i += 1;
      continue;
    }
    if (a === 'n') {
      if (b === undefined) break;
      if (b === 'n' || b === "'") {
        kana += 'ん';
        i += 2;
        continue;
      }
      if (!'aiueoy'.includes(b)) {
        kana += 'ん';
        i += 1;
        continue;
      }
    }
    const key = [3, 2, 1].map((n) => rest.slice(0, n)).find((part) => KANA[part]);
    if (key) {
      kana += KANA[key];
      i += key.length;
    } else if (KEYS.some((k) => k.startsWith(rest) && k !== rest)) {
      break;
    } else {
      kana += a;
      i += 1;
    }
  }
  return { kana, rest: romaji.slice(i) };
}

/** Letters still waiting when a word is finished: a lone n is ん, anything else stays as typed. */
export const settle = (rest: string): string => (rest === 'n' ? 'ん' : rest);

export const katakana = (hiragana: string): string =>
  hiragana.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

/** The few words this IME can turn into kanji. Anything else is offered in katakana. */
const WORDS: Record<string, string[]> = {
  にほんご: ['日本語'],
  かいて: ['書いて', '描いて'],
  かきます: ['書きます', '描きます'],
  わたし: ['私'],
  とうきょう: ['東京'],
  すし: ['寿司', '鮨'],
  ねこ: ['猫'],
  いぬ: ['犬'],
  かんじ: ['漢字', '感じ'],
  へんかん: ['変換'],
  ありがとう: ['有難う'],
  あした: ['明日'],
  きょう: ['今日'],
  いきます: ['行きます'],
  みます: ['見ます'],
};

/** What Space offers for a word: its kanji first, then katakana, then the kana as typed. */
export function candidatesFor(kana: string): string[] {
  return [...new Set([...(WORDS[kana] ?? []), katakana(kana), kana])];
}

/** A key the IME takes while it is on. Other keys finish the word and do what they always do. */
export const isImeKey = (key: string): boolean => /^[a-z',.?!-]$/i.test(key);

/** An Enter this close behind compositionend is the one that ended it: Safari sends them in that order. */
export const AFTER_COMPOSITION_MS = 100;

export type Step = string;

export const PHRASE = '日本語で書いています';
export const PHRASE_ROMAJI = 'nihongo de kaite imasu';

/** What the tray types: each word converted or confirmed with Enter, then one more Enter to send. */
export const RUN: Step[] = [
  ...'nihongo', ' ', 'Enter',
  ...'de', 'Enter',
  ...'kaite', ' ', 'Enter',
  ...'imasu', 'Enter',
  'Enter',
];

/** Pauses before each kind of step, slow enough to read each card's answer. */
export const PACE = { start: 500, key: 150, space: 650, enter: 900 } as const;

export const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
