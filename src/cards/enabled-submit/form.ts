export type FieldId = 'email' | 'terms';

export interface Values {
  email: string;
  terms: boolean;
}

/** In the order they sit on the form, which is the order the summary lists them. */
export const FIELDS: FieldId[] = ['email', 'terms'];

export const LABEL: Record<FieldId, string> = { email: 'Email address', terms: 'Terms' };

export const SAMPLE_EMAIL = 'ada@example.com';

export const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

/** What is wrong with a field, worded the same in the summary and beside the field. */
export function problemWith(id: FieldId, values: Values): string {
  if (id === 'terms') return values.terms ? '' : 'Agree to the terms to join';
  if (values.email.trim() === '') return 'Enter your email address';
  return isEmail(values.email) ? '' : 'Enter a full email address';
}

export const count = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;
