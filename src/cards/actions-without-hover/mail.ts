export interface Message {
  id: string;
  from: string;
  first: string;
  subject: string;
  unread: boolean;
  pinned: boolean;
}

export const MESSAGES: readonly Message[] = [
  { id: 'priya', from: 'Priya Raman', first: 'Priya', subject: 'Venue shortlist for March', unread: true, pinned: false },
  { id: 'tom', from: 'Tom Becker', first: 'Tom', subject: 'Invoice 1042', unread: true, pinned: false },
  { id: 'ana', from: 'Ana Lima', first: 'Ana', subject: 'Photos from Saturday', unread: false, pinned: false },
  { id: 'kenji', from: 'Kenji Mori', first: 'Kenji', subject: 'Notes from the design review', unread: false, pinned: false },
  { id: 'leila', from: 'Leila Haddad', first: 'Leila', subject: 'Train times for Friday', unread: false, pinned: false },
];

/** How the visitor is pointing: a mouse that can hover, or a touch screen that cannot. */
export type Pointer = 'mouse' | 'touch';
