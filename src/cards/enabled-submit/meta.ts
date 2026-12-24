import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Enabled submit',
  category: 'Actions',
  group: 'Forms and fields',
  colour: '#c92a2a',
  cardSummary: 'A submit button that always works, and says what is missing when something is.',
  description:
    'A submit button greyed out until the form is complete tells people something is wrong but not what. It is often too faint to read, it cannot be reached with Tab, and pressing it does nothing at all. A button that stays enabled can answer the press: it lists each problem at the top of the form, links each one to its field, and puts the same message beside the field until it is fixed.',
  seoDescription:
    'Press Join the list with a gap in the form: a greyed-out button does nothing, while an enabled one lists what is missing and takes you to each field to fix it.',
  keywords: [
    'disabled submit button',
    'disabled buttons accessibility',
    'error summary',
    'form validation on submit',
    'aria-invalid',
    'form errors UX',
    'UI micro-interactions',
  ],
  doRule:
    'Leave the submit button enabled. When it is pressed with something missing, list each problem at the top as a link to its field, move focus to that list, and show the same message beside each field until it is fixed.',
  dontRule:
    'Grey out the submit button until every field is valid. It cannot say what is missing, its faint label is hard to read, and Tab skips straight past it.',
  principles: [
    {
      slug: 'error-recovery',
      how: 'A grey button knows that something is missing and keeps it to itself, while the list names the field and takes you there.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab skips the Without button while it is disabled, and Enter in its email field does nothing; both count as presses that did nothing. The With button is always in the Tab order.',
      'Pressing the With button with a gap moves focus to the list of problems. Tab then reaches each link, and Enter on a link moves focus into its field or onto the box.',
    ],
    pointerAndTouch: [
      'The email fields and buttons are 44 px tall, and a press anywhere on the terms row ticks the box, not only on the 22 px square. On a touch screen each link in the list of problems is 44 px tall.',
      'The disabled Without button shows a not-allowed cursor and does not react to a press, so nothing tells you why.',
    ],
    screenReader: [
      'The list of problems is announced when it takes focus, by its heading and the problems it lists. Each field points at its own message with aria-describedby and sets aria-invalid while it has one, and the message starts with a hidden “Error:”.',
      'When a reported problem is fixed, a polite live region says so and how many are left. On success, focus moves to “You’re on the list”, which names the address.',
      'The Without card stays silent: its button is announced as unavailable, and nothing says why.',
    ],
    motion:
      'Under prefers-reduced-motion the list of problems and the confirmation appear in place, without the short slide in.',
  },
  publishedAt: '2026-12-09',
  updatedAt: '2026-12-09',
};
