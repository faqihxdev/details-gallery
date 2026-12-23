import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Shift-click ranges',
  category: 'Controls',
  group: 'Pages, lists and search',
  colour: '#0238ee',
  cardSummary: 'Click the first checkbox and Shift-click the last, and everything between them is ticked too.',
  description:
    'File lists and mail have taught people to select a run of things with two clicks: the first, then the last with Shift held. A plain list of checkboxes ignores Shift, so twelve screenshots cost twelve clicks. The browser has no range for checkboxes, so the page has to add it. The range starts at the last box clicked without Shift and takes that box’s state, so clearing one and Shift-clicking another clears everything between them. It follows the order on screen, so remember the starting item itself and look up its place at each click: a saved index is wrong after a sort or a filter. Libraries differ on two points. GitHub’s check-all copies the state of the box just clicked, so ending a range on a box that is already ticked clears the range, and it starts the next range from the last box clicked, with Shift or without. Here the start stays put until the next plain click, so a second Shift-click corrects one that went too far. Labels are the trap. In our tests a Shift-click on a checkbox’s label selected the text between the two rows and ticked nothing, in Chrome 159 and Firefox 150. With user-select: none on the rows Chrome ticks the box, and Firefox still does not. Stretching the checkbox itself over the row works in both.',
  seoDescription:
    'Tick twelve screenshots in two albums. One takes twelve clicks; the other takes two, a click on the first and a Shift-click on the last.',
  keywords: [
    'shift click checkboxes',
    'select range of checkboxes',
    'multi-select list',
    'bulk selection',
    'shift select JavaScript',
    'label shift click Firefox',
    'UI micro-interactions',
  ],
  doRule:
    'Stretch each row’s checkbox over the row. On Shift-click or Shift+Space, give every row from the last one clicked without Shift to this one the start row’s state, in screen order. A second one replaces that range. Announce the count.',
  dontRule:
    'Keep the start as an index, which a sort or filter makes wrong, rely on a <label>, where Firefox ignores a Shift-click, or read Shift only from the click: Firefox leaves it off the click Space makes, so read it on keydown.',
  a11y: {
    keyboard: [
      'Each photo is a checkbox and a Tab stop. Space ticks it, and Shift+Space ticks everything from the last one ticked with Space alone, as the ARIA listbox pattern suggests.',
      'Firefox leaves Shift off the click that Space makes, so the demo reads it from the key press.',
      'A press of Space counts as a click in both albums.',
    ],
    pointerAndTouch: [
      'The whole photo is the checkbox, so there is no small box to aim for. Each is 54 px wide on a 390 px phone.',
      'The dashed line marks the photo a range would start from. Show the start turns it off.',
      'A touch screen has no Shift key. Phones need another way to take a run, such as a long press and a drag across the photos, or Select all.',
      'Tick the screenshots in both plays the clicks in each album with a drawn pointer, for anyone without a mouse or a Shift key.',
    ],
    screenReader: [
      'Each checkbox is named by what it is and its time, such as “Screenshot, 09:41”, in a list named Recents.',
      'The count is announced politely after each change. A range is announced as one message, such as “Ticked 5 photos, from 09:41 to 09:45. 5 selected.”, and not as one per photo.',
    ],
    motion:
      'A ticked photo shrinks a little inside its frame, and the tray’s pointer moves between photos. Under prefers-reduced-motion the photo changes at once and the pointer jumps.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
