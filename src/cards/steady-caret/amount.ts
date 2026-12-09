/** The most digits the field holds: 999,999,999. */
export const MAX_DIGITS = 9;

export const START = '12,500';

export const digitsOf = (text: string): string => text.replace(/\D/g, '');

export function format(digits: string): string {
  const kept = digits.replace(/^0+(?=\d)/, '').slice(0, MAX_DIGITS);
  return kept.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** How many digits sit before a caret at `at`, once format() has dropped any leading zeros. */
export function digitsBefore(raw: string, at: number): number {
  const before = digitsOf(raw.slice(0, at)).length;
  const all = digitsOf(raw);
  const dropped = all.length - all.replace(/^0+(?=\d)/, '').length;
  return Math.max(0, before - dropped);
}

/** Where the caret goes to sit just after the nth digit of a formatted value. */
export function caretAfter(value: string, n: number): number {
  if (n <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] >= '0' && value[i] <= '9' && ++seen === n) return i + 1;
  }
  return value.length;
}

export type Mode = 'jump' | 'steady';

/**
 * What a key did: `moved`, the commas moved under the caret; `jumped`, the caret ended up
 * away from the digit typed; `ignored`, the key changed no digit; `stepped`, Backspace or
 * Delete went past a comma to the digit beside it; `full`, the field already held nine digits.
 */
export type Effect = 'plain' | 'moved' | 'jumped' | 'ignored' | 'stepped' | 'full';

export interface Result {
  value: string;
  caret: number;
  effect: Effect;
  /** The caret ended up away from the digit it was by. */
  jumped: boolean;
}

/**
 * Reformats what the browser left in the field after a key. The jump mode does what a plain
 * formatter does: it writes the new value back, and the browser puts the caret at the end
 * whenever that value differs from what was in the field. The steady mode counts the digits
 * before the caret and puts it back after the same number of digits.
 */
export function reformat(mode: Mode, before: string, raw: string, at: number, deleting: boolean): Result {
  const n = digitsBefore(raw, at);
  const digits = digitsOf(raw);

  if (mode === 'steady' && digits.replace(/^0+(?=\d)/, '').length > MAX_DIGITS) {
    return { value: before, caret: caretAfter(before, n - 1), effect: 'full', jumped: false };
  }

  const value = format(digits);
  const steady = caretAfter(value, Math.min(n, digitsOf(value).length));
  const caret = mode === 'steady' ? steady : value === raw ? at : value.length;
  const jumped = caret !== steady;

  let effect: Effect = value === raw ? 'plain' : 'moved';
  if (deleting && digitsOf(value) === digitsOf(before)) effect = 'ignored';
  else if (jumped) effect = 'jumped';
  return { value, caret, effect, jumped };
}

/**
 * Backspace or Delete with a comma on that side of the caret: the steady field removes the
 * digit past the comma instead of the comma, which formatting would only put back.
 */
export function stepOver(value: string, at: number, forward: boolean): Result | null {
  const comma = forward ? at : at - 1;
  if (value[comma] !== ',') return null;
  const digit = forward ? comma + 1 : comma - 1;
  if (digit < 0 || digit >= value.length) return null;
  const raw = value.slice(0, digit) + value.slice(digit + 1);
  const n = digitsBefore(value, forward ? at : digit);
  const next = format(digitsOf(raw));
  const caret = caretAfter(next, Math.min(n, digitsOf(next).length));
  return { value: next, caret, effect: 'stepped', jumped: false };
}

export type RunId = 'fix' | 'comma';

export interface Run {
  /** The caret's place in START: just after the 5, or just after the comma. */
  at: number;
  keys: string[];
  /** What the person meant to end up with. */
  goal: string;
  done: string;
}

export const RUNS: Record<RunId, Run> = {
  fix: { at: 4, keys: ['Backspace', '7'], goal: '12,700', done: 'Changed the 5 to a 7' },
  comma: { at: 3, keys: ['Backspace'], goal: '1,500', done: 'Pressed Backspace just after the comma' },
};

/** Pauses before each step, slow enough to watch where each caret goes. */
export const PACE = { start: 500, place: 900, key: 900 } as const;
