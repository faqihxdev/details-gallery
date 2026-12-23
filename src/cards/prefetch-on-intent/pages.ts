export interface Page {
  id: string;
  name: string;
  /** The page's heading, where it is not the link's name. */
  title?: string;
  text: string;
  facts: readonly (readonly [string, string])[];
  /** Asking for it changes something, so it is only ever asked for by a press. */
  acts?: true;
}

export const LOAD_TIME = { min: 100, max: 2000, step: 100, initial: 500 };

/** instant.page's wait: a pointer that has rested this long on a link has even odds of clicking it. */
export const REST_MS = 65;

/** A wait shorter than this feels like no wait. */
export const INSTANT_MS = 100;

/** Less than this is the press and the click arriving together, not a head start. */
export const HEAD_START_MS = 10;

/** The tray's drawn pointer: how fast it travels, and how long it lies on a link before it presses. */
export const PACE = { perPx: 1.1, rest: 240, press: 70, leave: 700 } as const;

/** Where the drawn pointer goes, in turn. It passes the links above on the way. */
export const STOPS = ['events', 'tides', 'boats'] as const;

export const PAGES: readonly Page[] = [
  {
    id: 'sessions',
    name: 'Sessions',
    text: 'All from the slip.',
    facts: [
      ['Monday', 'Juniors'],
      ['Thursday', 'Beginners'],
      ['Saturday', 'Long row'],
    ],
  },
  {
    id: 'boats',
    name: 'Boats',
    text: 'Book one the day before.',
    facts: [
      ['Eights', '2'],
      ['Fours', '4'],
      ['Singles', '9'],
    ],
  },
  {
    id: 'tides',
    name: 'Tides',
    text: 'Go out on the rise.',
    facts: [
      ['High', '06:12'],
      ['Low', '12:31'],
      ['High', '18:40'],
    ],
  },
  {
    id: 'events',
    name: 'Events',
    text: 'Open to every member.',
    facts: [
      ['9 May', 'Spring race'],
      ['21 June', 'Dawn row'],
      ['5 July', 'Boat repairs'],
    ],
  },
  {
    id: 'out',
    name: 'Sign out',
    title: 'Signed out',
    text: 'Open any page to sign in again.',
    facts: [],
    acts: true,
  },
];

export const titleOf = (page: Page): string => page.title ?? page.name;

/** 14 ms, 1.2 s. */
export const span = (ms: number): string => (ms < 950 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
