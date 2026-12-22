export type Mode = 'plain' | 'wrapped';

export interface Message {
  id: number;
  /** Who wrote it. The visitor is You. */
  name: string;
  text: string;
}

/** How a message was laid out, in pixels and lines. */
export interface Reading {
  /** How far its longest line runs past the bubble. */
  over: number;
  /** Whether a line is too long for its room, even if the bubble’s padding still holds it. */
  tight: boolean;
  /** How far it is from the bubble to the edge of the chat, on the side the line runs to. */
  room: number;
  /** Where that puts it against what sits beside the bubble. */
  neighbour: 'under Like' | 'over the initial';
  /** The lines that end in the middle of a string that has nowhere else to break. */
  broken: number[];
}

export const YOU = 'You';
export const MAX_MESSAGE = 300;

export const SEED: readonly Omit<Message, 'id'>[] = [
  { name: 'Theo', text: 'Flights are booked! Who has the photos from last year?' },
  { name: 'Ines', text: 'https://photos.example/album/AF1QipNz7vLk2RtYb9XwHcDq4mSfJgE8uKoP3sTaViZl5' },
];

export const SAMPLES = [
  { label: 'A sentence', said: 'a sentence', text: 'Landed early, so I will wait at the café beside the station.' },
  { label: 'A link', said: 'a link', text: 'Our flat: https://maps.example/place?q=Rua_das_Flores_28_Lisboa&share=8fK2mQxZ71LrTnPw' },
  { label: 'A file name', said: 'a file name', text: 'boarding_passes_lisbon_28_december_all_four_seats_final.pdf' },
] as const;

/** The longest stretch of a word with no hyphen or question mark, after which a line can break. */
const longestRun = (word: string) => Math.max(...word.split(/[-?]/).map((run) => run.length));

/** What to call the string in a message that is hardest to fit on a line. */
export function nounOf(text: string): string {
  const longest = text
    .split(/\s+/)
    .reduce((a, b) => (longestRun(b) > longestRun(a) ? b : a), '')
    .replace(/^[("'“<[]+|[)"'”>\].,;:!?]+$/g, '');
  if (/^(https?:\/\/|www\.)/i.test(longest)) return 'link';
  if (/^[^@]+@[^@]+\.[^@]+$/.test(longest)) return 'email address';
  if (/\.([a-z][a-z0-9]{1,4}|[A-Z]{2,4})$/.test(longest)) return 'file name';
  return 'long word';
}

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/**
 * Where each line starts, as character positions, in a hidden copy of the text with one span
 * for each character. offsetTop is used and not a rectangle, as a card still being dealt is
 * turned and scaled.
 */
function lineStarts(text: HTMLElement, width: string, wrap: 'normal' | 'anywhere'): number[] {
  const copy = document.createElement('p');
  copy.className = text.className;
  copy.setAttribute('aria-hidden', 'true');
  copy.style.cssText = `position:absolute;visibility:hidden;width:${width};overflow-wrap:${wrap}`;
  for (const { segment } of graphemes.segment(text.textContent ?? '')) {
    const span = document.createElement('span');
    span.textContent = segment;
    copy.append(span);
  }
  text.after(copy);
  const starts: number[] = [];
  let top = -Infinity;
  [...copy.children].forEach((span, i) => {
    if (!span.textContent?.trim()) return;
    const y = (span as HTMLElement).offsetTop;
    if (y > top + 4) {
      starts.push(i);
      top = y;
    }
  });
  copy.remove();
  return starts;
}

/** The lines that end where the text has no break of its own: no space, hyphen or similar. */
export function brokenLines(text: HTMLElement): number[] {
  // With no width at all, text breaks at every place it can.
  const natural = new Set(lineStarts(text, '0', 'normal'));
  return lineStarts(text, getComputedStyle(text).width, 'anywhere')
    .map((start, line) => (natural.has(start) ? -1 : line - 1))
    .filter((line) => line >= 0);
}
