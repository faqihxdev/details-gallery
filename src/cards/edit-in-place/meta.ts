import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'edit-in-place',
  title: 'Edit in place',
  medium: 'Review screens at the end of a flow',
  category: 'Navigation',
  family: 'Intent',
  colour: '#a2453d',
  cardSummary: 'A review screen lets you fix one answer where it is, instead of sending you back through the steps.',
  description:
    'The review at the end of a checkout is where people notice the old postcode. Pressing Change means “let me fix this one answer”, but many flows take it as “start again”: they send people back to the first step and make them press Continue through every screen to get back to where they were. Opening the answer right there on the review does what was meant. Save puts the new answer in its place, Cancel leaves the old one, and either way focus lands back on the Change that was pressed.',
  seoDescription:
    'Fix the postcode on two checkout review screens. One sends you back through every step; the other opens the answer in place and brings you back to Change.',
  keywords: [
    'checkout review step',
    'edit in place',
    'inline editing',
    'summary list change link',
    'multi-step form UX',
    'focus management',
    'UI micro-interactions',
  ],
  doRule:
    'Let Change on a review screen open that one answer where it is, with Save and Cancel. Put the new answer in its row and send focus back to the Change that opened it.',
  dontRule:
    'Send someone back to the first step to change one answer, so they have to pass every screen again to reach the review.',
  a11y: {
    keyboard: [
      'Each Change button is named for its answer, such as “Change postcode”. In the With card it opens the answer in place with focus in its field, and the postcode’s old text selected. Enter in the postcode field or Save keeps the change, Escape or Cancel drops it, and either way focus goes back to that Change button. A held Enter on Change opens the answer once, rather than saving it straight away and opening it again. The delivery day and payment are native lists, which open on Space.',
      'In the Without card Change opens step 1 with focus on its heading. Tab reaches the field and Continue; Enter in the postcode field or on Continue moves to the next step, and the last Continue puts focus on the review’s heading.',
    ],
    pointerAndTouch: [
      'Change, Save, Cancel and Continue have 44 px hit areas, and the postcode field is 48 px tall with 16 px text, so phones do not zoom in on it. The delivery day and payment are native lists, so phones show their own pickers.',
      'Fix it for me makes the same fix in both cards for anyone who would rather watch, and leaves focus where it was. Stepping into either card stops it.',
    ],
    screenReader: [
      'The review is a description list of answers. Each step’s heading gives its place, such as “Delivery, step 1 of 3”, and is focused when the step opens, so it is read out.',
      'Saving, cancelling and getting back to the review are announced once, politely, with the answer as it now stands. An empty postcode is marked invalid and points at its message. The hint, counts and focus line are plain text, not live regions.',
    ],
    motion: 'Nothing in this card moves. The tray works at the same pace under prefers-reduced-motion, and the page jumps to the pair instead of scrolling.',
  },
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-10',
};
