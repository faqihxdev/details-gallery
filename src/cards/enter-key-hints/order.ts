export type Mode = 'unset' | 'hinted';

/** What Enter does in a field, spelled as enterkeyhint spells it. */
type Act = 'search' | 'next' | 'done' | 'send';

/** What the drawn Enter key says: the phone's own label, or the hint. */
export type Face = Act | 'return';

/** Some phone keyboards write the hint as a word, others draw a symbol for it. */
export type Look = 'words' | 'symbols';

export interface Field {
  name: string;
  /** What it says while empty. */
  placeholder: string;
  sample: string;
  act: Act;
}

export const FIELDS: readonly Field[] = [
  { name: 'Search the menu', placeholder: 'Search the menu', sample: 'noodles', act: 'search' },
  { name: 'Name', placeholder: 'Name', sample: 'Jo Tan', act: 'next' },
  { name: 'Table', placeholder: 'Number', sample: '12', act: 'done' },
  { name: 'Message to the kitchen', placeholder: 'Message', sample: 'No peanuts', act: 'send' },
];

const MENU = [
  'Beef noodles',
  'Prawn noodles',
  'Sesame noodles',
  'Chicken rice',
  'Fried rice',
  'Tofu soup',
  'Prawn dumplings',
  'Pork dumplings',
  'Iced tea',
  'Lime soda',
];

export const dishes = (query: string): number =>
  MENU.filter((dish) => dish.toLowerCase().includes(query.trim().toLowerCase())).length;

export const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'] as const;

export const SYMBOLS: Record<Face, string> = {
  return: 'M13 3.5v5H3.5M6.7 5.3 3.5 8.5l3.2 3.2',
  search: 'M11 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M10 10l3.2 3.2',
  next: 'M2.5 8h8M7.3 4.8 10.5 8l-3.2 3.2M13.3 4v8',
  done: 'M3 8.6l3.3 3.3L13 4.6',
  send: 'M2.8 3.2 13.6 8 2.8 12.8 4.4 8ZM4.4 8h4.4',
};

/** The symbols in words, for screen readers. */
export const SYMBOL_NAMES: Record<Face, string> = {
  return: 'a bent arrow',
  search: 'a magnifier',
  next: 'an arrow to a line',
  done: 'a tick',
  send: 'a paper plane',
};

/** The tray's run through both cards: a number opens that field, Enter presses the key. */
export const RUN: readonly (number | 'enter')[] = ['enter', 1, 'enter', 'enter', 3, 'enter'];

/** Between the tray's steps, in ms: long enough to read the key before it is pressed. */
export const PACE = 1000;
