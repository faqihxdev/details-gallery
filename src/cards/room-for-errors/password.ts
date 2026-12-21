export interface Rule {
  label: string;
  test: (value: string) => boolean;
}

/** What the password needs. The message lists both, so it is always two lines tall. */
export const RULES: readonly Rule[] = [
  { label: '8 or more characters', test: (value) => value.length >= 8 },
  { label: 'At least one number', test: (value) => /\d/.test(value) },
];

export const isStrong = (value: string): boolean => RULES.every((rule) => rule.test(value));

/** What the tray types: long enough, but with no number, so leaving the field shows the message. */
export const SAMPLE = 'sunflower';

/** Pauses in a run from the tray: before the first key, between keys, and how long Save is held down. */
export const PACE = { start: 500, key: 120, aim: 600, hold: 700 } as const;
