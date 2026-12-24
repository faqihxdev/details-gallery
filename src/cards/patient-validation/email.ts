export const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

export const ERROR_TEXT = 'Not a valid email address.';
export const OK_TEXT = 'Looks right.';
export const HELP_TEXT = 'We send your receipt here.';
