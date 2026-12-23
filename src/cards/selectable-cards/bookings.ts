/** A press that moved no further than this is a click, even if it caught a letter on the way. */
export const SLOP_PX = 4;

/** How long a click on the code waits for a second one, so a double-click can select it. */
export const DOUBLE_MS = 300;

export interface Booking {
  id: string;
  title: string;
  when: string;
  /** What people copy. One run of letters and digits, so a double-click takes all of it. */
  code: string;
  facts: readonly (readonly [string, string])[];
  icon: string;
}

export const BOOKINGS: readonly Booking[] = [
  {
    id: 'inn',
    title: 'Harbour Inn',
    when: 'Fri 8 Jan, 2 nights',
    code: 'QK7X2M',
    facts: [
      ['Check-in', 'From 15:00'],
      ['Address', '12 Quay Street'],
      ['Guests', '2 adults'],
    ],
    icon: 'M2.5 4v9M2.5 11h11M13.5 13V9.5a2 2 0 0 0-2-2H7V11M4.7 8.2h.1',
  },
  {
    id: 'train',
    title: 'Night train',
    when: 'Sun 10 Jan, 21:40',
    code: 'N48T6R',
    facts: [
      ['Leaves from', 'Platform 4'],
      ['Coach', '7, beds 31 and 32'],
      ['Arrives', 'Mon 11 Jan, 07:15'],
    ],
    icon: 'M5.5 2.5h5a2 2 0 0 1 2 2V9a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V4.5a2 2 0 0 1 2-2ZM3.5 7h9M6 9.1h.1M9.9 9.1h.1M5.5 11 4 13.5M10.5 11l1.5 2.5',
  },
  {
    id: 'museum',
    title: 'Glass Museum',
    when: 'Mon 11 Jan, 11:00',
    code: 'GM5V9L',
    facts: [
      ['Entry', '11:00 to 11:30'],
      ['Address', '3 Kiln Lane'],
      ['Tickets', '2 adults'],
    ],
    icon: 'M2.5 4.5h11v2.2a1.4 1.4 0 0 0 0 2.7v2.1h-11V9.4a1.4 1.4 0 0 0 0-2.7ZM9.5 6.8v.1M9.5 9.2v.1',
  },
];

/** The card the tray drags across. */
export const SAMPLE = BOOKINGS[0];

export const quoted = (text: string): string => `‘${text.length > 24 ? `${text.slice(0, 23)}…` : text}’`;
