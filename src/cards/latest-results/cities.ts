export interface City {
  name: string;
  country: string;
}

export const CITIES: City[] = [
  { name: 'Aberdeen', country: 'Scotland' },
  { name: 'Bath', country: 'England' },
  { name: 'Belfast', country: 'Northern Ireland' },
  { name: 'Berlin', country: 'Germany' },
  { name: 'Bern', country: 'Switzerland' },
  { name: 'Birmingham', country: 'England' },
  { name: 'Bordeaux', country: 'France' },
  { name: 'Boston', country: 'United States' },
  { name: 'Bradford', country: 'England' },
  { name: 'Brighton', country: 'England' },
  { name: 'Brisbane', country: 'Australia' },
  { name: 'Bristol', country: 'England' },
  { name: 'Brussels', country: 'Belgium' },
  { name: 'Cairo', country: 'Egypt' },
  { name: 'Calgary', country: 'Canada' },
  { name: 'Cambridge', country: 'England' },
  { name: 'Canterbury', country: 'England' },
  { name: 'Cape Town', country: 'South Africa' },
  { name: 'Caracas', country: 'Venezuela' },
  { name: 'Cardiff', country: 'Wales' },
  { name: 'Carlisle', country: 'England' },
  { name: 'Cartagena', country: 'Colombia' },
  { name: 'Chester', country: 'England' },
  { name: 'Chicago', country: 'United States' },
  { name: 'Copenhagen', country: 'Denmark' },
  { name: 'Cork', country: 'Ireland' },
  { name: 'Coventry', country: 'England' },
  { name: 'Derby', country: 'England' },
  { name: 'Dublin', country: 'Ireland' },
  { name: 'Dundee', country: 'Scotland' },
  { name: 'Durham', country: 'England' },
  { name: 'Edinburgh', country: 'Scotland' },
  { name: 'Exeter', country: 'England' },
  { name: 'Galway', country: 'Ireland' },
  { name: 'Geneva', country: 'Switzerland' },
  { name: 'Genoa', country: 'Italy' },
  { name: 'Glasgow', country: 'Scotland' },
  { name: 'Gloucester', country: 'England' },
  { name: 'Hull', country: 'England' },
  { name: 'Inverness', country: 'Scotland' },
  { name: 'Leeds', country: 'England' },
  { name: 'Leicester', country: 'England' },
  { name: 'Lincoln', country: 'England' },
  { name: 'Lisbon', country: 'Portugal' },
  { name: 'Liverpool', country: 'England' },
  { name: 'London', country: 'England' },
  { name: 'Lyon', country: 'France' },
  { name: 'Madrid', country: 'Spain' },
  { name: 'Manchester', country: 'England' },
  { name: 'Marseille', country: 'France' },
  { name: 'Melbourne', country: 'Australia' },
  { name: 'Milan', country: 'Italy' },
  { name: 'Montreal', country: 'Canada' },
  { name: 'Munich', country: 'Germany' },
  { name: 'Nairobi', country: 'Kenya' },
  { name: 'Newcastle', country: 'England' },
  { name: 'Norwich', country: 'England' },
  { name: 'Nottingham', country: 'England' },
  { name: 'Oslo', country: 'Norway' },
  { name: 'Oxford', country: 'England' },
  { name: 'Paris', country: 'France' },
  { name: 'Perth', country: 'Australia' },
  { name: 'Plymouth', country: 'England' },
  { name: 'Porto', country: 'Portugal' },
  { name: 'Portsmouth', country: 'England' },
  { name: 'Prague', country: 'Czechia' },
  { name: 'Preston', country: 'England' },
  { name: 'Rome', country: 'Italy' },
  { name: 'Seville', country: 'Spain' },
  { name: 'Sheffield', country: 'England' },
  { name: 'Southampton', country: 'England' },
  { name: 'Stockholm', country: 'Sweden' },
  { name: 'Swansea', country: 'Wales' },
  { name: 'Sydney', country: 'Australia' },
  { name: 'Toronto', country: 'Canada' },
  { name: 'Valencia', country: 'Spain' },
  { name: 'Vienna', country: 'Austria' },
  { name: 'York', country: 'England' },
];

/** Both boxes wait this long after the last key before they search. */
export const DEBOUNCE_MS = 200;

/** The list has room for this many rows; a longer answer ends with a count of the rest. */
export const ROWS = 4;

/** Requests the lane can show at once: the latest few. */
export const LANE_ROWS = 3;

/** The lane's time scale is never shorter than this, so a quick answer still reads as quick. */
export const LANE_MIN_MS = 2800;

/** The pretend server is slowest for short searches, which match the most. */
const LATENCY_BY_LENGTH = [0, 2400, 2000, 1600, 1200, 900];
const FASTEST_MS = 500;
const JITTER_MS = 60;

export const normalise = (query: string): string => query.trim().toLowerCase();

export function match(query: string): City[] {
  const q = normalise(query);
  return q ? CITIES.filter((city) => city.name.toLowerCase().startsWith(q)) : [];
}

/** The same search always takes the same time, so both boxes race on equal terms. */
export function latencyFor(query: string): number {
  const q = normalise(query);
  let hash = 0;
  for (const char of q) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  const base = LATENCY_BY_LENGTH[q.length] ?? FASTEST_MS;
  return base + (hash % (JITTER_MS * 2 + 1)) - JITTER_MS;
}

export interface Request {
  latency: number;
  response: Promise<City[]>;
}

/** A pretend fetch: answers after `latencyFor(query)`, or rejects if the signal aborts first. */
export function send(query: string, signal: AbortSignal): Request {
  const latency = latencyFor(query);
  const response = new Promise<City[]>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve(match(query));
    }, latency);
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    signal.addEventListener('abort', stop, { once: true });
  });
  return { latency, response };
}

export const count = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;

export const ordinal = (n: number): string => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

/** What the tray types: a letter, a pause, two more, a pause, the rest. Each pause outlasts the wait before a search. */
export const WORDS: string[][] = [
  ['c', 'ar', 'diff'],
  ['b', 'ri', 'stol'],
  ['s', 'wa', 'nsea'],
];

export const PACE = { start: 250, key: 90, pause: 420 } as const;
