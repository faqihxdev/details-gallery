export type RowId = 'postcode' | 'day' | 'card';

export type Answers = Record<RowId, string>;

export interface Row {
  id: RowId;
  /** The answer's name on the review screen. */
  label: string;
  /** The step that asks for it, and that step's title. */
  step: 1 | 2 | 3;
  title: string;
  help: string;
  /** A fixed list to choose from; without one the answer is typed. */
  options?: readonly string[];
}

export const ROWS: readonly Row[] = [
  { id: 'postcode', label: 'Postcode', step: 1, title: 'Delivery', help: 'Where the parcel goes.' },
  {
    id: 'day',
    label: 'Delivery day',
    step: 2,
    title: 'Delivery day',
    help: 'Any time from 8am to 6pm.',
    options: ['Thu 12 Dec', 'Fri 13 Dec', 'Sat 14 Dec'],
  },
  {
    id: 'card',
    label: 'Payment',
    step: 3,
    title: 'Payment',
    help: 'Charged when the parcel is sent.',
    options: ['Visa 4242', 'Amex 1005'],
  },
];

export const STEPS = ROWS.length;

/** The answers as the visitor reaches the review. The postcode is the old one. */
export const START: Answers = {
  postcode: 'E1 6AN',
  day: 'Thu 12 Dec',
  card: 'Visa 4242',
};

/** The postcode the review should end up with. */
export const RIGHT_POSTCODE = 'N1 9GU';

export const rowOf = (id: RowId): Row => ROWS.find((row) => row.id === id) ?? ROWS[0];

export const tidy = (value: string): string => value.trim().replace(/\s+/g, ' ').toUpperCase();

export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

/** “postcode”, “postcode and payment”, “postcode, delivery day and payment”. */
export const listOf = (ids: RowId[]): string => {
  const names = ids.map((id) => rowOf(id).label.toLowerCase());
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
};

/** What the tray does in each card, one action at a time. */
export type Action = { act: 'change'; row: RowId } | { act: 'clear' } | { act: 'type'; char: string } | { act: 'confirm' };

const typing = (text: string): Action[] => [{ act: 'clear' }, ...[...text].map((char) => ({ act: 'type' as const, char }))];

export const RUN: Record<'restart' | 'inline', Action[]> = {
  restart: [
    { act: 'change', row: 'postcode' },
    ...typing(RIGHT_POSTCODE),
    { act: 'confirm' },
    { act: 'confirm' },
    { act: 'confirm' },
  ],
  inline: [{ act: 'change', row: 'postcode' }, ...typing(RIGHT_POSTCODE), { act: 'confirm' }],
};

/** Pauses before each kind of action, slow enough to follow each card. */
export const PACE = { start: 500, change: 600, clear: 700, type: 150, confirm: 900 } as const;
