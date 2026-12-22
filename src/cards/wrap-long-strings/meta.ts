import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Wrap long strings',
  category: 'Forms',
  group: 'Pages, lists and search',
  colour: '#c374d5',
  cardSummary:
    'A pasted link or a long file name breaks onto the next line inside its bubble, instead of running past it and out of the chat.',
  description:
    'Screens get built and tested with short, tidy text. Then someone pastes a link, and since a browser breaks a line only at spaces, hyphens and a few other marks, the link stays on one line and runs out of its box. It goes under the control beside it, past the edge of the chat, and on a phone it can make the whole page scroll sideways. File names, email addresses and order codes do the same. One declaration on the text fixes it: overflow-wrap: anywhere lets a string break at any point, but only when it does not fit on a line of its own, so ordinary words stay whole. It adds no hyphen, and a copied link comes out in one piece. word-break: break-all fits the link too, but breaks at the edge of every line, through the middle of short words as well. The other value, overflow-wrap: break-word, looks the same in a plain block and differs inside a flex or grid row: by default an item there gets no narrower than its longest string, and break-word leaves that width as it was. In a 300 px row in Chrome, the same link pushed its neighbour 290 px out with break-word, and not at all with anywhere, or with break-word and min-width: 0. Set min-width: 0 as well, because a line in the same item that must not wrap, such as a name cut short with dots, holds the item open all over again. Teams disagree on which value to use everywhere. In a table with automatic column widths anywhere has a cost, as a column may then shrink to a few letters. One went from 89 px to 25 px in our test, so give each column a minimum width. Some apps shorten a long file name in the middle instead, which saves lines but hides part of the name.',
  seoDescription:
    'Send a long link to two chats. In one it runs past its bubble and out of the chat; in the other overflow-wrap: anywhere breaks it onto the next line.',
  keywords: [
    'overflow-wrap anywhere',
    'long URL breaks layout',
    'word-break break-all',
    'min-width 0 flex',
    'text overflow chat bubble',
    'horizontal scroll mobile',
    'responsive layout UX',
  ],
  doRule:
    'Set overflow-wrap: anywhere on text people write or paste: messages, names, file names, links, codes. Add min-width: 0 to the flex or grid child that holds it, and in a table give each column a min-width.',
  dontRule:
    'Leave user text at the default wrapping, so one long link runs past its box and scrolls the page sideways, or fix it with word-break: break-all, which splits ordinary words at the end of a line.',
  a11y: {
    keyboard: [
      'Tab goes through each Like, the message box and Send, and Enter in the box sends. In Without, the arrow keys scroll the chat sideways while a Like has focus.',
      'After a message is sent, focus is in the box, ready for the next.',
    ],
    pointerAndTouch: [
      'In Without the rest of the link is reached by swiping the chat sideways, or with Shift and the mouse wheel. A long word in Arabic or Hebrew runs out on the left, where no scrolling reaches it. In With there is nothing to scroll to.',
      'Send is 44 px, Like has a 44 px hit area, and the message box uses 16 px text, so phones do not zoom in.',
    ],
    screenReader: [
      'A screen reader reads the whole link in both cards, since the fault is only on screen. A break adds nothing to the text, so it is read and copied in one piece. The marks at the breaks are hidden from screen readers.',
      'People who zoom in meet the fault first. WCAG 1.4.10 Reflow asks that text can be read without scrolling both ways in a window 320 px wide, which is a 1280 px window at 400% zoom.',
      'Each message sent is announced politely, with what became of its longest word.',
    ],
    motion: 'Nothing moves.',
  },
  publishedAt: '2026-12-22',
  updatedAt: '2026-12-22',
};
