import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'unobscured-focus',
  title: 'Unobscured focus',
  medium: 'Pages with a sticky header or bar',
  category: 'Navigation',
  family: 'Layout',
  colour: '#3b44c2',
  cardSummary: 'A link that takes focus behind a sticky header or cookie bar scrolls into view, instead of staying hidden under it.',
  description:
    'When focus moves to a control, the browser scrolls it into view, but only into the scroll area. It does not know that a sticky header covers the top of that area or a cookie bar the bottom, so the control it lands on can sit right under one of them. Someone moving by keyboard then presses Tab and sees nothing change, and cannot tell where they are. One line of CSS fixes most of it: scroll-padding on the scrolling element, as tall as the sticky bar plus a few pixels for the focus ring, so the browser counts the bar as out of view. It also stops in-page links landing under the header. Bars whose height changes, or that open over the page, need a script that scrolls the focused control clear. WCAG 2.4.11 Focus Not Obscured (Minimum) is broken only when the control is entirely hidden, so a link half under the header passes it, though 2.4.12 at AAA does not. Many teams stop at the minimum. A link half covered is still hard to read, so leave room for all of it.',
  seoDescription:
    'Tab through two help pages with a sticky header and a cookie bar. One lets the focused link hide under them; the other scrolls it clear with scroll-padding.',
  keywords: [
    'focus not obscured',
    'WCAG 2.4.11',
    'scroll-padding-top',
    'sticky header focus',
    'cookie banner accessibility',
    'keyboard navigation',
    'UI micro-interactions',
  ],
  doRule:
    'Give the scrolling element scroll-padding as tall as each sticky bar, plus room for the focus ring, so a focused control always lands where it can be seen. Update it when a bar changes height or closes.',
  dontRule:
    'Pin a header, footer or cookie bar over the page and leave the browser to scroll focus to the very edge, where the bar covers it.',
  a11y: {
    keyboard: [
      'Tab and Shift+Tab move through Contact us, the ten articles and the cookie bar’s Accept in each page. In With, the page scrolls each link clear of the header and the cookie bar; in Without, it scrolls only to the edge, under them.',
      'Accept closes the cookie bar and moves focus to the last article, as the button that held it is gone. The arrows under each page move focus to the previous or next control in the page.',
    ],
    pointerAndTouch: [
      'Tap the up and down arrows under a page to move focus through it as Tab would. Each arrow answers a touch in a 44 by 44 px area, and each link is 56 px tall. A click or tap on a link focuses what you can already see, so only Tab, Shift+Tab and the arrows count as focus moves.',
      'Browsers draw no focus ring after a tap or a click, so each page rings whatever holds focus, however it got there.',
    ],
    screenReader: [
      'A screen reader reads out the focused link whatever covers it, so the hidden link is a problem for people who also look at the screen: keyboard users, and people using a screen magnifier.',
      'The Focus line under each page says in words whether the focused control is in view, partly hidden or hidden, and the result line names the bar that covers it. The arrows are named Move focus up and Move focus down. Closing the cookie bar and resetting are announced.',
    ],
    motion:
      'The pages jump to each focused control, as browsers do by default. Show scroll padding fades its guide lines in and out, and under prefers-reduced-motion they appear at once.',
  },
  publishedAt: '2026-12-20',
  updatedAt: '2026-12-20',
};
