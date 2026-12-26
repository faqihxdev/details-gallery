/** How long a load may run before the With card shows its spinner. */
export const DELAY_MS = 400;

/** Once shown, the With card's spinner stays at least this long. */
export const MIN_SHOW_MS = 600;

/** A spinner seen for less than this reads as a flicker, not as progress. */
export const FLASH_MS = 300;

export type LoadChoice = '150' | '500' | '1000' | '2000' | 'random';

export const LOAD_CHOICES: { id: LoadChoice; label: string }[] = [
  { id: '150', label: '150 ms' },
  { id: '500', label: '500 ms' },
  { id: '1000', label: '1 s' },
  { id: '2000', label: '2 s' },
  { id: 'random', label: 'Random' },
];

const RANDOM_MIN = 100;
const RANDOM_MAX = 3000;

/** Spread evenly on a log scale, so quick loads come up about as often as they do in a real app. */
export function loadMs(choice: LoadChoice): number {
  if (choice !== 'random') return Number(choice);
  const lo = Math.log(RANDOM_MIN);
  const hi = Math.log(RANDOM_MAX);
  return Math.round(Math.exp(lo + Math.random() * (hi - lo)) / 10) * 10;
}

export const time = (ms: number): string =>
  ms < 1000 ? `${Math.round(ms)}\u00a0ms` : `${(ms / 1000).toFixed(1)}\u00a0s`;

export interface Person {
  name: string;
  initials: string;
  statuses: string[];
}

/** Each refresh moves everyone on to their next status, so a load visibly changes something. */
export const PEOPLE: Person[] = [
  { name: 'Amara Osei', initials: 'AO', statuses: ['Online', 'In a meeting', 'Away'] },
  { name: 'Jonas Berg', initials: 'JB', statuses: ['Away', 'Online', 'Online', 'In a meeting'] },
  { name: 'Mei Tanaka', initials: 'MT', statuses: ['In a meeting', 'Away', 'Online'] },
  { name: 'Rui Costa', initials: 'RC', statuses: ['Online', 'Online', 'Away'] },
];

export const statusOf = (person: Person, version: number): string =>
  person.statuses[version % person.statuses.length];
