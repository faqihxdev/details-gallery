/** How a card treats Backspace in an empty text box: the library default, or the detail. */
export type Mode = 'at-once' | 'two-step';

export const RECIPIENTS: readonly string[] = ['Ana Ruiz', 'Ben Okafor', 'Chloé Martin'];

export const SUBJECT = 'Launch notes';

/** The partial name the tray types, then deletes with one held Backspace. */
export const TYPED = 'Dan';

/** The tray's pace in ms: a typed letter, the pause before Backspace, and the key's repeat while held. */
export const PACE = { start: 260, key: 190, think: 560, repeat: 150 } as const;

/** Repeats the tray's held Backspace sends after the first press: enough for the letters, and two more. */
export const HELD_REPEATS = TYPED.length - 1 + 2;

export function recipients(n: number): string {
  if (n === 0) return 'No recipients';
  return n === 1 ? '1 recipient' : `${n} recipients`;
}

/** "Ana Ruiz", "Ana Ruiz and Ben Okafor", "Ana Ruiz, Ben Okafor and Chloé Martin". */
export function listOf(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
