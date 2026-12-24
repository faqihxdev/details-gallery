import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Contained scroll',
  category: 'Navigation',
  group: 'Dialogs, menus and popovers',
  colour: '#5f8ac4',
  cardSummary: 'Scrolling past the end of a menu or drawer stops there, and the page behind it stays where it was.',
  description:
    'Someone is halfway through a long article and opens its list of chapters. They scroll the list to its end, and the next turn of the wheel goes to the article behind it, which slides away with their place in it. Browsers do this by default and call it scroll chaining: a scroll that a box cannot use goes on to whatever scrolls around it. That is right for a box that is part of the page, such as a wide table or a code sample, where a stopped scroll would feel stuck. It is wrong for a part that floats over the page: a menu, a drawer, a chat box, a long select. There, one line of CSS on the part that scrolls, overscroll-behavior: contain, ends the scroll at the list’s edge. The value none does the same and also takes away the bounce at the end. The older way, a wheel or touch listener that cancels the event, makes the browser wait for your script before it can scroll. Two cases need more than that line. A list too short to scroll still lets the scroll through in Safari, and did in Chrome before 144 and Firefox before 150. And the shade behind a dialog has nothing to scroll either, so while a dialog holds the whole page, stop the page itself from scrolling.',
  seoDescription:
    'Scroll a list of chapters past its end over two articles. One article slides away behind the list; the other stays put, with overscroll-behavior: contain.',
  keywords: [
    'overscroll-behavior contain',
    'scroll chaining',
    'page scrolls behind menu',
    'background scroll drawer',
    'scroll bleed',
    'modal body scroll',
    'UI micro-interactions',
  ],
  doRule:
    'Put overscroll-behavior: contain on the element that scrolls inside every menu, drawer, popover and chat box over a page. Behind a modal, also stop the page scrolling, since the shade has nothing to scroll.',
  dontRule:
    'Let a scroll that reaches the end of an open menu or drawer move the page behind it, or cancel wheel and touchmove events in script to stop it.',
  principles: [
    {
      slug: 'error-prevention',
      how: 'A list gives no warning that it is about to end, so one turn of the wheel too many is a slip nobody can avoid, and here it costs nothing.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab goes through the months, and the list scrolls to keep the focused one in view. The arrow keys and Page Down scroll the list from there. At its end, in Without, they move the article. In With they stop, as they do in Chrome since version 144, which made contain cover the keyboard too.',
      'Months opens and closes the list, and Escape closes it and returns focus to the button. Choosing a month moves the article and focus to its heading.',
    ],
    pointerAndTouch: [
      'With a mouse, some browsers keep a scroll on the list until the wheel has rested for a moment, so pause at the end before you scroll on. The article still scrolls in both when the pointer is over it, since this list has no shade.',
      'On a touch screen, swipe to the end of the list, lift the finger and swipe again. Each month is a 44 px tall target.',
      'Scroll for me plays the same scroll in both. A page cannot turn a real wheel, so it reads overscroll-behavior from each list and moves the article only where the browser would.',
      'Show the edge outlines where the scroll stops in the With card, and shows how much of the list is left.',
    ],
    screenReader: [
      'Months says whether its list is open, the list is a navigation landmark, and the month being read is marked as current.',
      'What the scroll did is announced once, after it stops, such as “The list stopped at its end, and the article stayed at April.”',
    ],
    motion:
      'Choosing a month glides the article to it, and Scroll for me scrolls smoothly. Under prefers-reduced-motion both jump.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
