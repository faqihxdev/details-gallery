export type Mode = 'end' | 'middle';

export interface FileItem {
  name: string;
  /** What a result calls it. */
  said: string;
  isLease?: boolean;
}

export const FILES: readonly FileItem[] = [
  { name: 'Floor-plan.png', said: 'the floor plan' },
  { name: 'Harbour-Street-14-inventory-move-in.pdf', said: 'the move-in inventory' },
  { name: 'Harbour-Street-14-inventory-move-out.pdf', said: 'the move-out inventory' },
  { name: 'Harbour-Street-14-lease-agreement-v1-unsigned.pdf', said: 'v1, unsigned', isLease: true },
  { name: 'Harbour-Street-14-lease-agreement-v2-signed.pdf', said: 'v2, signed', isLease: true },
  { name: 'Harbour-Street-14-lease-agreement-v2-unsigned.pdf', said: 'v2, unsigned', isLease: true },
];

/** The file the visitor is asked to attach. */
export const GOAL = FILES[4];

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const charactersOf = (text: string): string[] => Array.from(graphemes.segment(text), ({ segment }) => segment);

const MOST = 16;
const LEAST = 8;
const NO_WORDS = 12;

/**
 * The end of a name that stays in view. It starts at the start of a word where it can, since a
 * fixed count of 10 would show "signed.pdf" for an unsigned file.
 */
export function endOf(name: string): string {
  const all = charactersOf(name);
  const dot = all.lastIndexOf('.');
  const last = Math.min(all.length - LEAST, dot < 0 ? all.length : dot);
  for (let start = Math.max(1, all.length - MOST); start <= last; start += 1) {
    if (/^[\s._-]$/.test(all[start - 1])) return all.slice(start).join('');
  }
  return all.slice(all.length - Math.min(NO_WORDS, Math.floor(all.length / 2))).join('');
}

let pen: CanvasRenderingContext2D | null = null;

/** What an ellipsis leaves of a name in this much room, measured in the element's own font. */
export function shortened(name: string, room: number, el: Element): string {
  pen ??= document.createElement('canvas').getContext('2d');
  if (!pen) return name;
  pen.font = getComputedStyle(el).font;
  let kept = '';
  for (const character of charactersOf(name)) {
    if (pen.measureText(`${kept}${character}…`).width > room) break;
    kept += character;
  }
  return `${kept}…`;
}

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
export const count = (n: number): string => NUMBERS[n] ?? String(n);
