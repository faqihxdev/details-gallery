import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Hoverable popovers',
  category: 'Controls',
  group: 'Dialogs, menus and popovers',
  colour: '#b03fd0',
  cardSummary: 'A popup opened by hover stays open while the pointer moves onto it, and Escape closes it.',
  description:
    'A profile card that opens when you point at a name usually holds something to press, such as Follow. If it closes the moment the pointer leaves the name, the trip down to it closes it on the way, and Follow can never be reached. Treating the name, the gap and the card as one area, with a short grace after the pointer leaves, keeps it open for as long as someone is heading for it or reading it. Escape closes it without moving the pointer or the focus, for anyone it covers something for.',
  seoDescription:
    'Point at a name and move to its profile card’s Follow button. One card closes on the way; the other stays while you cross the gap, and Escape closes it.',
  keywords: [
    'hover card',
    'popover hover',
    'tooltip hoverable',
    'WCAG 1.4.13 content on hover or focus',
    'hover intent',
    'dismiss with Escape',
    'UI micro-interactions',
  ],
  doRule:
    'Keep a hover popup open while the pointer is over its trigger, the gap or the popup itself, and close it a moment after the pointer has left all three. Open it on keyboard focus too, and let Escape close it without moving focus.',
  dontRule:
    'Close a popup the moment the pointer leaves its trigger, or leave it with no way to dismiss it short of moving the pointer away.',
  principles: [
    {
      slug: 'solve-for-one',
      how: 'WCAG asks for this so that people who magnify the screen can move across a popup to read it, and the same grace lets anyone with a mouse reach Follow.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab to Juno Reyes and both cards open at once. In the With card, Tab moves on into the card and Follow; in the Without card the card closes as focus leaves the name, and focus falls to the page.',
      'Escape closes the With card. Focus stays on the name, or goes back to it from inside the card, and the card stays closed until focus or the pointer leaves. In the Without card Escape does nothing. Enter on the name opens and closes either card.',
    ],
    pointerAndTouch: [
      'The With card stays open while the pointer is over the name, the 10 px gap or the card, and closes 300 ms after it leaves all three. Show hover area draws that area, and the meter shows the 300 ms grace running out.',
      'A touch screen has no hover, so a tap on the name opens the card. In the With card Follow takes the next tap, and a tap outside closes it. The Without card behaves as a hover-only card often does on a phone: the next tap anywhere, Follow included, closes it first. The name and Follow have 44 px hit areas.',
    ],
    screenReader: [
      'The name is a button with aria-expanded, pointing at the card with aria-controls while it is open. The card is a group named for the person, and Follow changes its name to Following when pressed, which is announced once.',
      'Closing with Escape is announced politely. The hint, counts and meter are plain text, not live regions, so pointing never interrupts a screen reader.',
    ],
    motion:
      'The card fades in and drops a few pixels as it opens. Under prefers-reduced-motion it appears at once, and the meter steps between empty and full.',
  },
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-10',
};
