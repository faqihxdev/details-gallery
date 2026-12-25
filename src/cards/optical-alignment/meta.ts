import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Optical alignment',
  category: 'Actions',
  group: 'Pages, lists and search',
  colour: '#435296',
  cardSummary:
    'An icon stays level with the first line of its text however long the text gets, and a small word beside a big price stands on the same baseline.',
  description:
    'CSS lines up boxes, and the eye lines up what is drawn in them. An icon beside one line of text looks right with align-items: center, so that is what most rows get. Then the text grows, by a description, a longer name or a narrower screen, and the icon slides to the middle of the block, level with nothing. Here it ends about 20 px below its title. An icon belongs to the first line. Align the row to its start and put the icon in a box as tall as one line of the text, which is height: 1lh, centred in it. Then it is centred on that line at any text size, with no margin to remember. The same box holds a checkbox, or the arrow at the end of a row. An icon left inside a sentence has the opposite trouble. It stands on the baseline like a letter, so its middle is above the middle of the words, by about 3 px for the clock here. Text beside text has a line of its own, the baseline. Centred, the small words float 5.5 px above the foot of the big price; with align-items: baseline both stand on it. How close is close enough is a judgement. The middle of a line is not quite the middle of its capitals, and in this font the difference is half a pixel. Some fonts are further off, and there text-box: trim-both cap alphabetic cuts the box down to the letters first. Centring the icon on the whole block is right when it stands for the block and not for its title, such as a large photo beside two lines. The play button shows the same thing sideways. A triangle has most of its weight at its flat side, so centred by its box it sits too far left, by about 3 px in this 56 px button. The fix belongs in the icon: this one’s viewBox starts at -2 in place of 0, so it is right at every size. Check first whether your icon set has done it. We measured some play icons, on a 24-unit grid. Phosphor’s and Remix’s filled ones have their weight within 0.05 of the middle, and Google’s play_arrow is 0.3 to the left. Feather’s is 2.4 to the left and Bootstrap’s filled one 1.6, because both centre the box.',
  seoDescription:
    'Open a row and watch its icon. Centred on the block, it slides about 20 px off its title. Lined up with the first line, it stays. A price and a play button too.',
  keywords: [
    'align icon with text',
    'icon first line alignment',
    'align-items baseline',
    'css 1lh icon',
    'optical alignment',
    'play button triangle',
    'text-box-trim',
    'UI micro-interactions',
  ],
  doRule:
    'Beside text that can wrap or has a second line, set the row to align-items: flex-start and wrap the icon, checkbox or chevron in a box with display: flex, align-items: center, height: 1lh, flex: none and the title’s font size and line height. Put text of two sizes on align-items: baseline. Shift a play triangle by its weight: viewBox -2 0 24 24.',
  dontRule:
    'Centre an icon on a whole block with align-items: center, leave an inline svg standing on the baseline, or fix either with margin-top: 2px, which is wrong at the next text size. Check with the longest text, not only with one line. Don’t move a triangle its icon set has already moved.',
  principles: [
    {
      slug: 'proximity',
      how: 'An icon level with its title reads as part of it. Once it slides down it stands closest to the description, and names nothing.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab reaches Play and then each row. Enter or Space opens and closes a row, and the ring goes round the whole of it.',
    ],
    pointerAndTouch: [
      'A row can be pressed anywhere, its description included, and is at least 44 px tall. Play is 56 px.',
      'Only the drawing moves. Changing the triangle’s viewBox leaves the whole circle to press.',
    ],
    screenReader: [
      'Each row’s button says its name and whether it is expanded. A closed description is inert, so it is not read.',
      'Opening a row announces how far its icon slid. The icons, dashed lines and bars are hidden, and the figures under them are text.',
      'The rows follow the reading direction, so in Arabic and Hebrew the icon stands to the right of its title.',
    ],
    motion: 'A row opens in 240 ms and takes a centred icon with it. Under prefers-reduced-motion both are in place at once.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-25',
};
