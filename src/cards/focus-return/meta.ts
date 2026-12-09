import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'focus-return',
  title: 'Focus return',
  medium: 'Dialogs and menus that close',
  category: 'Navigation',
  family: 'Intent',
  colour: '#1c7ed6',
  cardSummary: 'When a dialog closes, focus goes back to the button that opened it.',
  description:
    'A dialog that moves focus in when it opens has to put it somewhere when it closes. Many hand-made dialogs simply remove themselves, and focus falls to the page, so a keyboard or screen reader user has to find their place again from wherever the browser lets them start. Sending focus back to the button that opened the dialog lets them carry on from where they were. If that button has gone, because the dialog deleted its row, the next row is the place to land.',
  seoDescription:
    'Open a file’s Edit dialog and close it, with and without focus return. See focus fall to the page, then go back to the button that opened it or the next row.',
  keywords: [
    'focus management',
    'return focus',
    'modal dialog focus',
    'focus trap',
    'keyboard accessibility',
    'WCAG 2.4.3 focus order',
    'UI micro-interactions',
  ],
  doRule:
    'Move focus into a dialog when it opens, keep Tab inside it, and send focus back to the control that opened it when it closes. If that control is gone, move focus to the next row, the previous one, or the list’s heading.',
  dontRule:
    'Remove a dialog that holds focus without saying where focus goes next. Focus falls to the page and the person has to find their place again.',
  a11y: {
    keyboard: [
      'Tab to a file’s Edit button and press Enter. Both dialogs put focus in the name field with the name selected, and Escape closes them.',
      'The With dialog keeps Tab and Shift+Tab inside it, and on closing sends focus back to Edit, or after Delete to the next row, the previous one or the Files heading. The Without dialog lets Tab leave it, and on closing leaves focus on the page; the card counts the Tabs it takes you to get back.',
      'A held Enter opens the dialog once, rather than opening and closing it for as long as the key repeats.',
    ],
    pointerAndTouch: [
      'Edit and the dialog buttons have 44 px hit areas, and the name field is 48 px tall with 16 px text, so phones do not zoom in on it. Clicking the shaded area round the dialog closes it like Cancel.',
      'After a mouse click browsers draw no focus ring, so each card reads out where focus is, and Show focus draws a ring round whatever holds focus in the With card.',
    ],
    screenReader: [
      'Each dialog has role="dialog", aria-modal="true" and is named by its title, such as “Edit ‘Budget.xlsx’”. Edit buttons are named for their file and say they open a dialog.',
      'Renaming and deleting are announced in a polite live region. In the With card, closing puts focus on a named button, which the screen reader reads out. In the Without card focus lands on the page itself, which has no name to read.',
    ],
    motion:
      'The shade fades in and the dialog rises a few pixels as it opens. Under prefers-reduced-motion both appear at once.',
  },
  publishedAt: '2026-12-09',
  updatedAt: '2026-12-09',
};
