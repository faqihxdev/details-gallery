import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'keyboard-reordering',
  title: 'Keyboard reordering',
  medium: 'Lists you reorder, by pointer, touch and keyboard',
  category: 'Controls',
  family: 'Input',
  colour: '#0b7a3e',
  cardSummary: 'Anything you can drag into order also moves with a Move menu or the keyboard, and its new place is read out.',
  description:
    'A list that reorders only by dragging shuts out anyone who cannot hold a pointer down and steer it: a shaky hand, a head pointer, a voice control user, anyone on a keyboard. WCAG 2.5.7 asks that whatever a drag does can also be done with single taps or clicks, and adds that a keyboard way alone is not enough. Give each row a Move button whose menu says Move up, Move down, Move to top and Move to bottom. For the keyboard, the libraries that do this well, such as dnd-kit, let Space or Enter pick a row up, the arrow keys carry it, Space or Enter drop it and Escape put it back, with each step read out: "Pay rent, position 2 of 4." Teams disagree on that last part. Atlassian’s guidelines for Pragmatic drag and drop advise against arrow-key moves, since a direction means little to someone who cannot see the screen, and put every move in the menu instead. The menu is the floor; keyboard dragging is a shortcut on top of it.',
  seoDescription:
    'Reorder a list by drag, by keyboard and by a Move menu. See why drag-only lists fail WCAG 2.5.7 and how to announce each new position.',
  keywords: [
    'keyboard drag and drop',
    'accessible reorder',
    'sortable list accessibility',
    'WCAG 2.5.7 dragging movements',
    'move up move down',
    'aria-live announcements',
    'UI micro-interactions',
  ],
  doRule:
    'Give every draggable item a Move button with Move up, Move down, Move to top and Move to bottom. Let its handle pick it up with Space or Enter, carry it with the arrow keys and drop it with Space or Enter, and say its new position aloud after every move.',
  dontRule:
    'Make dragging the only way to reorder, or move an item without saying where it went. Don’t rebuild the list while a moved item has focus either: focus falls to the page.',
  a11y: {
    keyboard: [
      'In With, Tab reaches each task’s handle, named Reorder, and its Move button. On a handle, Space or Enter picks the task up, Up and Down Arrow carry it, Space or Enter drops it and Escape puts it back. Moving focus away also puts it back.',
      'Move opens a menu. Up and Down Arrow, Home and End walk its items, Enter picks one, and Escape closes it and returns to Move. Focus stays on the moved task.',
      'In Without, the handles take focus but ignore every key, as many drag-only lists do. The keys you press are counted.',
    ],
    pointerAndTouch: [
      'Hold a handle and drag a task up or down in either list. A drag starts after 6 px of movement, so a press on a handle is not a drag. In With, Escape during a drag puts the task back.',
      'In With, Move gives the same moves as taps, for anyone who cannot drag. Each handle is 44 by 48 px, and each Move button answers a press across a band 44 px tall.',
    ],
    screenReader: [
      'Each list is an ordered list named Priorities, so its length and every task’s position are read. Each handle is a button named for its task, Reorder Pay rent in With and Drag Pay rent in Without, and in With its keys are described. Move is a menu button.',
      'In With, every pick up, step, drop and cancel is announced through an aria-live region, with the task’s position: "Dropped Pay rent at position 1 of 4." Show what is heard prints it. In browse mode a screen reader’s press on the handle picks the task up and drops it. In Without, a drag is reported without its new position, since the list itself says nothing.',
    ],
    motion:
      'Rows slide into their new place and a held row lifts. Under prefers-reduced-motion nothing slides or lifts: rows change place at once, and the outline and the announcement carry the state.',
  },
  publishedAt: '2026-12-20',
  updatedAt: '2026-12-20',
};
