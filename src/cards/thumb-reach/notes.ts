export interface Note {
  id: number;
  title: string;
  line: string;
  fresh?: boolean;
}

export const NOTES: readonly Note[] = [
  { id: 1, title: 'Groceries', line: 'Oat milk, eggs, basil' },
  { id: 2, title: 'Lisbon trip', line: 'Book the tram tour' },
  { id: 3, title: 'Book club', line: 'Chapter 7 by Thursday' },
  { id: 4, title: 'Gift ideas', line: 'A scarf for Sam' },
  { id: 5, title: 'Recipes', line: 'Lemon pasta, twice' },
  { id: 6, title: 'Garden', line: 'Water the tomatoes' },
];

/** Timings in ms. The reach that fails stretches, the grip shifts, then the thumb lands. */
export const PACE = {
  reach: 320,
  stretch: 420,
  hold: 200,
  shift: 560,
  land: 260,
  press: 140,
  linger: 480,
  settle: 520,
  still: 1400,
} as const;
