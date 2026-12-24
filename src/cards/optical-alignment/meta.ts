import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Optical alignment',
  category: 'Actions',
  group: 'Buttons and actions',
  colour: '#435296',
  cardSummary: 'A play triangle, or an icon beside a label, is moved a few pixels so that it looks centred, not just measures centred.',
  description:
    'CSS centres the box around a shape, and the eye centres the shape. For a square they agree. A triangle has most of its weight at its flat side: its centre of mass is a third of the way across, while the middle of its box is halfway. So a play triangle centred by its box sits too far left, by a sixth of its width. Rounded corners shorten the point, which makes it a seventh for the one here: 5 px in a 96 px button. The fix belongs in the icon. This triangle’s viewBox starts at -2 in place of 0, so it is right at every size and in every button, with no margin to remember. Apple’s guidelines say the same: put the adjustment in the asset as padding, then centre the asset. Check first whether your icon set has done it. We measured some play icons, on a 24-unit grid. Phosphor’s and Remix’s filled ones have their weight within 0.05 of the middle, and Google’s play_arrow is 0.3 to the left. Feather’s is 2.4 to the left and Bootstrap’s filled one 1.6, because both centre the box. A button with an icon and a label has the same trouble at its ends. Equal padding looks wider on the icon’s side, because the icon has blank space in its own box and is thin where letters are solid. Here, over the height of the small letters, 20 px of padding looks like 26.1 px before the plus and 21.6 px after the label. Taking 4 px off the icon’s side makes that 22.1 and 21.6. Android’s Material buttons go further, with 16 dp before an icon and 24 dp after the label. How far to go is a judgement. The sums give a place to start, and Vercel’s guidelines leave the last pixel to the eye.',
  seoDescription:
    'Compare a play button centred by its box with one centred by its weight, and a button with an icon and a label. The measures show what the eye feels.',
  keywords: [
    'optical alignment',
    'optical centering',
    'play button triangle',
    'icon button padding',
    'svg viewBox',
    'visual balance',
    'UI micro-interactions',
  ],
  doRule:
    'Centre a play triangle by its centre of mass: shift the SVG’s viewBox, here from 0 0 24 24 to -2 0 24 24, so every use is right. On a button with an icon before its label, make padding-inline-start about 4 px less.',
  dontRule:
    'Trust flexbox to centre a lopsided icon, nudge it with a fixed margin that is wrong at other sizes, move an icon its set has already moved, or cut the padding on both sides of a button because it has an icon.',
  principles: [],
  a11y: {
    keyboard: [
      'Both buttons are real buttons, so Tab reaches them and Enter or Space presses them. The arrow keys, Home and End change the size of the play button.',
      'The focus ring follows the button’s edge, which makes an icon that sits off centre easier to notice.',
    ],
    pointerAndTouch: [
      'Changing the viewBox moves the drawing and not the button, so the whole circle can still be pressed. It is 48 px at its smallest.',
      'Pause is two even bars, so it needs no moving. Only the triangle’s viewBox changes.',
    ],
    screenReader: [
      'The round button is named Play or Pause, and the other says Add to library or In library. Nothing plays and nothing is saved.',
      'Each press announces where the icon was, and a new size announces where it is now. The lines, dots and bars are hidden from screen readers, and the figures below them are text.',
      'padding-inline-start follows the reading direction, so the smaller side stays beside the icon in Arabic and Hebrew. An icon after the label needs padding-inline-end.',
    ],
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
