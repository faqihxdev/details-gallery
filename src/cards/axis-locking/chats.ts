export interface Chat {
  id: string;
  name: string;
  line: string;
}

export const CHATS: readonly Chat[] = [
  { id: 'mia', name: 'Mia', line: 'See you at seven' },
  { id: 'ravi', name: 'Ravi', line: 'I left the keys with Jun' },
  { id: 'elif', name: 'Elif', line: 'Did you book the table?' },
  { id: 'tom', name: 'Tom', line: 'Thanks, got it' },
  { id: 'noor', name: 'Noor', line: 'The train is ten minutes late' },
  { id: 'kai', name: 'Kai', line: 'Sent you the photos' },
  { id: 'ana', name: 'Ana', line: 'Happy birthday!' },
  { id: 'leo', name: 'Leo', line: 'Can I borrow the drill?' },
  { id: 'yuki', name: 'Yuki', line: 'Lunch on Friday?' },
  { id: 'sam', name: 'Sam', line: 'Running late, start without me' },
  { id: 'ines', name: 'Ines', line: 'The cat is fine' },
  { id: 'omar', name: 'Omar', line: 'Call me when you land' },
];

/** How far a finger moves, in px, before its direction is decided. */
export const DECIDE_AT = 8;
/** How far sideways, in px, a row has to be when it is let go for it to be archived. */
export const ARCHIVE_AT = 80;

export type Stroke = 'scroll' | 'swipe';

/** How far the thumb that plays by itself travels along the way it means to go, in px. */
export const LENGTH: Record<Stroke, number> = { scroll: 180, swipe: 130 };

/**
 * Where that thumb is, from where it went down, at `t` from 0 to 1. A thumb turns about its joint,
 * so it sets off nearly straight and bends away. `slant` is the angle between the way it means to
 * go and where it ends up.
 */
export function thumbAt(stroke: Stroke, slant: number, t: number): { dx: number; dy: number } {
  const along = LENGTH[stroke] * t;
  const across = LENGTH[stroke] * Math.tan((slant * Math.PI) / 180) * t ** 1.35;
  return stroke === 'scroll' ? { dx: across, dy: -along } : { dx: -along, dy: -across };
}
