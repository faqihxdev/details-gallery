export interface Team {
  name: string;
  colour: string;
  /** Its place in the table after each round, 1 at the top. */
  places: readonly number[];
}

/** In the order they finish, which is the order their names stand in at the lines' ends. */
export const TEAMS: readonly Team[] = [
  { name: 'Foxes', colour: '#f47230', places: [5, 6, 4, 5, 3, 4, 2, 1] },
  { name: 'Otters', colour: '#257de0', places: [1, 2, 1, 3, 2, 1, 3, 2] },
  { name: 'Herons', colour: '#00b894', places: [2, 1, 3, 1, 4, 2, 1, 3] },
  { name: 'Moles', colour: '#6a4ce2', places: [4, 3, 5, 6, 6, 5, 6, 4] },
  { name: 'Swifts', colour: '#f2a600', places: [3, 4, 2, 2, 1, 3, 4, 5] },
  { name: 'Newts', colour: '#008a17', places: [6, 5, 6, 4, 5, 6, 5, 6] },
];

export const ROUNDS = TEAMS[0].places.length;

/** How much nearer another line has to be, in px, before the pointer leaves the line it is on. */
export const HOLD = 12;

export interface Point {
  x: number;
  y: number;
}

/** A line through its points that leaves and arrives level, as a league chart draws a change of place. */
export function pathThrough(points: readonly Point[]): string {
  return points
    .map(({ x, y }, i) => {
      if (i === 0) return `M${x} ${y}`;
      const mid = (points[i - 1].x + x) / 2;
      return `C${mid} ${points[i - 1].y} ${mid} ${y} ${x} ${y}`;
    })
    .join('');
}

const STEPS = 14;

/** The same line as short straight pieces, to measure how far the pointer is from it. */
export function traced(points: readonly Point[]): Point[] {
  const out: Point[] = [points[0]];
  for (let i = 1; i < points.length; i += 1) {
    const from = points[i - 1];
    const to = points[i];
    for (let step = 1; step <= STEPS; step += 1) {
      const t = step / STEPS;
      out.push({
        x: from.x + (to.x - from.x) * (1.5 * t * (1 - t) + t ** 3),
        y: from.y + (to.y - from.y) * t * t * (3 - 2 * t),
      });
    }
  }
  return out;
}

export function distanceTo(line: readonly Point[], at: Point): number {
  let least = Infinity;
  for (let i = 1; i < line.length; i += 1) {
    const a = line[i - 1];
    const b = line[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    least = Math.min(least, Math.hypot(at.x - a.x - dx * t, at.y - a.y - dy * t));
  }
  return least;
}

export const ordinal = (place: number): string => `${place}${['st', 'nd', 'rd'][place - 1] ?? 'th'}`;

export const times = (count: number): string => (count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`);
