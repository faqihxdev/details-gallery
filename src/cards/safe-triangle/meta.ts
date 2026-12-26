import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Safe triangle',
  category: 'Navigation',
  group: 'Dialogs, menus and popovers',
  colour: { c: '#2d5bff', hi: '#7fa4ff', lo: '#1738b8', k: '#224ce6' },
  cardSummary:
    'Keep nested submenus open while the pointer travels diagonally toward them.',
  description:
    'The shortest path from a menu item to its submenu cuts across the items below it. A naive menu swaps the submenu the moment the pointer touches one of them. A safe triangle, drawn from the pointer to the near edge of the submenu, tells the menu you’re on your way and keeps it open.',
  seoDescription:
    'Interactive Without vs. With demo of the safe triangle (menu aim) pattern: keep nested submenus open during diagonal pointer travel without adding hover lag.',
  keywords: [
    'safe triangle',
    'menu aim',
    'nested menu UX',
    'dropdown menu',
    'submenu hover delay',
    'diagonal mouse movement',
    'UI micro-interactions',
  ],
  doRule:
    'Hold the submenu open while the pointer travels inside the triangle. Let go once it leaves the triangle or rests for a moment.',
  dontRule:
    'Make people trace an L-shaped path around other items. Don’t add a fixed delay to every hover either, which makes the whole menu feel slow.',
  principles: [
    {
      slug: 'fitts-law',
      how: 'Distance costs time, so a menu that only allows the long way round, by the corner, makes every trip to a submenu slower.',
    },
  ],
  a11y: {
    keyboard: [
      'The category list is one tab stop: ArrowUp and ArrowDown switch categories, and Tab or ArrowRight enters the open submenu.',
      'ArrowLeft or Escape returns focus from the submenu to its parent category.',
    ],
    pointerAndTouch: [
      'Touch pointers skip the triangle and open a submenu on a tap, since a finger has no path to follow.',
      'Resting inside the triangle for 350 ms releases the hold so deliberate pauses on a sibling item still switch.',
    ],
    screenReader: [
      'Top-level buttons expose aria-expanded and aria-controls linked to the submenu list.',
      'Picked item feedback announces politely through an aria-live="polite" status line.',
    ],
  },
  publishedAt: '2026-11-29',
  updatedAt: '2026-12-01',
};
