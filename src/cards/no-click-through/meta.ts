import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'No click-through',
  category: 'Actions',
  group: 'Dialogs, menus and popovers',
  colour: '#b25c68',
  cardSummary: 'The click that closes a menu only closes the menu, and does not press what is under it.',
  description:
    'People close a menu by clicking anywhere else, and they rarely look at what anywhere else is. A menu that closes on any click outside it does nothing to stop that click, so it goes on to the row, the link or the Delete button under the pointer. Here it joins a room with your mic on. Stopping the click before it arrives makes the first click mean “close this” and leaves the second for the list. Teams disagree about it. Microsoft’s guidelines for Windows apps say the tap that closes a flyout is typically absorbed, and does not press a button behind it. In Mozilla’s long bug about popups that swallow clicks, people on Windows and Linux were said to want the click passed on, and people on a Mac to want it only to close. A native popover="auto" passes it on in Chrome 159, while a modal dialog with closedby="any" does not. So decide by what is underneath. Stop the click where a press acts at once and is hard to take back: joining, sending, deleting, paying. Passing it on saves a click where a stray press costs nothing, as in an editor where people go from menu to canvas all day.',
  seoDescription:
    'Click outside an open menu to close it. In one card the same click joins the room under it, with your mic on. In the other it only closes the menu.',
  keywords: [
    'click outside to close menu',
    'click-through',
    'light dismiss',
    'dropdown outside click',
    'popover auto click',
    'accidental click',
    'UI micro-interactions',
  ],
  doRule:
    'While a menu is open, catch the next click outside it in the capture phase: close the menu, then preventDefault() and stopPropagation(). Cancel its mousedown too, so focus stays put and no focusout handler closes the menu first. Let clicks with detail 0 through: a key or a screen reader sent them.',
  dontRule:
    'Close on pointerdown and count the click as handled: it still arrives underneath, and on touch even a transparent layer removed at pointerdown lets it by. popover="auto" passes it on too.',
  a11y: {
    keyboard: [
      'Sort opens the menu with Enter, Space or the Down arrow and puts focus on the chosen order. The arrow keys, Home and End move, Enter picks, and Escape closes the menu and puts focus back on Sort.',
      'Tab closes the menu and moves on to the first room. Nothing is held back from the keyboard: Enter on a room always joins it, in both cards.',
      'In the With card the click that closes the menu does not take focus with it, so focus goes back to Sort if it was in the menu.',
    ],
    pointerAndTouch: [
      'The same rule covers a mouse, a pen and a finger, because each ends in a click. A finger that scrolls the page sends no click, so scrolling works with the menu open and leaves it open.',
      'While the menu is open in the With card, the rooms do not light up under the pointer, since a click there would not press them.',
      'A transparent layer under the menu, which closes it on click, works too, but a list with its own scrolling does not scroll while the layer covers it.',
      'Each card’s menu answers to clicks inside its own list, so closing one leaves the other open to compare.',
    ],
    screenReader: [
      'A click sent by a screen reader without a pointer was aimed at one button, so it goes through in both cards and closes the menu as well. One that sends a full tap instead only closes the menu, and says so.',
      'The result is announced politely, such as “Closed the menu and nothing else. Hiring panel was under the click.”',
      'The dashed ring that Show the click draws is hidden from screen readers.',
    ],
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
