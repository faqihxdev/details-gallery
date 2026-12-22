export type Mode = 'text' | 'matched';

/** Every page of keys a drawn keyboard can show. */
export type Page = 'letters' | 'symbols' | 'moreSymbols' | 'emailLetters' | 'emailSymbols' | 'decimal' | 'phone' | 'phoneSymbols';

export interface Key {
  /** The character it types, or what it does: back, shift, next or a page to switch to. */
  id: string;
  label?: string;
  /** The letters a phone prints beside a digit. */
  sub?: string;
  icon?: 'back' | 'shift';
  /** Its width against a letter key's. */
  grow?: number;
  dim?: boolean;
  /** Drawn for the look of the keyboard; it does nothing here. */
  idle?: boolean;
}

const chars = (text: string): Key[] => [...text].map((id) => ({ id }));
const page = (to: Page, label: string, grow = 1.45): Key => ({ id: to, label, grow, dim: true });

const SPACE: Key = { id: ' ', label: 'space', grow: 5 };
const NEXT: Key = { id: 'next', label: 'next', grow: 2, dim: true };
const BACK: Key = { id: 'back', icon: 'back', grow: 1.45, dim: true };
const SHIFT: Key = { id: 'shift', icon: 'shift', grow: 1.45, dim: true, idle: true };
const MORE: Key = { id: 'more', label: '#+=', grow: 1.45, dim: true, idle: true };
const PAD_BACK: Key = { id: 'back', icon: 'back', dim: true };

const LETTER_ROWS: Key[][] = [chars('qwertyuiop'), chars('asdfghjkl'), [SHIFT, ...chars('zxcvbnm'), BACK]];
const DIGITS: Key[][] = [chars('123'), chars('456'), chars('789')];
const PHONE_DIGITS: Key[][] = [
  [{ id: '1' }, { id: '2', sub: 'ABC' }, { id: '3', sub: 'DEF' }],
  [{ id: '4', sub: 'GHI' }, { id: '5', sub: 'JKL' }, { id: '6', sub: 'MNO' }],
  [{ id: '7', sub: 'PQRS' }, { id: '8', sub: 'TUV' }, { id: '9', sub: 'WXYZ' }],
];

/** The keyboards, laid out as an iPhone draws them. */
export const PAGES: Record<Page, Key[][]> = {
  letters: [...LETTER_ROWS, [page('symbols', '123', 2), SPACE, NEXT]],
  symbols: [
    chars('1234567890'),
    chars('-/:;()$&@"'),
    [page('moreSymbols', '#+='), ...chars(".,?!'"), BACK],
    [page('letters', 'ABC', 2), SPACE, NEXT],
  ],
  moreSymbols: [
    chars('[]{}#%^*+='),
    chars('_\\|~<>€£¥•'),
    [page('symbols', '123'), ...chars(".,?!'"), BACK],
    [page('letters', 'ABC', 2), SPACE, NEXT],
  ],
  emailLetters: [
    ...LETTER_ROWS,
    [page('emailSymbols', '123', 2), { ...SPACE, grow: 2.6 }, { id: '@', grow: 1.2 }, { id: '.', grow: 1.2 }, NEXT],
  ],
  emailSymbols: [
    chars('1234567890'),
    chars('$!~&=#[]'),
    [MORE, ...chars('_-+'), BACK],
    [page('emailLetters', 'ABC', 2), { ...SPACE, grow: 2.6 }, { id: '@', grow: 1.2 }, { id: '.', grow: 1.2 }, NEXT],
  ],
  decimal: [...DIGITS, [{ id: '.' }, { id: '0' }, PAD_BACK]],
  phone: [...PHONE_DIGITS, [{ id: 'phoneSymbols', label: '+ * #', dim: true }, { id: '0' }, PAD_BACK]],
  phoneSymbols: [
    ...PHONE_DIGITS,
    [{ id: 'phone', label: '123', dim: true }, ...chars('+*#'), PAD_BACK],
  ],
};

export const isPage = (id: string): id is Page => id in PAGES;

const keysOn = (on: Page): string[] => PAGES[on].flat().flatMap((key) => (key.idle ? [] : key.id));

/** The switches between a page and the nearest one with this character, or null when no page has it. */
export function route(from: Page, char: string): Page[] | null {
  const ways: Page[][] = [[from]];
  const seen = new Set<Page>([from]);
  for (const way of ways) {
    const keys = keysOn(way[way.length - 1]);
    if (keys.includes(char)) return way.slice(1);
    for (const to of keys.filter(isPage)) {
      if (!seen.has(to)) ways.push([...way, to]);
      seen.add(to);
    }
  }
  return null;
}

export interface Field {
  name: 'amount' | 'phone' | 'email';
  label: string;
  /** What the tray types, and what the placeholder shows. */
  sample: string;
  /** The keyboard the With field opens, and how its markup asks for it. */
  opens: Page;
  type: 'text' | 'tel' | 'email';
  inputmode?: 'decimal';
  attribute: string;
  /** What the With keyboard is called, for screen readers. */
  spoken: string;
  done: RegExp;
}

export const FIELDS: readonly Field[] = [
  {
    name: 'amount',
    label: 'Amount',
    sample: '12.50',
    opens: 'decimal',
    type: 'text',
    inputmode: 'decimal',
    attribute: 'inputmode="decimal"',
    spoken: 'A number keypad with a decimal point opened.',
    done: /^\d+([.,]\d{1,2})?$/,
  },
  {
    name: 'phone',
    label: 'Phone',
    sample: '91234567',
    opens: 'phone',
    type: 'tel',
    attribute: 'type="tel"',
    spoken: 'A phone keypad opened.',
    done: /^\+?[\d\s()-]{7,}$/,
  },
  {
    name: 'email',
    label: 'Email',
    sample: 'jo@example.com',
    opens: 'emailLetters',
    type: 'email',
    attribute: 'type="email"',
    spoken: 'A letter keyboard with @ and a full stop opened.',
    done: /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i,
  },
];

/** The tray's pace between taps, in ms. Both cards tap at the same pace. */
export const PACE = { start: 420, tap: 170 };
