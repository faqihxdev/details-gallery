import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Drag dead zone',
  category: 'Controls',
  group: 'Pages, lists and search',
  colour: { c: '#ff5a3d', hi: '#ffa08a', lo: '#c92d16', k: '#d93a1e' },
  cardSummary: 'Ignore the first few pixels of movement, so a shaky click still counts as a click.',
  description:
    'No hand holds perfectly still. Between pressing and letting go, a pointer usually slides a pixel or two, and a fingertip more. If anything draggable starts moving at the first pixel, those ordinary clicks turn into tiny drags that open nothing and nudge things out of place. A dead zone of about 8 px around the press point absorbs the drift: inside it the press is still a click, and only crossing it begins a drag.',
  seoDescription:
    'Click and drag tiles with and without an 8 px drag threshold. See how a pointer dead zone stops shaky clicks from turning into accidental drags.',
  keywords: [
    'drag threshold',
    'drag dead zone',
    'pointer slop',
    'touch slop',
    'click vs drag',
    'accidental drag',
    'UI micro-interactions',
  ],
  doRule:
    'Start a drag only after the pointer has moved about 8 px from where it went down, measured as a radius. Treat anything shorter as a click.',
  dontRule:
    'Begin dragging on the first pixel of movement. Don’t make the zone so wide that a real drag feels stuck before it lets go either.',
  principles: [
    {
      slug: 'error-prevention',
      how: 'The drift is in the hand and not in the decision, so the app makes room for it instead of asking for a steadier finger.',
    },
  ],
  a11y: {
    keyboard: [
      'Every tile is a button: Space or Enter opens it, and Left and Right Arrow move between tiles.',
      'Shift with Left or Right Arrow moves the focused tile one slot, and Escape cancels a drag in progress.',
    ],
    pointerAndTouch: [
      'The With card treats movement inside an 8 px radius as part of the click, which is where a tapping fingertip usually stays.',
      'Dragging is the subject of this card, so the same reordering is offered from the keyboard instead of through extra pointer controls.',
    ],
    screenReader: [
      'Tiles expose their name and aria-pressed state, and a description gives the keyboard shortcut for moving them.',
      'Opens, moves and accidental drags are announced through an aria-live="polite" status line.',
    ],
    motion:
      'Tiles lift, slide and settle with short transitions that are skipped under prefers-reduced-motion. The status line and counters carry the same information.',
  },
  publishedAt: '2026-12-02',
  updatedAt: '2026-12-02',
};
