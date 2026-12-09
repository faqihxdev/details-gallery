export const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

export const ERROR_TEXT = 'Not a valid email address.';
export const OK_TEXT = 'Looks right.';
export const HELP_TEXT = 'We send your receipt here.';

export type Step = { act: 'type'; text: string } | { act: 'leave' } | { act: 'return' };

export type RunId = 'once' | 'twice';

export const SAMPLE = 'ada@example.com';

/** What the tray types into both fields. The second run leaves half way, then comes back. */
export const RUNS: Record<RunId, Step[]> = {
  once: [{ act: 'type', text: SAMPLE }, { act: 'leave' }],
  twice: [
    { act: 'type', text: 'ada@example' },
    { act: 'leave' },
    { act: 'return' },
    { act: 'type', text: '.com' },
    { act: 'leave' },
  ],
};

/** Pauses before each kind of step, slow enough to read each card's answer. */
export const PACE = { start: 650, key: 180, leave: 650, return: 1500 } as const;
