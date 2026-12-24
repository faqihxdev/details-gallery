import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Delayed list removal',
  category: 'Feedback',
  group: 'Pages, lists and search',
  colour: '#0aca69',
  cardSummary: 'A ticked task keeps its place in a filtered list until you pause or move away, so the next click lands on the row you aimed at.',
  description:
    'A list that shows only open tasks has to drop a task once it is ticked. Dropped at once, it takes its own tick with it, so nothing shows that the click worked, and every row below jumps up one place. Anyone working down the list has already aimed at the next row, and the click lands on the one after it. That mistake is easy to miss, because the wrong task vanishes too. So change the task and the count straight away, but leave the row where it is, ticked and struck through. Take it out when nobody is about to click: here that is 600 ms after the pointer or the keyboard leaves the list, or 2 s after the last movement, key or tap inside it. Every held row goes in one move, and unticking one before then keeps it. How long to hold is a judgement. Chrome does something close with its tabs: close one with the mouse and the rest keep their width until the pointer leaves the strip, however long that takes, or for 2 s after a touch, so the next tab lands under the pointer. Waiting only for the pointer to leave is the safest for the next click, but a pointer left lying on the list then keeps finished tasks there for good. The same applies to any row that stops matching its filter: an email marked as read, an issue that changes status, a favourite taken off.',
  seoDescription:
    'Tick two tasks quickly in a list of open tasks. In one card the rows jump up and you tick the wrong one; in the other they keep their places until you pause.',
  keywords: [
    'filtered list',
    'todo list UX',
    'layout shift on click',
    'misclick',
    'completed task delay',
    'list item removal',
    'UI micro-interactions',
  ],
  doRule:
    'When a change takes a row out of a filtered list, update the count at once but keep the row in place; changing it back cancels. Remove held rows together, 600 ms after the mouse or keyboard focus leaves, or 2 s after the last pointermove, keydown or tap. Ignore a touch’s pointerleave.',
  dontRule:
    'Filter the row out in the same render as the change, or give each row its own timer: rows then move between two clicks. Never let focus fall to the body when the focused row goes; move it to the next row.',
  principles: [
    {
      slug: 'visual-stability',
      how: 'Google’s score would not count this shift, because it follows a click by less than half a second, and yet it moves the very row the next click is aimed at.',
    },
    {
      slug: 'easy-reversal',
      how: 'While a ticked row stays, the way back from a wrong tick is the same box, still under the pointer.',
    },
  ],
  a11y: {
    keyboard: [
      'Each task is a checkbox. In the With card, Space ticks it and focus stays on it, so Space again takes it back. The rows wait 2 s after the last key while focus is in the list.',
      'When the focused row leaves, focus moves to the next task, or to the one above it at the end of the list. In an empty list it moves to the filter button.',
      'In the Without card the focused checkbox is removed, and focus falls to the page’s body.',
    ],
    pointerAndTouch: [
      'The whole row is the target, 44 px tall.',
      'A finger is never over the list between two taps, so after a tap the rows always wait the full 2 s.',
      'A finished task is under Done, where it can be unticked at any time, so nobody has to beat the timer.',
      'Tick two in both plays the same two clicks in each window, for anyone who cannot click quickly.',
    ],
    screenReader: [
      'Each change is announced politely with the new count, such as “Ticked Pay the rent. It keeps its place until you pause or move away. 4 open.” A second message says when the row has left.',
      'The timer shown by Show state is hidden from screen readers.',
    ],
    motion:
      'Held rows close up over 200 ms. Under prefers-reduced-motion they go at once, after the same wait, and the timer counts in whole seconds. In Tick two in both, the drawn pointer goes straight to each checkbox.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
