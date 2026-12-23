import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Edge scrolling',
  category: 'Controls',
  group: 'Pages, lists and search',
  colour: '#fda578',
  cardSummary: 'A list scrolls by itself while you hold a dragged item near its edge, so one drag can reach a place that is out of sight.',
  description:
    'The slide you are dragging belongs at the end of the list, and the end is out of sight. People carry it to the bottom edge and wait there, because that is where the rest of the list is. If nothing moves, they have to drop it, scroll, find it again and drag it on, once for every screenful. A list that scrolls while the item is held near its edge gets it there in one drag. It is easy to leave out. Native HTML drag and drop often scrolls by itself: in Chrome it does, though a report that Safari on a Mac does not, inside a scrolling element, has been open since 2021. A drag built on pointer events, as many sortable lists are, gets nothing from the browser. dnd-kit and hello-pangea/dnd scroll by default. Atlassian ships it for Pragmatic drag and drop as an optional package, on top of the browser’s own. Libraries differ on where the edge begins: dnd-kit, hello-pangea/dnd and Atlassian’s package take a share of the list’s height, and SortableJS takes 30 px.',
  seoDescription:
    'Drag a slide to the end of a long list. In one card it stops at the edge and takes several drags. In the other the list scrolls while you hold it there.',
  keywords: [
    'drag auto scroll',
    'autoscroll near edge',
    'drag and drop long list',
    'sortable list scroll',
    'pointer events drag',
    'requestAnimationFrame scroll',
    'UI micro-interactions',
  ],
  doRule:
    'In a drag built on pointer events, scroll the list from a requestAnimationFrame loop while the pointer is within about 40 px of its edge, faster nearer the edge and by elapsed time. Recompute the drop place each frame, and stop on drop, Escape, pointercancel or the list’s end.',
  dontRule:
    'Scroll only from pointermove, which stops when the hand holds still, or count on the browser: it may scroll for native HTML drag and drop, never for pointer events.',
  a11y: {
    keyboard: [
      'Tab reaches one handle in each list, and Up and Down Arrow walk to the others. Space or Enter picks the slide up, Up and Down Arrow carry it, Space or Enter drops it and Escape puts it back. Moving focus away also puts it back.',
      'This works the same in both lists, and the list scrolls with every step so that the slide and the ones beside it stay in view. Keyboard reordering is the card about moving without a drag.',
    ],
    pointerAndTouch: [
      'Hold a handle and drag. In With, the outer 40 px at the top and bottom scroll the list, from 60 px per second to 480 at the edge and past it, for as long as the pointer stays there. Picking up a slide that already lies in that zone does not start it until you head for the edge. Moving away, letting go, Escape or the end of the list stops it.',
      'Only the handle takes a finger’s drag, with touch-action: none. Anywhere else on a slide a finger scrolls the list, and a wheel scrolls it in both cards, even during a drag. A mouse with a wheel can get by in Without that way. A finger or a trackpad mostly cannot.',
      'To move a slide without dragging, press its handle, press the arrows that appear and press the handle again. Handles and arrows are at least 44 px each way. Carry it to the edge in the tray makes the same drag in both lists.',
    ],
    screenReader: [
      'Each list is an ordered list named Slides, and each handle is a button named for its slide, with its keys described. Every pick up, step, drop and cancel is announced once in a polite live region with the slide’s position, such as “Dropped Thank you at position 5 of 14.” The scrolling itself is not announced.',
    ],
    motion:
      'Slides move aside as the held one passes. Under prefers-reduced-motion they change places at once, a keyboard move jumps the list instead of gliding it, and the tray’s pointer appears at the edge without travelling. Edge scrolling stays, at the same speed, because the hand asks for it and moving away stops it.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
