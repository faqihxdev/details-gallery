import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Middle truncation',
  category: 'Navigation',
  group: 'Pages, lists and search',
  colour: '#fa2021',
  cardSummary: 'A file name too long for its row is cut in the middle, so the end that tells it from the next one stays in view.',
  description:
    'Files that belong together tend to share a beginning and differ at the end: v1 and v2, signed and unsigned, a date, the extension. text-overflow: ellipsis cuts the end, so in a narrow panel they all read the same. Windows has a setting that cuts paths in the middle, and browsers do it for the file name beside a file input, but CSS has no way to ask for it. The CSS Working Group agreed in August 2026 to add one to text-overflow. The text is still being written, and Chrome 159 does not know it. Until then it takes a little script. The usual way is to split the name into two boxes, a beginning that shrinks and an end that does not. It looks right, but in Chrome a name split into two flex items copies as two lines, and the browser’s own search does not find words across the split. Here the name stays whole in one element with an ordinary ellipsis, and when it is wider than its row, a ::after shows its end again beside it. The script only decides whether the end is needed. CSS does the shrinking, and a name that fits is left alone. Where the end starts matters: the last ten characters of an unsigned file are “signed.pdf”. So it starts at the start of a word, within 16 characters, and it is counted in whole characters with Intl.Segmenter, so an emoji or an accent is never split. Teams disagree on whether to cut at all. A name that wraps hides nothing, and is better wherever there is room for a second line. Middle truncation also hides the middle, so names that differ only there still read the same.',
  seoDescription:
    'Pick the signed lease from two narrow lists. In one the long names are cut at the end and three read the same; in the other the end stays in view.',
  keywords: [
    'middle truncation',
    'filename',
    'filepath',
    'text-overflow ellipsis middle',
    'truncate file name keep extension',
    'ellipsis in the middle CSS',
    'long file names UI',
    'Intl.Segmenter truncate',
    'UI micro-interactions',
  ],
  doRule:
    'Keep a long file name whole in a span with text-overflow: ellipsis, inside a flex box. When the span’s scrollWidth passes the box’s clientWidth, show the last whole word or two in the box’s ::after: flex: none, content: attr(data-end) / "".',
  dontRule:
    'Cut file names with an end ellipsis alone, which hides the version and the extension, or put a shortened string or two halves in the page, which breaks copying, searching and reading aloud.',
  principles: [
    {
      slug: 'recognition',
      how: 'With their ends cut off, the signed lease and the unsigned one can be told apart only by opening them or by remembering which came first.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab goes through the Attach buttons in order, and Enter or Space attaches that file. Attaching another replaces it.',
      'Panel width moves with the arrow keys, and Home and End go to its ends.',
    ],
    pointerAndTouch: [
      'Each Attach button is 32 px with a hit area 44 px tall and wide.',
      'Selecting a name and copying it gives the whole name in both cards. Resting the pointer on a name shows it whole in a tooltip, but touch and keyboard users get no such tooltip, so a list where the middle matters needs a place that shows the full name.',
    ],
    screenReader: [
      'The whole name is read, once, in both cards. The end shown beside it is generated text with empty alt text, so it is not read a second time, and each button is named with the whole name, such as “Attach Floor-plan.png”.',
      'What was attached is announced politely, with how many names read the same on screen. After the panel width changes, that number is announced for both cards.',
    ],
    motion: 'Nothing moves. The names are cut again as the panels change width.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
