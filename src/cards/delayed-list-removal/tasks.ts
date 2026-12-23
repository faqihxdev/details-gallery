export interface Task {
  id: string;
  title: string;
  done: boolean;
}

export type View = 'open' | 'done';

export const TASKS: readonly Task[] = [
  { id: 'plants', title: 'Water the plants', done: false },
  { id: 'rent', title: 'Pay the rent', done: false },
  { id: 'dentist', title: 'Book the dentist', done: false },
  { id: 'passport', title: 'Renew the passport', done: false },
  { id: 'books', title: 'Return the library books', done: false },
];

/** The wait after the last move, tick or key press while someone is still in the list. */
export const REST_MS = 2000;
/** The shorter wait once the pointer or the keyboard has left it. */
export const LEAVE_MS = 600;
/** A click this soon after the rows moved was most likely aimed before they did. */
export const AIM_MS = 1000;
