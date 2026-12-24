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
