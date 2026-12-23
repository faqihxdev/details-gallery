import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Calm frequent actions',
  category: 'Motion',
  group: 'Motion',
  colour: '#d279a8',
  cardSummary: 'A menu used over and over is there at once, and motion is kept for what happens once in a while.',
  description:
    'An opening animation is pleasant the first time. When a menu is the tool for working through a list, it opens again as soon as it has closed, and its animation becomes something to sit through. The Without menu takes 300 ms to arrive and 200 ms to leave, lengths Nielsen Norman Group gives for a popup. That is half a second for each receipt, and 100 seconds over 200 menus in a day. The With menu is there in the next frame, and gone the same way. The test is how often people see it. Apple’s guidelines say to generally avoid adding motion to interactions that occur frequently, and Emil Kowalski says never to animate an action started from the keyboard, since those may be repeated hundreds of times a day. Teams disagree: Material UI and shadcn/ui animate every menu in and out by default. Motion does tell a newcomer where a menu came from, and that is the place for Anchored motion: menus opened now and then. There is a middle way too. As Rauno Freiberg points out, the right-click menu in macOS appears without motion and only fades out. A rare moment can still move, so in both cards the message at the end of the list does.',
  seoDescription:
    'Sort six receipts with a menu that animates in and out, then with one that is just there. A meter adds up the time the menus spend moving.',
  keywords: [
    'menu animation duration',
    'when not to animate',
    'command menu animation',
    'keyboard shortcuts animation',
    'dropdown menu transition',
    'perceived performance',
    'motion design',
    'UI micro-interactions',
  ],
  doRule:
    'Show and hide a menu people use many times in a row, or open with a key, with no transition or animation. If closing needs softening, fade it for about 100 ms with pointer-events: none. Animate rare moments, such as a finished list.',
  dontRule:
    'Keep a library’s default enter and exit animation, such as animate-in and animate-out, on a menu used all day. At 300 ms in and 200 ms out, 200 uses cost 100 seconds.',
  a11y: {
    keyboard: [
      'Each receipt has one button. Enter, Space or Down opens its menu on the first category, and Up on the last. F, T and O pick a category from anywhere in the open menu, so a receipt takes two keys. Up, Down, Home and End move, and Enter picks.',
      'After a pick, focus goes to the next unsorted receipt, and after the last one to Sort again. Escape closes the menu and returns focus to its button. Tab closes it and moves on.',
      'Holding Enter does not run down the list: repeats are ignored.',
    ],
    pointerAndTouch: [
      'Every button and category can be pressed over a height of 44 px. The button of the next unsorted receipt is the solid one.',
      'The Without menu takes a press while it is still moving, so nobody is locked out. The meter counts the time its menus were moving, and a pick made early cuts that short.',
      'Sort both at one pace files the receipts in both cards with the same pauses. Like someone reading, it waits for each menu to be still, so the difference in time is the animation. Pressing in one card takes that card over, and the other plays on.',
    ],
    screenReader: [
      'Each button is named by its receipt and says that it has a menu and whether it is open. The categories are menu item radios, and the one in use is checked.',
      'Each pick is announced politely with how far along the list is, such as “Filed Noodle lunch under Food. 1 of 6 sorted.” The time is announced once, at the end.',
    ],
    motion:
      'Under prefers-reduced-motion the Without menu does not move either, so the two cards behave alike and the result says why. The message at the end appears at once.',
  },
  publishedAt: '2026-12-23',
  updatedAt: '2026-12-23',
};
