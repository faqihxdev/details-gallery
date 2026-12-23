import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Resting pointer',
  category: 'Controls',
  group: 'Dialogs, menus and popovers',
  colour: '#32afcb',
  cardSummary: 'A menu that opens under a pointer lying still keeps its highlight on the best match until the pointer moves.',
  description:
    'People open a command menu, type two letters and press Enter without looking twice. The mouse lies wherever they left it, often in the middle of the menu that has just opened. When new rows come up under a still pointer, the browser says the pointer has entered one: Chrome 159 and Firefox 150 both send pointerenter and mouseenter, and the Pointer Events specification asks for it. A menu that highlights on those events hands the highlight to whatever row landed there, and Enter runs that. It can happen again each time typing re-ranks the rows, and each time an arrow key scrolls them. The cure is small: highlight on pointermove, which a still pointer does not send. WebKit’s source still makes a mouse move of its own when the layout changes, so compare where the pointer is with where it was as well. Libraries agree on the idea and differ on the test. Wikimedia Codex and Radix listen for the move. Headless UI compares coordinates and counts any difference. This card waits for 4 px, so that a hand leaving the mouse does not count.',
  seoDescription:
    'Open a command menu over a pointer that lies still and press Enter. One runs the row that landed under the pointer; the other runs the best match.',
  keywords: [
    'command menu',
    'command palette hover',
    'pointermove vs pointerenter',
    'mouseenter without moving mouse',
    'active option highlight',
    'combobox keyboard and mouse',
    'UI micro-interactions',
  ],
  doRule:
    'Move a menu’s highlight on pointermove, and only once clientX and clientY differ by a few pixels from where the pointer lay when the menu opened, the query changed or an arrow key was pressed.',
  dontRule:
    'Set the active row from mouseenter, pointerenter or a :hover style. Rows that open, re-rank or scroll under a still pointer set them off, so Enter runs a command nobody chose.',
  a11y: {
    keyboard: [
      'Commands opens the menu with Enter, Space or, while the button has focus, the / key. Focus goes to the search field and stays there. Up and Down move the highlight and wrap, Enter runs it, and Escape closes the menu. Focus then returns to Commands.',
      'Every key works the same in both menus. In Without, a row that slides under the pointer as Down scrolls the list takes the highlight.',
    ],
    pointerAndTouch: [
      'In With, the highlight follows the pointer once it has moved 4 px, and stays with it until the next key, or until the list scrolls under it. A click runs the row it lands on, moved or not, because a press is a choice.',
      'There is one highlight and no separate hover style, so two rows never look chosen at once.',
      'A finger leaves no pointer behind, so a touch screen never shows the problem. Play it in both runs it with a drawn pointer. Rows and buttons are 44 px tall.',
    ],
    screenReader: [
      'The field is a combobox that points at the highlighted command with aria-activedescendant. When a still pointer takes the highlight in Without, that changes with no key pressed.',
      'What ran is announced once, politely, such as “Enter ran Rename page.” The counts and the line that explains the highlight are plain text.',
    ],
    motion:
      'The menu opens at once in both cards. Only the drawn pointer of Play it in both travels, and under prefers-reduced-motion it appears in its place.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
