import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Actions without hover',
  category: 'Actions',
  group: 'Buttons and actions',
  colour: '#d94f5c',
  cardSummary:
    'Buttons that appear when the mouse is over a row also appear when the row has keyboard focus, and stay in view on touch screens.',
  description:
    'Inboxes, file lists and tables often keep each row’s Pin, Edit or Delete out of sight until the mouse is over the row. The usual recipe hides the buttons with opacity and shows them on :hover, so they stay in the Tab order: a keyboard user tabs onto buttons that cannot be seen, focus ring and all, and can press Delete without knowing it. WCAG’s Focus Visible criterion asks for the opposite. A touch screen has no hover, so there the buttons never appear, and a tap on the row opens it instead. Show the buttons on :focus-within as well as :hover, so they appear as soon as focus enters the row, and keep them in view where the device cannot hover, which the (hover: none) media query reports. Teams differ on the touch case: some keep the buttons on screen, others put them behind a swipe or a More button, which then needs a visible way in of its own. Some drop the hover trick altogether and show row buttons on every device.',
  seoDescription:
    'Tab and tap through two inboxes. In one, row buttons show only under a mouse; in the other they also show on keyboard focus and on touch screens.',
  keywords: [
    'hover-only actions',
    'focus-within',
    'hover media query',
    'touch screen accessibility',
    'keyboard accessibility',
    'WCAG 2.4.7 focus visible',
    'UI micro-interactions',
  ],
  doRule:
    'Show a row’s buttons on :focus-within as well as :hover, and keep them in view on devices that cannot hover, which @media (hover: none) finds.',
  dontRule:
    'Hide a row’s buttons with opacity until the mouse is over the row. Keyboard focus lands on buttons nobody can see, and a touch screen never shows them.',
  principles: [
    {
      slug: 'signifiers',
      how: 'Nothing on the row says it can be pinned or deleted until a mouse is over it, so someone with a finger has no reason to look for either.',
    },
    {
      slug: 'solve-for-one',
      how: 'Asking how someone without a mouse reaches Delete is what puts the buttons on every phone as well.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab moves from a message to its Pin and Delete buttons. In With the row lights up and its buttons appear as focus enters it. In Without focus moves onto buttons that stay invisible, and the line under the inbox says so.',
      'Enter or Space presses the focused button. Deleting a message from the keyboard moves focus to the next one, or to the line that says the inbox is empty.',
    ],
    pointerAndTouch: [
      'With a mouse, both inboxes show a message’s buttons while the pointer is over it. Touch screen, under Point with, stands in for a phone: hover stops counting and the pointer becomes a fingertip. Without then never shows the buttons, and a tap opens the message. With shows them on every row.',
      'On a real touch screen the card starts that way, with nothing to switch. Each button has a 44 px hit area.',
    ],
    screenReader: [
      'Each message is a button that reads its sender and subject, and says whether it is unread or pinned. Its buttons are named for the message, such as “Delete Tom’s message”, and Pin says whether it is pressed.',
      'A screen reader reaches the buttons in both inboxes, seen or not. Pins, deletions and opened messages are announced, and so is a change of pointer.',
    ],
    motion: 'The buttons fade in over a moment. Under prefers-reduced-motion they appear at once.',
  },
  publishedAt: '2026-12-20',
  updatedAt: '2026-12-20',
};
