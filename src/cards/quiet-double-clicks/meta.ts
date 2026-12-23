import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Quiet double-clicks',
  category: 'Controls',
  group: 'Buttons and actions',
  colour: '#95590f',
  cardSummary: 'Pressing a control quickly never selects the text beside it.',
  description:
    'To a browser two quick presses are a double-click, which selects a word, and three select the whole line. A plain button is safe: in Chrome 159, Firefox 150 and a WebKit 27.2 build, pressing one quickly selected nothing. What is around it is not. Press + until it stops and a few presses more, and the extra ones select “Only 5 left” or the number. Bootstrap, MUI and shadcn/ui each give a disabled button pointer-events: none, so a press on it lands on the group behind, and there it is a double-click on text. Two presses in the gap between the buttons do the same, and so do two on a checkbox’s label, on a summary, or on a div made to act as a button. All three libraries also put user-select: none on the button, which does not help once presses go through it. It has to go on what the press lands on: the whole group and the label. The number takes user-select: text, so it can still be copied. Cancelling mousedown when its detail is over 1 also works, but on the group it stops people double-clicking the number to copy it. Keep the area small. The CSS specification asks authors to pick out the parts likely to be selected by accident and leave the rest alone, since text that cannot be selected costs people more. A label is the trade: here its words cannot be copied.',
  seoDescription:
    'Press + quickly until it stops, and keep going. In one card the extra presses select the text beside it. In the other nothing is selected, and the number still copies.',
  keywords: [
    'user-select none',
    'double-click selects text',
    'quantity stepper',
    'prevent text selection on button click',
    'pointer-events none disabled button',
    'checkbox label selection',
    'UI micro-interactions',
  ],
  doRule:
    'Set user-select: none on the whole stepper, pager or toolbar, gaps included, and on checkbox labels and summaries. Set user-select: text on the number inside. Write -webkit-user-select beside each, for Safari.',
  dontRule:
    'Rely on user-select: none on the button alone: once disabled with pointer-events: none, it lets quick presses through to the group, which select its text. Nor set it on the page or on text people copy.',
  a11y: {
    keyboard: [
      'One fewer, One more and Gift wrap are each a Tab stop. Enter or Space presses a button, and Space ticks the box. Keys never select text, so both cards behave the same.',
      'At a limit the button is aria-disabled and not disabled, so it keeps focus and the next Tab goes where people expect. It has the same pointer-events: none that libraries give a disabled button.',
    ],
    pointerAndTouch: [
      'The dashed line that Show the area draws marks where a press cannot start a selection. The number inside it is left out: double-click it to select it, in either card. The stock line, the name and the prices can be selected too.',
      'Two quick taps selected nothing in either card in Chrome’s touch emulation, so this is for a mouse or a trackpad. On a phone two quick taps can zoom the page, and touch-action: manipulation on the buttons and the label stops that.',
      'A page cannot send a double-click that selects text, so Press + 6 times in both draws the pointer and selects the stock line itself, but only where the card’s own CSS lets a selection start.',
      'The buttons and the label are 44 px tall.',
    ],
    screenReader: [
      'user-select changes nothing that is read out. The stepper is a group named after the item, and its number is an output, so each new quantity is announced.',
      'What the presses selected is announced politely once they stop, such as “Pressed + after it stopped at 5, and nothing was selected.”',
    ],
    motion:
      'Only the played run moves: a drawn pointer glides to the + button. Under prefers-reduced-motion it appears there at once.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
