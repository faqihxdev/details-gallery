import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Optical alignment',
  category: 'Actions',
  group: 'Buttons and actions',
  colour: '#435296',
  cardSummary:
    'A label, a count and a play triangle look centred in their buttons, because what is drawn is centred and not the box around it.',
  description:
    'CSS centres boxes, and the eye sees what is drawn in them. The two are often not the same. A font keeps room above its capitals for accents and room below the baseline for the tail of a g, and few fonts keep the same amount of each. So an icon and a word can both be centred, with align-items: center doing just what it should, and the word still looks too high or too low. Both sides here centre everything. Their buttons are set in League Spartan, which stands high in its box, so Save ends 3 px above the middle and the 3 in its badge 2 px. It is not a rare font’s problem. We checked the measurements published for 1,934 fonts, most of them on Google Fonts. In about one in four, the middle of the capitals is at least 1 px off the middle of the box at 16 px, and it grows with the text. Segoe UI, which Windows uses, is 1 px low, and Inter is exact. Changing the padding by hand hides it until the font or its size changes. text-box: trim-both cap alphabetic removes the cause: the box then ends at the top of the capitals and at the baseline, so centring the box centres the letters. It goes on a span round the text. On the button itself, if that is a flex or grid container, it does nothing, and the span does not inherit it. Chrome and Edge 133, Safari 18.2 and Firefox 154 have it, and an older browser ignores it and shows the word where it was. The box gets shorter too, so give the button a height or padding of its own. A browser puts letters on whole pixels, so half a pixel can be left over, unless the heights of the capitals and the button differ by an even number of pixels, as they do here. The play button is the same thing sideways. A triangle has most of its weight at its flat side, so centred by its box it sits about 2.9 px too far left in this 56 px button. The fix belongs in the icon: this one is drawn on a 24-unit grid and its viewBox starts at -2 in place of 0, so it is right at every size. Check first whether your icon set has done it. On a 24-unit grid, Phosphor’s and Remix’s filled play icons have their weight within 0.05 of the middle, while Feather’s is 2.4 to the left and Bootstrap’s filled one 1.6.',
  seoDescription:
    'Everything here is centred by CSS, and half of it looks wrong. See a label, a count and a play button under a magnifying glass, and the one line that fixes the text.',
  keywords: [
    'optical alignment',
    'text not vertically centered in button',
    'align icon with text',
    'text-box-trim',
    'text-box: trim-both cap alphabetic',
    'play button triangle',
    'badge number centering',
    'UI micro-interactions',
  ],
  doRule:
    'On a one-line label in a button, badge, chip or tab, wrap the text in a span with display: block and text-box: trim-both cap alphabetic, and centre the span with flex, with the height or padding on the control. Move a play triangle’s viewBox by as much as its weight is off centre: on a 24-unit grid, usually from 0 0 24 24 to about -2 0 24 24. Then zoom in and compare the space above the capitals with the space below the baseline.',
  dontRule:
    'Trust align-items: center to look centred, since a font’s box is rarely even around its letters. Don’t put text-box on a flex or grid button, where it does nothing. Don’t nudge the text with padding or top: 1px, which is wrong at the next size or font, or move a triangle its icon set has already moved.',
  principles: [],
  a11y: {
    keyboard: ['Tab reaches Play, Save and the bag, and Enter or Space puts that one under the glass.'],
    pointerAndTouch: [
      'All three are 56 px tall. Only what is drawn moves, so the whole button stays there to press.',
    ],
    screenReader: [
      'Each button says what it is and whether it is the one under the glass. Pressing it announces how far off centre it is.',
      'The enlarged copy and its marks are hidden, and the figures under them are text.',
    ],
    motion: 'The enlarged part grows in over 240 ms. Under prefers-reduced-motion it is there at once.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-25',
};
