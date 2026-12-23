import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Roving focus',
  category: 'Controls',
  group: 'Buttons and actions',
  colour: '#df9575',
  cardSummary: 'A toolbar is one Tab stop with the arrow keys moving inside it, so getting past ten buttons takes one press.',
  description:
    'Every button is a Tab stop until someone says otherwise, so a toolbar of ten puts ten presses between a title and the text under it, and ten more on the way back. The ARIA toolbar pattern makes the group one stop. Tab goes in and out, and Left, Right, Home and End move between the buttons. The usual way is a roving tabindex: one button has tabindex="0", the rest have "-1", and the 0 moves with focus, so Tab later comes back to the button you left. What it saves is the passing. Walking to the seventh button takes about as many presses either way, unless End or going round from the first to the last is shorter. A control that needs the same arrows, such as a text field or a slider, does not belong in the row. If there has to be one, the pattern puts it last. Teams differ on the details. TinyMCE makes each group of buttons its own stop, which is quicker in a long toolbar and costs a press per group. The pattern leaves going round the ends, Home, End and returning to the last button to you. Chrome and Edge 150 do all of this from one attribute, focusgroup="toolbar wrap". Firefox and Safari did not have it in December 2026, so a toolbar for everyone still needs the script.',
  seoDescription:
    'Tab from a title to the text below it. One toolbar takes ten presses to pass, the other takes one and moves with the arrow keys. The ARIA toolbar pattern.',
  keywords: [
    'roving tabindex',
    'toolbar keyboard navigation',
    'ARIA toolbar pattern',
    'role toolbar',
    'focusgroup attribute',
    'arrow key navigation',
    'UI micro-interactions',
  ],
  doRule:
    'Give the toolbar role="toolbar" and a label. Keep tabindex="0" on one button and "-1" on the rest, and on Left, Right, Home and End move the 0 and focus together.',
  dontRule:
    'Leave every toolbar button as its own Tab stop, set tabindex="-1" with no arrow keys to reach those buttons, or send Tab back to the first button each time.',
  a11y: {
    keyboard: [
      'Start on a title and press Tab. In Without, focus stops on all ten buttons and reaches the text on press 11. In With, the toolbar takes one press and the text is press 2. Shift+Tab from the text goes back to the button you left.',
      'In With, Left and Right go round from one end to the other, and Home and End go to the first and last button. With Ctrl, Alt, Shift or Command held, the keys keep their browser meaning. Up and Down are left alone, for a menu button or a number field that needs them.',
      'A button with nothing to do, such as Clear styles at the start, has aria-disabled instead of disabled, in both cards, so focus still reaches it. That costs a press, but the button can be found, and focus is not lost when pressing it is what turns it off. Skipping disabled buttons is also common, and fits when a neighbour makes the missing one obvious.',
    ],
    pointerAndTouch: [
      'A mouse or a finger works the same in both cards. Clicking a button also makes it the toolbar’s stop.',
      'Tab and the arrows under each notice stand in for the keys. After the text, Tab goes back to the title and the count starts again. They do not open a phone’s keyboard; tapping a field does.',
      'Each button is 44 px tall. All ten share one row, so on a phone each is about 30 px wide.',
    ],
    screenReader: [
      'In With, the group is a toolbar named Text formatting, so a screen reader can say what it is on the way in, and people who know toolbars know to try the arrow keys. In Without, it is a plain group with the same name.',
      'Sighted people get a cue too: the whole toolbar is outlined while focus is in it, as well as the button.',
      'Every button is named, and says whether it is pressed or unavailable. Reaching the text is announced with the number of Tab presses it took. The numbers drawn on the stops are hidden from screen readers.',
    ],
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
