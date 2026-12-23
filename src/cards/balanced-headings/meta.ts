import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Balanced headings',
  category: 'Navigation',
  group: 'Pages, lists and search',
  colour: '#afb467',
  cardSummary:
    'A heading that wraps splits into lines of about the same length, so its last word is not left on a line of its own.',
  description:
    'A browser fills each line before it starts the next, so the last line gets whatever is left. In a heading that is often one word, and the larger the type, the more it shows. Breaking the line by hand only suits one width: the same heading meets phones, narrow columns, larger text and other languages. text-wrap: balance leaves it to the browser, which finds the narrowest measure that still gives the same number of lines. The heading grows no taller, and nothing below it moves. It is meant for a few lines. Chrome stops at six: in Chrome 159 a heading of six lines was balanced and one of seven was not. Firefox stops at ten, and Safari sets no limit. The box keeps its full width and only the text gets narrower, so a heading with a background or a border shows the gap. Paragraphs want text-wrap: pretty, which avoids a short last line and still fills the width. Firefox does not have it yet, and wraps as usual. The two are not always headings for one and paragraphs for the other. The WebKit team suggests pretty for a heading that should be as wide as the picture above it, because balancing can make it much narrower. Balance works from Chrome 114, Firefox 121 and Safari 17.5, and an older browser wraps the heading as it always did.',
  seoDescription:
    'Narrow two pages with the same heading. In one the last word ends up alone on its line; in the other text-wrap: balance keeps the lines about even.',
  keywords: [
    'text-wrap: balance',
    'balanced headings CSS',
    'heading orphan word',
    'widow in headline CSS',
    'text-wrap balance vs pretty',
    'last word on its own line',
    'web typography details',
  ],
  doRule:
    'Set text-wrap: balance on every heading, card title and other short text that can wrap to between two and six lines. Set text-wrap: pretty on paragraphs, and on a heading that has to fill its width.',
  dontRule:
    'Break a heading by hand with <br> or a non-breaking space, which suits one width, or set balance on paragraphs or on *: Chrome ignores it past six lines, and the text no longer fills its box.',
  a11y: {
    keyboard: [
      'Page width moves with the arrow keys, Page Up and Page Down, and Home and End go to its ends.',
      'Try every width and Next story are ordinary buttons. The width can be changed while every width is being tried, which stops the run there.',
    ],
    pointerAndTouch: [
      'There is nothing to press in either page. The slider and both buttons are 44 px tall or have a hit area that is.',
      'People who enlarge the text or zoom in get different line breaks. Balance works them out again each time, and a break made by hand does not.',
    ],
    screenReader: [
      'Balancing changes only where the lines break. The heading is the same text in both cards, and is read as one sentence.',
      'After the width or the story changes, the length of the last line is announced politely for both cards. After every width has been tried, so is the number of widths that left a word alone.',
    ],
    motion:
      'Trying every width widens both pages from the narrowest to the widest in under three seconds, then puts them back as they were. Under reduced motion the widths are measured at once, and the pages stay as they are.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
