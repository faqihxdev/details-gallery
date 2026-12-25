import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Recent first',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#7332a0',
  cardSummary:
    'A long list of choices starts with the last few you used, and the whole list follows in its usual order.',
  description:
    'What someone chose last is what they are most likely to choose next. A team has forty people and most of one person’s tasks go to the same two or three, yet a list sorted A to Z sends them down to H for Hugo every time. No single hunt is long, and it is paid again on every task. Put the last few choices on top, under a small heading, and the second pick is one press. The whole list follows in its usual order with those people still in it, so anyone who looks under H finds Hugo where he always was. Sears and Shneiderman tried the idea on font menus in 1994: with the few most used fonts in a section of their own at the top, people chose 17 to 58% faster. They moved those fonts out of the list below. In 2006 Gajos and colleagues compared ways of adapting a toolbar, and the one people strongly preferred, and worked faster with, copied what they used to a place of its own and left the originals alone. Three to five are enough: more, and the top becomes a second list to read. Work the order out when the list opens and hold it until it closes, so no row moves under the pointer. Keep the recent choices for each field, on the device, or with the account where people change devices. On a shared device they show the next person what the last one chose, so leave them out where that is private, and let people clear them. Where the next choice is nearly always the last one again, start with it already chosen. A long list should answer typing too, and recent choices come before that, since they need no typing at all. The same holds for countries, labels, emoji, colours, commands and files.',
  seoDescription:
    'Assign two tasks to the same person from a list of forty. One list makes you scroll to them again; the other keeps the people you used last on top.',
  keywords: [
    'recently used items',
    'recent selections dropdown',
    'long select list UX',
    'split menu',
    'frequently used options',
    'assignee picker',
    'UI micro-interactions',
  ],
  doRule:
    'Above a long list of choices in a select, combobox or menu, show the 3 to 5 this person picked last, newest first, under a Recent heading, and keep them in the full list below. Save them per field in localStorage or with the account, and set the order when the list opens.',
  dontRule:
    'Make people find the same choice in a long list every time. Do not sort the whole list by use, take recent choices out of their usual place, reorder a list while it is open, or show private choices on a shared device.',
  principles: [
    {
      slug: 'efficiency-of-use',
      how: 'The people used last are a shortcut that nobody has to learn, and the full list stays as it was for everyone else.',
    },
  ],
  a11y: {
    keyboard: [
      'Assign opens the list with focus on its first row. In With that is the person used last, so Enter picks them at once. Up and Down Arrow move a row, Page Up and Page Down move five, and Home and End go to the ends.',
      'Enter or Space picks the focused person. Escape or Cancel closes the list with nothing changed. Either way focus returns to the button that opened it.',
      'In Without a task that already has someone opens at that person, as a native select does. In With it opens at the top, where Recent is, on that person’s row when they are in it.',
    ],
    pointerAndTouch: [
      'Rows are full width and 44 px tall. Assign, Change and Cancel are 40 px tall with a 44 px hit area.',
      'The list scrolls inside its own frame with the wheel or a drag, and reaching either end of it does not move the page.',
      'A finger gains most from Recent. It has no Page Down or End, so every row between the top and the choice is swiped past.',
    ],
    screenReader: [
      'The list is a listbox named for its task, in two groups, Recent and All people, so a screen reader says which group a row is in. The task’s present person is ticked in both groups and is the selected option once, in Recent when they are there, since a listbox that takes one choice has one selected option.',
      'A pick is announced once, politely: who got the task and how many rows away they were. The counts under the list are plain text, not live regions.',
    ],
    motion:
      'The list rises 10 px and fades in over 240 ms as it opens. Under prefers-reduced-motion it appears at once.',
  },
  publishedAt: '2026-12-25',
  updatedAt: '2026-12-25',
};
