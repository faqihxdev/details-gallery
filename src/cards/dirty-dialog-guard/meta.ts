import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Dirty dialog guard',
  category: 'Forms',
  group: 'Dialogs, menus and popovers',
  colour: '#db7006',
  cardSummary: 'An untouched dialog closes on Escape or a click outside. One you have typed in asks first.',
  description:
    'Escape and a click on the shade round a dialog are quick ways out, and that is right while the dialog is empty. Once someone has typed into it, the same key or a stray click throws the text away with no way back. Radix, Headless UI and MUI all close their dialogs on Escape and outside clicks unless the app steps in, so most apps never do. A guarded dialog checks first: untouched, it closes at once; edited, it asks “Discard your comment?” with Keep editing as the answer Enter gives. Teams differ on whether Cancel should ask too. Here it does, since Cancel loses the same text.',
  seoDescription:
    'Type a comment in a dialog, then press Escape or click outside. One dialog throws the text away; the other closes at once only when nothing was typed.',
  keywords: [
    'unsaved changes dialog',
    'discard changes confirm',
    'modal close on escape',
    'click outside to close',
    'prevent accidental dialog close',
    'dirty form guard',
    'UI micro-interactions',
  ],
  doRule:
    'Close an untouched dialog at once on Escape, a click outside or Cancel. Once its fields differ from how they opened, ask before throwing them away, with Keep editing as the default answer and the caret back where it was.',
  dontRule:
    'Let Escape or a stray click on the shade close a dialog that holds typed work, or ask “Are you sure?” even when nothing was typed.',
  principles: [
    {
      slug: 'error-prevention',
      how: 'It asks only when there is something to lose, so the question stays rare enough to be read.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab to Add comment and press Enter. Focus goes to the comment field, Tab and Shift+Tab stay inside the dialog, and Ctrl+Enter, or Cmd+Enter on a Mac, posts.',
      'With nothing typed, Escape closes both dialogs. With text typed, Escape closes the Without dialog and opens the question in the With dialog, where focus lands on Keep editing. Escape or Enter there goes back to the field with the caret where it was.',
      'A held Enter or Escape acts once, so it cannot ask and answer the question, or close the dialog and open it again, in one press. Escape pressed while an input method is composing a character is left to the input method in both dialogs.',
    ],
    pointerAndTouch: [
      'Clicking or tapping the shade round a dialog is the same as Escape. A click counts as outside only when it starts outside, so a text selection dragged past the dialog’s edge does not close it in either card.',
      'Buttons have 44 px hit areas, and the comment field uses 16 px text, so phones do not zoom in on it.',
    ],
    screenReader: [
      'Each dialog has role="dialog" and aria-modal="true" and is named “Add a comment”. The question is a role="alertdialog" named “Discard your comment?” and described by how many characters would go, and opening it moves focus to Keep editing, so it is read out at once. While it asks, the rest of the dialog is inert.',
      'Posting, discarding and text thrown away by a close are announced once, politely. When a dialog closes, focus goes back to Add comment in both cards.',
    ],
    motion:
      'The shade fades in and the dialog rises a few pixels as it opens, and the question settles in the same way. Under prefers-reduced-motion each appears at once.',
  },
  publishedAt: '2026-12-20',
  updatedAt: '2026-12-20',
};
