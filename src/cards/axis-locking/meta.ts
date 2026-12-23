import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Axis locking',
  category: 'Controls',
  group: 'Pages, lists and search',
  colour: '#f36fb8',
  cardSummary:
    'A scroll that drifts sideways only scrolls, and a swipe that drifts up only swipes: the first few pixels decide which.',
  description:
    'A thumb turns about its joint, so it draws an arc and never a straight line. On a list whose rows swipe sideways, every scroll is then also a small swipe: the row under the finger slides along, and a scroll with enough drift archives it. Settle the direction once instead. After about 8 px, compare how far the finger went sideways with how far it went up or down, keep the larger, and ignore the other until the finger lifts. On a touch screen the browser does most of this for you. With touch-action: pan-y on the row, a drag that starts up or down is the browser’s to scroll, a drag that starts sideways is yours, and the Pointer Events standard fixes that choice for the rest of the drag. When the browser takes a drag it sends pointercancel, and the row has to go back. Two things get past it. Touch events are not cancelled by a scroll, so a row that follows touchmove keeps sliding while the list moves, which is what the Without card does under a finger. And touch-action does nothing for a mouse, or for a list or carousel that a script scrolls, so those need the check in code. Gesture libraries have it, but often switched off: in @use-gesture a drag follows both directions until you set axis to "lock", or to "x" for a row that only swipes. Teams disagree on where to draw the line. Halfway, at 45°, is the simplest and is used here. A list that is scrolled far more often than it is swiped can ask for a flatter swipe.',
  seoDescription:
    'Scroll a list at a slant. In one card the row under your thumb slides and gets archived; in the other the first 8 px lock the drag to one direction.',
  keywords: [
    'axis lock drag',
    'direction lock swipe',
    'swipe to archive list scroll',
    'touch-action pan-y',
    'pointercancel',
    'use-gesture axis lock',
    'UI micro-interactions',
  ],
  doRule:
    'On rows that swipe, set touch-action: pan-y pinch-zoom, drag with pointer events, and put the row back on pointercancel. In code, pick the larger of |dx| and |dy| after about 8 px and ignore the other until release.',
  dontRule:
    'Move a row by dx on every touchmove or pointermove while the list scrolls, or trust a gesture library’s default: @use-gesture follows both directions until axis is set.',
  a11y: {
    keyboard: [
      'Every chat has an Archive button, so nothing needs a swipe. Enter or Space archives the chat and focus moves on to the next one. Undo brings back the last one archived, one press at a time.',
      'Play a scroll and Play a swipe run the same slanted stroke through both lists, so the difference shows without a pointer. Slant is a native slider, from 10° to 40°.',
    ],
    pointerAndTouch: [
      'Drag with a mouse as if it were a finger, or use a finger on a phone. Swiping a chat 80 px either way archives it when you let go, and moving it back first keeps it. The Archive button does the same with one press, as WCAG 2.5.7 asks.',
      'A finger can still scroll the page from either list once the list reaches its end, and still pinch to zoom.',
      'Archive buttons are 48 by 52 px, and Undo is 44 px tall.',
    ],
    screenReader: [
      'Each button is named for its chat, such as “Archive Mia’s chat”. What a drag did, and what it did by accident, is announced once, politely. After a stroke is played, both results are read together, Without first.',
      'The finger, the lines of the lock and the meter are hidden from screen readers, since the result says the same.',
    ],
    motion:
      'Rows follow the pointer, and slide back or away when let go. Under prefers-reduced-motion a played stroke jumps to its end and holds there for a moment, with its path drawn, and rows are put back or removed at once.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
