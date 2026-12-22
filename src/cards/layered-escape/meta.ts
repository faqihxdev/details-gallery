import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Layered Escape',
  category: 'Navigation',
  group: 'Dialogs, menus and popovers',
  colour: '#4ec0ed',
  cardSummary: 'Escape closes the menu you just opened and leaves the dialog under it open.',
  description:
    'Escape means “close this”, and with a menu open inside a dialog there are two things it could close. The person means the one they opened last. When the menu and the dialog each listen for the key on their own, one press closes both, and the half-filled form goes with them. A Headless UI user reported it in 2021 for a popover in a dialog, and it was fixed. The same report against Semantic UI React, for a dropdown in a modal, has been open since 2018. The browser gets it right when both layers are its own: with a dialog opened by showModal() and a popover="auto" or a select inside it, each Escape closes one. The trouble starts when one of the two is built by hand. A menu that handles Escape inside a native dialog has to call preventDefault(), because stopPropagation() alone does not stop the dialog from closing.',
  seoDescription:
    'Open a menu inside a dialog and press Escape. In one card both close and the form is gone. In the other the menu closes first, and the dialog on the next press.',
  keywords: [
    'escape key modal',
    'nested dialog escape',
    'dropdown inside modal',
    'popover light dismiss',
    'overlay stack',
    'dismissable layer',
    'UI micro-interactions',
  ],
  doRule:
    'Close one layer per Escape, the newest first. showModal() with popover="auto" does it for you. For hand-built layers, keep one stack and one Escape listener that ignores event.repeat; a hand-built menu in a native dialog must call preventDefault() on that keydown.',
  dontRule:
    'Give each menu and dialog its own Escape listener on document, so one press closes them all, or rely on stopPropagation() to keep a native dialog open.',
  a11y: {
    keyboard: [
      'Tab to Calendar and press Enter, Space or the Down arrow. Focus moves into the menu, where the arrow keys, Home and End move between calendars, Enter picks one, and Tab closes the menu.',
      'In the With card the first Escape closes the menu and puts focus back on Calendar, and the second closes the dialog and puts focus on New event. In the Without card the first Escape does both. With no menu open, Escape closes the dialog in both cards.',
      'A held Escape counts as one press, so its repeats do not go on to close the dialog.',
    ],
    pointerAndTouch: [
      'Most phones and tablets have no Escape key, so each card draws one. It does what the real key does, and it dips when you press the real one.',
      'A click in the dialog outside the menu closes only the menu, in both cards. The shade does not close the dialog in either, so Escape is the only difference. The fields, menu items and buttons have hit areas 44 px tall.',
    ],
    screenReader: [
      'Each dialog has role="dialog" and is named “New event”. It covers only its own card, so it is not marked aria-modal, and the day behind it is inert while it is open. Calendar says it opens a menu and whether it is open, and the chosen calendar is a checked menu item.',
      'What Escape closed is announced once, politely, such as “Escape closed the menu. The dialog is still open.”',
    ],
    motion:
      'The dialog rises a few pixels as it opens, and the menu settles into place under its button. Under prefers-reduced-motion both appear at once.',
  },
  publishedAt: '2026-12-22',
  updatedAt: '2026-12-22',
};
