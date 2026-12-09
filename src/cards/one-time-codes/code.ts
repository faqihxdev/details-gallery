export const LENGTH = 6;

/** The code the message carries, and the only one either card accepts. */
export const CODE = '482913';

/** How the message writes it, and so what Copy code and Paste for me put in. */
export const SHOWN = '482 913';

export const SENDER = 'details.gallery';

export const LABEL = 'Verification code';
export const HELP_TEXT = 'Six digits, from the text we sent you.';
export const OK_TEXT = 'Code accepted.';
export const ERROR_TEXT = 'That code doesn’t match the message.';
export const SHORT_TEXT = 'Enter all six digits.';

export const onlyDigits = (text: string): string => text.replace(/\D/g, '');

export const count = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;

/** Quotes what was pasted, cut short so a long message fits on the hint line. */
export const quote = (text: string, max = 24): string => {
  const flat = text.replace(/\s+/g, ' ').trim();
  return `“${flat.length > max ? `${flat.slice(0, max - 1)}…` : flat}”`;
};
