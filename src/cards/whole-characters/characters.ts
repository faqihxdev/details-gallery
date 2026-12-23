export type Unit = 'code-units' | 'characters';

export const LIMIT = 20;

/** 17 characters. The 3 left are room for a whole emoji, or for the first person of a family. */
export const START = 'Day out with the ';

export const FAMILY = '👨‍👩‍👧‍👦';

export const EMOJI: readonly { text: string; name: string }[] = [
  { text: FAMILY, name: 'family' },
  { text: '👩‍💻', name: 'woman at a laptop' },
  { text: '🐻‍❄️', name: 'polar bear' },
  { text: '👍🏽', name: 'thumbs up' },
  { text: '🎉', name: 'party popper' },
];

/** How long typing has to pause before the count is read out. */
export const SAY_MS = 1000;

/** Built once: making a segmenter is slow next to using one. */
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export const characters = (text: string): string[] => Array.from(graphemes.segment(text), ({ segment }) => segment);

/** A one-line field drops the line breaks at the end of a paste and keeps a space for the others. */
export const asOneLine = (text: string): string => text.replace(/[\r\n]+$/, '').replace(/\r\n|\r|\n/g, ' ');

export const measure = (text: string, unit: Unit): number => (unit === 'characters' ? characters(text).length : text.length);

/** What a field with maxlength keeps of an insertion. Chrome counts code units, and only keeps the two halves of a pair together. */
function fitCodeUnits(text: string, room: number): string {
  const kept = text.slice(0, Math.max(0, room));
  return kept.length < text.length && /[\ud800-\udbff]$/.test(kept) ? kept.slice(0, -1) : kept;
}

/** The whole characters of an insertion that fit. Counted in place, since a skin tone joins the character before it. */
function fitCharacters(head: string, text: string, tail: string): string {
  let kept = '';
  for (const { segment } of graphemes.segment(text)) {
    if (measure(head + kept + segment + tail, 'characters') > LIMIT) break;
    kept += segment;
  }
  return kept;
}

export const fit = (head: string, text: string, tail: string, unit: Unit): string =>
  unit === 'characters' ? fitCharacters(head, text, tail) : fitCodeUnits(text, LIMIT - head.length - tail.length);

/** Where one press of the delete key takes the text back to. */
export const deleteFrom = (head: string, unit: Unit): number =>
  unit === 'characters' ? head.length - (characters(head).at(-1)?.length ?? 0) : Math.max(0, head.length - 1);

/** The character that a cut at this place goes through, or null when the cut falls between two. */
export function cutThrough(text: string, at: number): { start: number; whole: string } | null {
  const hit = graphemes.segment(text).containing(at);
  return hit && hit.index < at ? { start: hit.index, whole: hit.segment } : null;
}

/** Half of a surrogate pair, drawn as the mark a browser shows for it. */
export const shown = (text: string): string => text.replace(/\p{Surrogate}/gu, '\ufffd').replace(/\u200d$/, '');

export const nameOf = (character: string): string => {
  const known = EMOJI.find((emoji) => emoji.text === character);
  if (known) return `the ${known.name}`;
  if (/\p{Extended_Pictographic}/u.test(character)) return shown(character);
  return character === ' ' ? 'a space' : `“${shown(character)}”`;
};
