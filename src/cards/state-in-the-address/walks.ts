export const HOST = 'walks.example';

export const LEVELS = [
  { value: 'all', label: 'All' },
  { value: 'easy', label: 'Easy' },
  { value: 'hard', label: 'Hard' },
] as const;

export const SORTS = [
  { value: 'near', label: 'Nearest' },
  { value: 'short', label: 'Shortest' },
  { value: 'long', label: 'Longest' },
] as const;

export interface View {
  level: (typeof LEVELS)[number]['value'];
  sort: (typeof SORTS)[number]['value'];
}

/** What the page shows when its address says nothing. */
export const START: View = { level: 'all', sort: 'near' };

/** The view the tray sets on both cards. */
export const SAMPLE: View = { level: 'easy', sort: 'short' };

const WALKS = [
  { name: 'Fern Hollow', level: 'easy', km: 5, away: 8 },
  { name: 'Mill Pond', level: 'easy', km: 3, away: 12 },
  { name: 'Kite Hill', level: 'hard', km: 9, away: 15 },
  { name: 'Otter Bank', level: 'easy', km: 2, away: 25 },
  { name: 'Long Ridge', level: 'hard', km: 14, away: 30 },
] as const;

type Walk = (typeof WALKS)[number];

const ORDER: Record<View['sort'], (a: Walk, b: Walk) => number> = {
  near: (a, b) => a.away - b.away,
  short: (a, b) => a.km - b.km,
  long: (a, b) => b.km - a.km,
};

export const walksFor = (view: View): Walk[] =>
  WALKS.filter((walk) => view.level === 'all' || walk.level === view.level).sort(ORDER[view.sort]);

/** The view as a query string, with whatever is at its starting value left out. */
export function toSearch(view: View): string {
  const params = new URLSearchParams();
  if (view.level !== START.level) params.set('level', view.level);
  if (view.sort !== START.sort) params.set('sort', view.sort);
  const query = params.toString();
  return query && `?${query}`;
}

/** The view an address asks for. Anything missing or unknown falls back to the start. */
export function fromSearch(search: string): View {
  const params = new URLSearchParams(search);
  return {
    level: LEVELS.find(({ value }) => value === params.get('level'))?.value ?? START.level,
    sort: SORTS.find(({ value }) => value === params.get('sort'))?.value ?? START.sort,
  };
}

const labelOf = (options: readonly { value: string; label: string }[], value: string) =>
  options.find((option) => option.value === value)?.label ?? '';

export const nameOf = (view: View) => `${labelOf(LEVELS, view.level)}, ${labelOf(SORTS, view.sort)}`;

/** How many choices differ between two views. */
export const changes = (a: View, b: View) => Number(a.level !== b.level) + Number(a.sort !== b.sort);

export const choices = (count: number) => (count === 1 ? '1 choice' : `${count} choices`);
