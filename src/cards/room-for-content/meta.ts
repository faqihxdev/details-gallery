import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Room for content',
  category: 'Navigation',
  group: 'Pages, lists and search',
  colour: '#0d41d6',
  cardSummary: 'A list gives the screen to its items, not to tall headers and boxes in boxes, so more of them are in view at once.',
  description:
    'People open a list to find one thing in it, or to compare a few. A tall title, a full-width button on a line of its own, a box around every item and each fact on its own line all look tidy, and together they leave one payment of ten on a phone’s screen. Everything else is a scroll away. So ask what each piece of space does. A border inside a border, a second line for a price that fits beside the name, a header three rows tall: cut them. The gap that shows where one day ends and the next begins, and the 44 px that a finger needs, do a job: keep them. The same holds for tables, menus, settings, search results and dashboards. It is a rule for screens people scan. A landing page, an article or a single decision reads better with more air, and photos need their size. How dense is a matter of taste and of screen, which is why Gmail offers Default, Comfortable and Compact. In 13 usability tests by Nielsen Norman Group, on large screens rather than phones, pages stretched out this way took more scrolling and more remembering than condensed ones.',
  seoDescription:
    'The same ten payments on two phones. Tall headers and boxes in boxes leave one in view; one bar and plain rows show five, with room to tap. Count them live.',
  keywords: [
    'information density',
    'compact list design',
    'mobile list layout',
    'too much white space',
    'cards vs list rows',
    'content density',
    'UI micro-interactions',
  ],
  doRule:
    'In a list people scan, put the title and main button in one bar, use plain rows, and set the key value beside the name. Keep rows at least 44 px tall and a clear gap between groups.',
  dontRule:
    'Give a list a tall header, a full-width button on its own line, or a padded, bordered card per item with every fact stacked. Don’t shrink text or press targets to fit more, either.',
  principles: [
    {
      slug: 'recognition',
      how: 'Two payments on screen together can be compared by looking, but once one has scrolled away it has to be held in the head.',
    },
    {
      slug: 'proximity',
      how: 'The payments of one day stand closer to each other than to the next day’s, and that alone groups them, with no box drawn.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab reaches Add, then the list, which is one stop. Up and Down Arrow move between payments and scroll the list to keep up, Home and End jump to its ends, and Enter or Space presses a payment.',
    ],
    pointerAndTouch: [
      'Each phone’s list scrolls inside its own screen with the wheel or a finger, and reaching its end does not move the page.',
      'In With, a row is 44 px tall and as wide as the phone, the size WCAG 2.2 asks for at level AAA. Add is drawn 32 px tall and can be pressed over the full 44 px of its bar.',
      'Show kept space marks the gap between days, and a line beside each row shows how tall it is to press.',
    ],
    screenReader: [
      'In With, each day is a list named by its day. In Without, each payment says its own day. Both hold the same payments in the same order.',
      'The count is plain text, not a live region, so scrolling never interrupts. It counts the payments whose name and amount are both on the screen.',
      'Pressing a payment announces how far the list was scrolled to reach it, such as “Reached Pharmacy after 0.6 screens of scrolling.”',
    ],
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
};
