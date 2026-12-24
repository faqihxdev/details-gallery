/** A step challenge between eight friends. The board shows the top six for a day, a week or a month. */
export type Period = 'today' | 'week' | 'month';

interface Walker {
  name: string;
  steps: Record<Period, number>;
}

/** The visitor's own row, the one to follow. */
export const ME = 'You';

/** Rows on the board. The two people below them are off it. */
export const TOP = 6;

export const PERIODS: readonly { id: Period; label: string; name: string }[] = [
  { id: 'today', label: 'Today', name: 'today' },
  { id: 'week', label: 'Week', name: 'this week' },
  { id: 'month', label: 'Month', name: 'this month' },
];

const WALKERS: readonly Walker[] = [
  { name: 'Mia', steps: { today: 9420, week: 52700, month: 183900 } },
  { name: 'Theo', steps: { today: 8610, week: 61300, month: 214600 } },
  { name: 'Ana', steps: { today: 7950, week: 49100, month: 236200 } },
  { name: 'Jun', steps: { today: 6880, week: 47600, month: 171500 } },
  { name: 'Omar', steps: { today: 6410, week: 38200, month: 196800 } },
  { name: ME, steps: { today: 5870, week: 58900, month: 201400 } },
  { name: 'Raj', steps: { today: 4260, week: 55200, month: 168300 } },
  { name: 'Zoe', steps: { today: 3090, week: 35400, month: 224500 } },
];

/** Everyone, most steps first. */
export const boardFor = (period: Period): Walker[] => [...WALKERS].sort((a, b) => b.steps[period] - a.steps[period]);

export const ordinal = (place: number): string => `${place}${['th', 'st', 'nd', 'rd'][place] ?? 'th'}`;

export function listOf(names: readonly string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
