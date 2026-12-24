import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Scroll edge shadows',
  category: 'Navigation',
  group: 'Pages, lists and search',
  colour: '#1664ca',
  cardSummary:
    'A row that scrolls sideways shows a soft shadow at each edge with more beyond it, so a row that ends in a gap does not pass for the whole row.',
  description:
    'Phones, macOS and most chip rows and carousels hide the scrollbar, so a row that scrolls sideways has nothing to say that it scrolls. When the row happens to end in the gap between two items, it looks complete, and whatever lies past the edge, the Sale filter or a table’s last columns, is never found. People expect to scroll down for more, not sideways, and NN/g found that even arrows on a sideways row often go unnoticed. A soft shadow or fade on each edge that has more beyond it, gone once you reach that end, says there is more and which way. CSS can draw it alone: shade overlays animated by animation-timeline: scroll(), which every major browser has supported since 2026, or the older background-attachment: local trick, which works only when the items have no background of their own, as the shadows sit behind them. A few lines of script do the same: on scroll and on resize, compare scrollLeft with clientWidth and scrollWidth and set a class for each side. Give the row scroll-padding as wide as the shadow, so focus does not land an item underneath it. Teams disagree on the cue. Many cut the last item in half on purpose and let it peek, which works until the row changes width and the cut lands in a gap again. Some add arrow buttons as well, for a mouse wheel that only scrolls down.',
  seoDescription:
    'Scroll two rows of filter chips with hidden scrollbars. One ends at a gap and looks complete; the other shades each edge that has more beyond it.',
  keywords: [
    'scroll shadows',
    'horizontal scroll indicator',
    'scroll-driven animations',
    'animation-timeline scroll()',
    'hidden scrollbar',
    'filter chips',
    'UI micro-interactions',
  ],
  doRule:
    'Shade each edge of a sideways-scrolling row or table while more lies past it, and drop the shade at that end: use animation-timeline: scroll(), or on scroll and resize compare scrollLeft, clientWidth and scrollWidth.',
  dontRule:
    'Hide the scrollbar on a chip row, carousel or wide table and leave nothing at its edges, so a row that ends in the gap between two items looks complete.',
  principles: [
    {
      slug: 'signifiers',
      how: 'Both rows scroll equally well, and only one of them says so.',
    },
  ],
  a11y: {
    keyboard: [
      'Each row is one Tab stop, at the filter that last had focus, and the arrow keys, Home and End move focus along it. Each filter scrolls into view as it takes focus. In With, scroll-padding stops it clear of the shadow; in Without, it stops at the very edge.',
      'Enter or Space picks the focused filter, and the count above the items changes with it.',
    ],
    pointerAndTouch: [
      'Swipe a row sideways on a touch screen. With a mouse, turn the wheel over a row or press and drag it. The wheel scrolls the row until it reaches an end, then scrolls the page again. A drag does not pick the filter it started on.',
      'Each filter is 36 px tall and answers a press in a 44 px tall area.',
    ],
    screenReader: [
      'A screen reader reads each row as a list of nine buttons, so it says how many filters there are whether they are in view or not. The shadow is for people who look at the screen.',
      'The Past the edge line under each row says in words how many filters lie beyond each edge, and reaching the end of a row is announced. Each filter says whether it is pressed. The shadows and the count overlay are hidden from screen readers.',
    ],
    motion:
      'The shadows fade in and out in 140 ms as a row scrolls. Under prefers-reduced-motion they appear and go at once.',
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
};
