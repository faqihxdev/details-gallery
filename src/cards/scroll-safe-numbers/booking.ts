export type FieldId = 'guests' | 'nights' | 'rooms';

export interface NumberField {
  id: FieldId;
  label: string;
  /** The word for one, and for more than one, in a result line. */
  one: string;
  many: string;
  start: number;
  min: number;
  max: number;
}

export const FIELDS: readonly NumberField[] = [
  { id: 'guests', label: 'Guests', one: 'guest', many: 'guests', start: 2, min: 1, max: 8 },
  { id: 'nights', label: 'Nights', one: 'night', many: 'nights', start: 7, min: 1, max: 28 },
  { id: 'rooms', label: 'Rooms', one: 'room', many: 'rooms', start: 1, min: 1, max: 4 },
];

export const PRICE = 120;

export type Values = Record<FieldId, number>;

export const startValues = (): Values => ({ guests: 2, nights: 7, rooms: 1 });

export const fieldOf = (id: FieldId): NumberField => FIELDS.find((field) => field.id === id)!;

export const clamp = (field: NumberField, n: number): number => Math.min(field.max, Math.max(field.min, n));

export const count = (field: NumberField, n: number): string => `${n} ${n === 1 ? field.one : field.many}`;

export const pounds = (n: number): string => `£${n.toLocaleString('en-GB')}`;

export const totalOf = (values: Values): number => values.nights * values.rooms * PRICE;

/**
 * Wheel distance that counts as one notch. Chrome steps a focused number field once for each
 * notch of a mouse wheel (100 px); a trackpad sends many small deltas, so they are added up.
 */
export const NOTCH = 100;

/** What the tray does: a pointer over Nights, which has focus, then three notches down. */
export const RUN = { field: 'nights' as FieldId, notches: 3 };

/** How far the form moves for one notch in the With card: Chrome scrolls 100 px for a notch. */
export const NOTCH_SCROLL = 100;

/** Pauses before each step of the tray's run, slow enough to watch both cards. */
export const PACE = { start: 500, point: 700, notch: 650, end: 700 } as const;
