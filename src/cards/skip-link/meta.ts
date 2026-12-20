import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'skip-link',
  title: 'Skip link',
  medium: 'Pages with a header or menu before the content',
  category: 'Navigation',
  family: 'Input',
  colour: '#22d3c5',
  cardSummary: 'The first Tab on a page offers Skip to content, so keyboard users do not walk the whole header and menu on every page.',
  description:
    'Someone on a keyboard reaches a page’s content one Tab at a time, and everything in the header and the menu comes first. On a site with a dozen menu links, that is a dozen presses before the first thing they came for, on every page they open. A skip link is the first stop on the page: a link that reads Skip to content, hidden until it takes focus, which jumps past the menus to the main content. WCAG 2.4.1 Bypass Blocks asks for a way past blocks that repeat on every page. Two things make it work. It has to show when it has focus, because a hidden link that keeps focus leaves the person with no idea where they are. And it has to move focus, not only the view: point it at the main element or the page’s heading and give that tabindex="-1", so the next Tab carries on from the content. Teams disagree on whether skip links still earn their place. Landmarks and headings also pass 2.4.1, and screen reader users jump by them, so some teams leave the skip link out. Browsers give no such keys to someone who only uses a keyboard, so the skip link is still the way past for them.',
  seoDescription:
    'Tab through two course pages: one makes you pass every menu link first, the other offers Skip to content on the first Tab. WCAG 2.4.1 Bypass Blocks.',
  keywords: [
    'skip link',
    'skip to content',
    'skip navigation',
    'WCAG 2.4.1 bypass blocks',
    'keyboard navigation',
    'tabindex -1 focus',
    'UI micro-interactions',
  ],
  doRule:
    'Make the first focusable thing on every page a Skip to content link that shows when it has focus. Point it at the main content and give the target tabindex="-1", so focus moves there and the next Tab starts from the content.',
  dontRule:
    'Leave keyboard users to Tab through the whole header and menu on every page, or hide the skip link so well that it stays invisible when focused, or let it scroll the view while focus stays at the top.',
  a11y: {
    keyboard: [
      'Tab from above into either page. In With, the first Tab shows Skip to content over the header, and Enter moves focus to the lesson’s heading, so the next Tab reaches Start the lesson. In Without, Tab passes the site’s name, three top links and seven menu links first.',
      'Each page counts Tab and Shift+Tab presses from the moment focus enters it at its first link, and draws on each stop the press that first reached it. Menu links passed counts each link once. A count restarts whenever focus comes back into the page. Enter on a menu link keeps you on this page, where a real one would open another.',
    ],
    pointerAndTouch: [
      'Tab and Enter under each page stand in for the keys: Tab moves focus to the next stop in the page, and Enter follows the link that has focus. After the last link, Tab starts again at the top with a new count. Each answers a touch in a 44 px tall area.',
      'A click or tap on a link focuses it without a Tab press, so it stops the count. Reset both starts both pages again.',
    ],
    screenReader: [
      'Skip to content is a link, read first on the page. Its target is the lesson’s heading, Loops, which takes focus, so a screen reader reads on from there.',
      'The Focus line under each page names what has focus. Reaching Start the lesson is announced with the number of Tab presses it took, and so is the skip itself. The numbers drawn on the stops are hidden from screen readers; the counts under each page carry them.',
    ],
    motion:
      'Skip to content slides down into view when it takes focus. Under prefers-reduced-motion it appears at once.',
  },
  publishedAt: '2026-12-20',
  updatedAt: '2026-12-20',
};
