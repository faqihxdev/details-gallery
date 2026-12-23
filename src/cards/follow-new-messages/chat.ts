export interface Message {
  from: string;
  text: string;
  /** What the reader is sent up the chat to find. */
  code?: string;
  /** A preview that loads after its message, so the chat also grows without a new one. */
  link?: { title: string; about: string };
}

export const CHAT = 'Cabin weekend';

/** Already in the chat when it opens. */
export const EARLIER: readonly Message[] = [
  { from: 'Priya', text: 'The cabin is ours, Friday to Sunday.' },
  { from: 'Priya', text: 'The key is in the box by the door. The door code is', code: '4172' },
  { from: 'Leo', text: 'I can drive. Room for three.' },
  { from: 'Ana', text: 'Count me in.' },
  { from: 'Sam', text: 'Me too. I will bring the stove and a lamp.' },
  { from: 'Leo', text: 'Who has a big pan?' },
  { from: 'Ana', text: 'I do.' },
  { from: 'Sam', text: 'Rain on Saturday, so bring boots.' },
  { from: 'Priya', text: 'Dinner on Friday is on me.' },
];

/** Sent while you read. */
export const ARRIVING: readonly Message[] = [
  { from: 'Leo', text: 'Shall we leave at five?' },
  { from: 'Ana', text: 'Five is good.' },
  { from: 'Sam', text: 'I found us a walk for Sunday.', link: { title: 'Lake loop', about: '9 km, about 3 hours' } },
  { from: 'Priya', text: 'That looks lovely.' },
  { from: 'Leo', text: 'I will pick Ana up first, then Sam.' },
  { from: 'Sam', text: 'I am at the station until half past four.' },
  { from: 'Ana', text: 'Does anyone need a sleeping bag?' },
  { from: 'Leo', text: 'Yes please.' },
  { from: 'Priya', text: 'There is a shop on the way.', link: { title: 'Mill Lane Stores', about: 'Open until 8 pm' } },
  { from: 'Sam', text: 'Can we stop for bread?' },
  { from: 'Ana', text: 'And coffee.' },
  { from: 'Leo', text: 'Coffee first, always.' },
  { from: 'Priya', text: 'I will bring cards for the evening.' },
  { from: 'Sam', text: 'See you all on Friday.' },
];

/** The wait for the first message once the reader scrolls up, the gap between messages, and how long a preview takes, in ms. */
export const PACE = { first: 1400, gap: 2400, preview: 900 } as const;

/** Within this many pixels of the end, the reader is at the bottom: about one line. */
export const NEAR = 24;
