export interface Room {
  id: string;
  name: string;
  people: number;
  /** Start time, in minutes past midnight. */
  started: number;
}

export type Sort = 'people' | 'newest' | 'name';

export const SORTS: { id: Sort; label: string; said: string }[] = [
  { id: 'people', label: 'Most people', said: 'Sorted by most people.' },
  { id: 'newest', label: 'Newest', said: 'Sorted by newest.' },
  { id: 'name', label: 'A to Z', said: 'Sorted A to Z.' },
];

const ROOMS: Room[] = [
  { id: 'board', name: 'Board update', people: 9, started: 600 },
  { id: 'design', name: 'Design team', people: 5, started: 570 },
  { id: 'hiring', name: 'Hiring panel', people: 3, started: 615 },
  { id: 'coffee', name: 'Coffee corner', people: 2, started: 620 },
];

const ORDER: Record<Sort, (a: Room, b: Room) => number> = {
  people: (a, b) => b.people - a.people,
  newest: (a, b) => b.started - a.started,
  name: (a, b) => a.name.localeCompare(b.name, 'en'),
};

export const sorted = (by: Sort) => [...ROOMS].sort(ORDER[by]);

export const clock = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
