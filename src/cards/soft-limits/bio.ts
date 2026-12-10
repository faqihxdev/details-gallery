export type Mode = 'cut' | 'keep';

export const LIMIT = 100;

/** What Paste for me pastes: 132 characters, so a hard limit cuts it mid-word. */
export const SAMPLE =
  'Map maker in Leeds. I draw walking routes, teach lettering on Tuesday nights, and reply to every email that starts with a kind word.';

/** How long typing has to pause before the count is read out, as in the GOV.UK character count. */
export const SAY_MS = 1000;

export const characters = (n: number): string => `${n} ${n === 1 ? 'character' : 'characters'}`;

export const countText = (length: number): string =>
  length <= LIMIT ? `${characters(LIMIT - length)} left` : `${characters(length - LIMIT)} too many`;

/** A textarea keeps one character for each line break, whatever the clipboard holds. */
export const asTyped = (text: string): string => text.replace(/\r\n?/g, '\n');

/** The last few words of a text, to quote where a saved bio ends. */
export function ending(text: string, words = 3): string {
  return text.trim().split(/\s+/).slice(-words).join(' ');
}

export const savedText = (length: number): string =>
  length === 1 ? 'Saved 1 character as you wrote it.' : `Saved all ${length} characters as you wrote them.`;
