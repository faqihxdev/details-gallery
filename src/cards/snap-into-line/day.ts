/** The morning both calendars show. Times are minutes since midnight. */

export const DAY_START = 9 * 60;
export const DAY_END = 12 * 60;
export const PX_PER_MIN = 1.6;

/** The step a dragged event clicks to, in minutes: 24 px here. */
export const STEP = 15;
/** How far from a place flush against a neighbour the event is still pulled to it, in px. A plain quarter hour pulls from half a step, 12 px. */
const EDGE_PULL = 16;

export interface Booked {
  name: string;
  start: number;
  end: number;
}

export const BOOKED: readonly Booked[] = [
  { name: 'Stand-up', start: 9 * 60 + 30, end: 10 * 60 },
  { name: 'Review', start: 10 * 60 + 30, end: 11 * 60 + 15 },
];

export const CALL = { name: 'Call', start: 11 * 60 + 30, length: 30 };

/** The latest the call can start and still end inside the morning. */
export const LAST_START = DAY_END - CALL.length;

export const HOURS = [9, 10, 11, 12].map((hour) => hour * 60);
export const HALF_HOURS = [9, 10, 11].map((hour) => hour * 60 + 30);

export const clock = (minutes: number): string => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

export const toPx = (minutes: number): number => (minutes - DAY_START) * PX_PER_MIN;

export const toMinutes = (px: number): number => DAY_START + px / PX_PER_MIN;

export const inDay = (start: number): number => Math.min(LAST_START, Math.max(DAY_START, start));

/** The starts that put the call flush against a booked event, before it or after it. */
const FLUSH = BOOKED.flatMap((event) => [event.end, event.start - CALL.length]).filter((start) => start >= DAY_START && start <= LAST_START);

/** The start a hand that has the call at `raw` is taken to mean: flush against a neighbour when near one, or else the nearest quarter hour. */
export function snapped(raw: number): number {
  const near = FLUSH.filter((start) => Math.abs(start - raw) * PX_PER_MIN <= EDGE_PULL);
  if (near.length) return near.reduce((best, start) => (Math.abs(start - raw) < Math.abs(best - raw) ? start : best));
  return inDay(Math.round(raw / STEP) * STEP);
}

/** The quarter hour the keys step to from `start`, earlier for -1 and later for 1. */
export function nextLine(start: number, way: -1 | 1): number {
  return inDay(way < 0 ? Math.ceil(start / STEP) * STEP - STEP : Math.floor(start / STEP) * STEP + STEP);
}

export interface Clash {
  event: Booked;
  minutes: number;
  /** The part of the booked event the call covers. */
  part: 'all' | 'first' | 'last' | 'middle';
}

/** The booked event the call covers most of, if any. */
export function clashAt(start: number): Clash | null {
  const end = start + CALL.length;
  let worst: Clash | null = null;
  for (const event of BOOKED) {
    const minutes = Math.min(end, event.end) - Math.max(start, event.start);
    if (minutes <= 0 || minutes <= (worst?.minutes ?? 0)) continue;
    const fromItsStart = start <= event.start;
    const toItsEnd = end >= event.end;
    worst = { event, minutes, part: fromItsStart && toItsEnd ? 'all' : fromItsStart ? 'first' : toItsEnd ? 'last' : 'middle' };
  }
  return worst;
}
