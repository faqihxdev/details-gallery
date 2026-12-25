const LINES = ['Flights', 'Hotel', 'Train to Porto', 'Car hire', 'Fuel', 'Food', 'Museums', 'Surf lesson', 'Insurance'];

/** The budget after each round of Sam's edits, one amount for each line. The last round leads back to the first. */
const ROUNDS: readonly (readonly number[])[] = [
  [640, 420, 58, 180, 90, 350, 64, 120, 46],
  [640, 505, 58, 180, 70, 350, 64, 120, 46],
  [640, 505, 58, 180, 70, 310, 104, 120, 46],
  [640, 420, 58, 210, 70, 310, 104, 120, 46],
  [640, 420, 58, 210, 90, 350, 104, 120, 46],
];

/** How long the server takes to answer, in ms. */
export const FETCH_MS = 700;
/** How long a changed number glows, and how long what it was stays beside it, in ms. */
export const GLOW_MS = 2000;
export const TRAIL_MS = 6000;

export interface Change {
  name: string;
  was: number;
  now: number;
}

/** Every number on the page after a round, the total last. */
export function amountsAt(round: number): number[] {
  const lines = ROUNDS[round % ROUNDS.length];
  return [...lines, lines.reduce((sum, amount) => sum + amount, 0)];
}

export const nameAt = (i: number): string => LINES[i] ?? 'Total';

/** What differs between two sets of amounts, which is all the page needs to mark a change. */
export function changesBetween(before: readonly number[], after: readonly number[]): Map<number, Change> {
  const changes = new Map<number, Change>();
  after.forEach((now, i) => {
    if (now !== before[i]) changes.set(i, { name: nameAt(i), was: before[i], now });
  });
  return changes;
}

export const money = (amount: number): string => `€${amount.toLocaleString('en')}`;

export function listOf(names: string[]): string {
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export const count = (n: number): string => (n === 1 ? '1 number' : `${n} numbers`);
