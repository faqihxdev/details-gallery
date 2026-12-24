import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Busy buttons',
  category: 'Actions',
  group: 'Buttons and actions',
  colour: '#ff7a1a',
  cardSummary: 'A button that is already working says so, and ignores the second press.',
  description:
    'When nothing seems to happen after a press, people press again. If each press sends the request again, they pay twice, post twice or book twice. A button that turns busy on the first press answers the question that caused the second one, and makes that second press harmless.',
  seoDescription:
    'Press Place order three times, with and without a busy state. Watch duplicate orders arrive, then a button that says it is working and ignores the repeats.',
  keywords: [
    'double submit',
    'double click',
    'loading button',
    'prevent duplicate requests',
    'busy state',
    'aria-disabled',
    'UI micro-interactions',
  ],
  doRule:
    'Turn the button busy on the first press: change its label, show progress, keep its size and its focus, and ignore presses until the work is done.',
  dontRule:
    'Leave the button looking idle while the request runs. Don’t reach for the disabled attribute either: a disabled button cannot hold focus, so keyboard users lose their place.',
  principles: [
    {
      slug: 'feedback',
      how: 'The press lands long before the order does, and “Placing order…” reports the first, so nobody takes the silence for a press that missed.',
    },
  ],
  a11y: {
    keyboard: [
      'Enter and Space press both buttons. The With button keeps focus from idle to busy to done, because it is marked aria-disabled and ignores the press itself. Setting disabled on a focused button moves focus to the page body.',
      'Holding Enter repeats the press: the Without card places an order for every repeat, and the With card counts each one as ignored.',
    ],
    pointerAndTouch: [
      'Both buttons are 44 px tall and as wide as the window. The With button is the same size idle, busy and done, so nothing moves under a second press.',
      'The buttons set touch-action: manipulation, so a double tap is two presses and not a zoom. A busy button does not sink when pressed, and nothing depends on hover.',
    ],
    screenReader: [
      'A polite live region says “Placing order” on the first press, then “Order 1 placed” and how many extra presses were ignored. The Without card stays silent while it sends, as its button does, and announces only what the server received.',
      'While busy, the button’s name is “Placing order…” and it is exposed as unavailable but still reachable. The spinner and tick are hidden; the label carries the state.',
      'Duplicates are marked in words, not colour alone, and Reset both confirms with “Both cards reset.”',
    ],
    motion:
      'Under prefers-reduced-motion the spinner is removed and the label alone says the button is busy. The request bar steps from empty to full when the order lands, and new orders appear without sliding in.',
  },
  publishedAt: '2026-12-09',
  updatedAt: '2026-12-09',
};
