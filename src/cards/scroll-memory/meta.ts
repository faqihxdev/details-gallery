import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Scroll memory',
  category: 'Navigation',
  group: 'Pages, lists and search',
  colour: '#74b816',
  cardSummary: 'Going back to a list returns you to the row you left, not to the top.',
  description:
    'People open an item far down a list, look at it, and go back. A list that has reset to the top makes them find their place again, and they pay that cost on every return. Keeping the scroll offset and the row that was opened, then putting both back, makes Back mean back: the same rows in view, the opened one marked for a moment, and keyboard focus on it.',
  seoDescription:
    'Open a row deep in a list, go back, and compare landing at the top with landing where you left off. An interactive Without and With demo of scroll restoration.',
  keywords: [
    'scroll restoration',
    'scroll position',
    'infinite scroll',
    'back button UX',
    'list detail navigation',
    'focus restoration',
    'lost my place',
    'UI micro-interactions',
  ],
  doRule:
    'Put the list back at the offset it had, mark the row that was opened for a moment, and return focus to it.',
  dontRule:
    'Rebuild the list from the top on every return, or restore the offset before the rows it points to have loaded.',
  principles: [
    {
      slug: 'restored-state',
      how: 'The row you opened is where you were in the list, so a list that comes back at its top is not the one you left.',
    },
  ],
  a11y: {
    keyboard: [
      'Each list is one tab stop: Up and Down Arrow move between rows, Home and End jump to the ends, and Enter or Space opens the focused row.',
      'Opening a row moves focus to Back. Back, or Escape while focus is in the message, returns to the list. With puts focus on the row that was opened; Without puts it on the first row.',
    ],
    pointerAndTouch: [
      'Rows are full width and 50 px tall. Back is 40 px tall with a 44 px hit area.',
      'The list scrolls inside its own frame with the wheel or a drag, and reaching either end of it does not move the page.',
    ],
    screenReader: [
      'Rows are buttons in a list named Inbox, each named by its sender, subject and time.',
      'A polite status region says which message opened and, on return, whether the list came back at that message or at the top. The hint line shows the same result and is hidden from assistive technology once the status has spoken.',
      'The memory readout is plain text, not a live region, so scrolling never interrupts a screen reader.',
    ],
    motion:
      'The short slide between list and message and the fade of the row mark are skipped under prefers-reduced-motion. The view swaps at once and the mark appears and clears without a fade.',
  },
  publishedAt: '2026-12-09',
  updatedAt: '2026-12-09',
};
