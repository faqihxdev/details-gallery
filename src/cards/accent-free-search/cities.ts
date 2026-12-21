export interface City {
  name: string;
  country: string;
}

/** Cities a world clock might offer, many of them written with accents. Sorted by name. */
export const CITIES: City[] = [
  { name: 'A Coruña', country: 'Spain' },
  { name: 'Asunción', country: 'Paraguay' },
  { name: 'Bogotá', country: 'Colombia' },
  { name: 'Brasília', country: 'Brazil' },
  { name: 'Córdoba', country: 'Argentina' },
  { name: 'Düsseldorf', country: 'Germany' },
  { name: 'İzmir', country: 'Turkey' },
  { name: 'Kraków', country: 'Poland' },
  { name: 'Lagos', country: 'Nigeria' },
  { name: 'Lima', country: 'Peru' },
  { name: 'Łódź', country: 'Poland' },
  { name: 'Malmö', country: 'Sweden' },
  { name: 'Manila', country: 'Philippines' },
  { name: 'Medellín', country: 'Colombia' },
  { name: 'Montréal', country: 'Canada' },
  { name: 'Oslo', country: 'Norway' },
  { name: 'Reykjavík', country: 'Iceland' },
  { name: 'Salvador', country: 'Brazil' },
  { name: 'Santiago', country: 'Chile' },
  { name: 'São Paulo', country: 'Brazil' },
  { name: 'São Tomé', country: 'São Tomé and Príncipe' },
  { name: 'Sapporo', country: 'Japan' },
  { name: 'Toronto', country: 'Canada' },
  { name: 'Tromsø', country: 'Norway' },
  { name: 'Zürich', country: 'Switzerland' },
];

/** Rows in each list, so both windows stay the same height whatever the search finds. */
export const ROWS = 6;

/** What Type it for me types, in turn. */
export const WORDS = ['sao', 'zurich', 'lodz', 'izmir'];

export const PACE = { start: 250, key: 170 } as const;

/** How long typing has to pause before the count is read out, so each key is not talked over. */
export const SAY_AFTER_MS = 600;

/** Letters that are letters of their own in Unicode, with no accent for NFD to split off. */
const OWN_LETTERS: Record<string, string> = { ø: 'o', ł: 'l', đ: 'd', ß: 'ss', æ: 'ae', œ: 'oe' };

/** Folds one character to what the search compares: lower case, accents dropped. */
function foldChar(char: string): string {
  const lower = char.toLowerCase();
  return [...lower.normalize('NFD').replace(/\p{M}/gu, '')].map((c) => OWN_LETTERS[c] ?? c).join('');
}

export function fold(text: string): string {
  return [...text].map(foldChar).join('');
}

export interface Match {
  city: City;
  /** Where the match sits in the name as written, so the highlight keeps its accents. */
  start: number;
  end: number;
}

/** The usual hand-built filter: lower-case both sides and call includes(). */
export function plainMatch(city: City, query: string): Match | null {
  const q = query.toLowerCase();
  if (!q) return null;
  const at = city.name.toLowerCase().indexOf(q);
  if (at === -1) return null;
  // toLowerCase can lengthen a name (İ becomes i and a dot), so map back one character at a time.
  const lower = [...city.name].map((c) => c.toLowerCase());
  return spanOf(city, lower, at, q.length);
}

/** Compares letters without their accents or case, and maps the match back to the name as written. */
export function foldedMatch(city: City, query: string): Match | null {
  const q = fold(query);
  if (!q) return null;
  const parts = [...city.name].map(foldChar);
  const at = parts.join('').indexOf(q);
  if (at === -1) return null;
  return spanOf(city, parts, at, q.length);
}

/** Turns a match in the joined parts back into a span of the name's own characters. */
function spanOf(city: City, parts: string[], at: number, length: number): Match {
  const chars = [...city.name];
  let pos = 0;
  let start = 0;
  let end = chars.length;
  for (let i = 0; i < parts.length; i += 1) {
    const next = pos + parts[i].length;
    if (pos <= at && at < next) start = i;
    if (pos < at + length && at + length <= next) {
      end = i + 1;
      break;
    }
    pos = next;
  }
  const offset = (n: number) => chars.slice(0, n).join('').length;
  return { city, start: offset(start), end: offset(end) };
}

export function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function list(names: string[]): string {
  if (names.length <= 1) return names.join('');
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
