import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Steady accordions',
  category: 'Navigation',
  group: 'Pages, lists and search',
  colour: '#e5bc1d',
  cardSummary: 'The question you press stays under the pointer while the long answer above it closes.',
  description:
    'Many accordions keep one section open, so opening the next closes the last. When the one that closes is further up, everything below it moves up by its height. The question you pressed leaves the window with its answer, and you are left among questions you did not ask. Browsers have scroll anchoring to stop such jumps, but it holds on to the first thing in view. Right after you finish a long answer, that is the end of the answer, the very part that closes. In our tests in Chrome 159, Firefox 150 and a WebKit 27.2 build, details elements that share a name moved the header by the whole height of the closed answer, and Bootstrap 5.3’s accordion lost it too. So note where the pressed header is before anything changes, then in each frame until the sections settle, scroll by as much as it has moved. The page has to have that much scroll to give: near its top it stops at 0, and the header moves by the rest. CSS alone can do it in some markup. Where headers and panels are siblings, with no wrapper around each section, overflow-anchor: none on the panels leaves the browser only headers to hold on to. That needs Chrome 56, Firefox 66 or Safari 27. The simplest answer is not to close the others. GOV.UK’s accordion can show several sections at a time, Nielsen Norman Group advises letting people open more than one, and the accessibility specialist Eric Eggert warns that people easily lose their place when one section opens and another closes, above all when the lengths differ. Closing the rest still suits steps done one at a time, such as a checkout.',
  seoDescription:
    'Open a question under a long answer in two help pages. In one the header flies out of view as the answer above closes; in the other it stays under the pointer.',
  keywords: [
    'accordion scroll jump',
    'collapse',
    'collapsible',
    'disclosure',
    'details name attribute',
    'exclusive accordion',
    'overflow-anchor',
    'scroll anchoring accordion',
    'accordion header scrolls out of view',
    'UI micro-interactions',
  ],
  doRule:
    'Let sections stay open. If opening one must close another, save the pressed header’s getBoundingClientRect().top, then in each animation frame until the motion ends add its new top minus the saved one to the scroller’s scrollTop.',
  dontRule:
    'Close a long section above the pressed one, with <details name> or a single-open accordion, and trust scroll anchoring to hold the header: it anchors to the answer that is closing.',
  principles: [
    {
      slug: 'visual-stability',
      how: 'The jump is as tall as the answer that closed, so the more there was to read, the further away the next question goes.',
    },
  ],
  a11y: {
    keyboard: [
      'Each question is a summary element: Tab moves between them, and Enter or Space opens and closes one. The arrow keys scroll the page they are in.',
      'In the Without card, focus stays on the pressed question after it has left the window, so what you see and where you are come apart. In the With card the two stay together.',
    ],
    pointerAndTouch: [
      'Each question is 44 px tall across its whole width. The dashed box marks where the one you pressed was, and goes once you scroll.',
      'Scrolling while the sections move, by wheel, finger or key, ends the hold at once, so the page never fights your hand.',
    ],
    screenReader: [
      'The questions are native details elements that share a name, so their open and closed states are read out, and the browser closes the last one. Each page is a region called Before you arrive.',
      'After each press a status says whether the question stayed where it was, or how far it moved and whether it is out of view.',
    ],
    motion:
      'Sections open and close in 240 ms where the browser can animate to a natural height, and the page follows in every frame. Under prefers-reduced-motion both happen at once.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
