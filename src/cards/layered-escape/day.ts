export type Mode = 'all' | 'top';

export interface Draft {
  title: string;
  calendar: string;
  time: string;
}

export interface DayEvent {
  id: number;
  title: string;
  time: string;
}

export type Outcome =
  | { kind: 'both' }
  | { kind: 'menu' }
  | { kind: 'dialog' }
  | { kind: 'nothing' }
  | { kind: 'cancelled' }
  | { kind: 'picked'; calendar: string }
  | { kind: 'saved'; title: string };

export const CALENDARS = ['Home', 'Work', 'Family'];

/** The event the card opens on, already filled in. */
export const FILLED: Draft = { title: 'Dinner with Ana', calendar: 'Family', time: '7:30 pm' };

/** What New event opens on: a form with everything still to fill in. */
export const BLANK: Draft = { title: '', calendar: 'Home', time: '' };

export const EVENTS: DayEvent[] = [
  { id: 1, title: 'Design review', time: '10:00 am' },
  { id: 2, title: 'Lunch with Ravi', time: '1:00 pm' },
];
