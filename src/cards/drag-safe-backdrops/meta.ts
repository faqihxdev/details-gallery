import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Drag-safe backdrops',
  category: 'Navigation',
  group: 'Dialogs, menus and popovers',
  colour: '#9582fd',
  cardSummary: 'Selecting text in a dialog and letting go outside it does not close the dialog.',
  description:
    'People select text in a dialog to copy it: a code, an address, a link. A drag along a line overshoots its end, and when the dialog is small the mouse button comes up over the shade around it. The browser then sends a click to the element that holds both where the press began and where it ended, which is the shade, so a shade that closes on any click closes the dialog and the selection with it. The person meant to select, not to dismiss. Noting where the press began, and closing only when it began on the shade as well as ended there, keeps a click outside as a way out and leaves a drag alone. PrimeVue users reported it in 2022 against Dialog, and people still report it against Bluesky’s web app. The dialog element’s closedby="any" makes the same check itself, in browsers that support it; a shade built by hand has to make it.',
  seoDescription:
    'Select a recovery code in two dialogs and let go on the shade. One closes and loses the selection; the other stays open, and still closes on a plain click outside.',
  keywords: [
    'modal backdrop click',
    'scrim',
    'click outside to close',
    'dialog closes when selecting text',
    'mousedown mouseup backdrop',
    'overlay dismiss',
    'text selection',
    'UI micro-interactions',
  ],
  doRule:
    'Close a dialog from its shade only when the press began on the shade and ended there: note the target of pointerdown and of pointerup, and on click close only if both were the shade itself.',
  dontRule:
    'Close on any click whose target is the shade. A drag that starts in the dialog and ends outside it sends that click too.',
  principles: [
    {
      slug: 'error-prevention',
      how: 'Overshooting is part of how a hand selects text, so the trap to take away is the shade that treats the overshoot as an answer.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab reaches Done in either dialog, and Escape closes it, so nobody depends on the shade to get out. Show code opens the dialog again and moves focus into it, and closing sends focus back to Show code.',
      'The detail is about a mouse or trackpad. Selecting text from the keyboard does not involve the shade, so both dialogs behave the same there.',
    ],
    pointerAndTouch: [
      'With a mouse or trackpad the drag selects the code as usual. Let go anywhere on the shade: Without closes, With stays open with the code still selected. A click on the shade, pressed and released there, closes both.',
      'On a touch screen a drag is not a click, so phone browsers send no click for it. The card lets a finger drag along the code select it, and treats lifting the finger on the shade as a mouse button let go there, so the difference shows on a phone too. Backdrops that close on pointerup or touchend have the same fault on phones with no stand-in needed.',
      'Show the press marks where the press began and where it ended, in the With card.',
    ],
    screenReader: [
      'Each dialog has role="dialog" and is named by its title and described by its note. It covers only its own card, so it is not marked aria-modal, and the settings behind it are inert while it is open.',
      'What happened to the dialog is announced in a polite live region, such as “Kept open, with ‘M8XB’ still selected.”',
    ],
    motion:
      'The shade fades in and the dialog rises a few pixels as it opens. Under prefers-reduced-motion both appear at once.',
  },
  publishedAt: '2026-12-20',
  updatedAt: '2026-12-20',
};
