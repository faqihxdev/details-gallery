import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Feedback in place',
  category: 'Feedback',
  group: 'Loading, saving and status',
  colour: '#069091',
  cardSummary: 'The button you pressed answers for itself, instead of a message in a far corner that could be about any of them.',
  description:
    'Someone who presses a button is looking at that button. A message in a corner of the window is outside that spot, so it is easy to miss. Nielsen Norman Group describes exactly this: a notice at the top of a shop’s page went unseen because the shopper was looking at the add-to-cart button. So let the button answer: Add turns into Added with a tick, then back. The same holds for Copy, Follow and Save, for a switch that saves as it flips, and for an error, which belongs beside the thing that failed. Teams disagree on messages in a corner. GitHub’s Primer advises against them altogether, partly because they can show far from what set them off. IBM’s Carbon keeps them, but asks that news of what someone just did shows in the part of the page they are working in. A corner is right when the thing pressed is gone, as after a delete, or when the result comes later, once the person has moved on. Then name the item in the message.',
  seoDescription:
    'Press Add in two grocery lists. One answers with a message in the far corner of the window, the other on the button you pressed. See which one you notice.',
  keywords: [
    'toast notification',
    'inline feedback',
    'button feedback',
    'clipboard',
    'add to cart confirmation',
    'copied button state',
    'proximity principle',
    'UI micro-interactions',
  ],
  doRule:
    'Answer a press on the control itself: swap its label to “Added” with a tick for about 2 s, at the same width, and say it in a polite live region. Keep toasts for when the control is gone or the result comes later, and name the item.',
  dontRule:
    'Call toast("Added") for something the pressed button could say. It shows outside where the person is looking, and in a list of the same buttons it does not say which one it answers.',
  principles: [
    {
      slug: 'proximity',
      how: 'Among ten buttons that all say Add, being close is what ties a message to the one it answers, and nothing is closer than the button itself.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab moves through the five Add buttons, and Enter or Space presses one. Focus stays on the button while it says Added, so it can be pressed again straight away.',
      'Holding Enter adds one item, not one for every repeat of the key.',
    ],
    pointerAndTouch: [
      'Every button has a target 44 px tall and 96 px wide, wide enough for both of its labels, so nothing beside it moves when it answers.',
      'Blur what you are not looking at keeps only the button in use sharp, in both windows. It is a rough picture of how sight falls off, not a measurement: how much a person takes in around that point varies.',
      'Zoomed in, or with a screen magnifier, a corner can be off the screen altogether. The button that was pressed is still in view.',
    ],
    screenReader: [
      'Both windows announce the same thing at the same moment in a polite live region: “Added Basil. 2 in the basket.” Changing a button’s label is not enough, since not every screen reader reads out a change to the button it is on.',
      'Each button’s name includes its product, as in “Add Basil”, and becomes “Added Basil” while the answer shows. The tick and the message in the corner are hidden from screen readers, since the live region says the same.',
    ],
    motion:
      'The label slides up into the answer and the tick draws itself; the corner message rises into place. Under prefers-reduced-motion both appear at once, and a second press on the same button blinks the tick instead of popping it.',
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
};
