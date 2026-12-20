export type Mode = 'split' | 'whole';

export type SampleId = 'one' | 'family';

export interface Sample {
  id: SampleId;
  /** The name as its owner writes it. */
  whole: string;
  /** What a first and last name form gets: the given name and the family name, as it asks. */
  first: string;
  last: string;
}

export const SAMPLES: Record<SampleId, Sample> = {
  one: { id: 'one', whole: 'Sukarno', first: 'Sukarno', last: '' },
  family: { id: 'family', whole: 'Kim Min-jun', first: 'Min-jun', last: 'Kim' },
};

export const tidy = (text: string): string => text.trim().replace(/\s+/g, ' ');

export const words = (text: string): number => (tidy(text) === '' ? 0 : tidy(text).split(' ').length);

export const wordCount = (n: number): string => `${n} ${n === 1 ? 'word' : 'words'}`;

/** What people type into a required last name they do not have: the first name again, or a mark. */
const FILLERS = new Set(['x', 'xx', 'n/a', 'none', 'nil', 'fnu', 'lnu', 'unknown']);

export function isFiller(last: string, first: string): boolean {
  const l = tidy(last).toLocaleLowerCase();
  if (l === tidy(first).toLocaleLowerCase()) return true;
  if (!/\p{L}/u.test(l)) return true;
  return FILLERS.has(l);
}
