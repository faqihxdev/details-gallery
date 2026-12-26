import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Skeleton screens',
  category: 'Feedback',
  group: 'Loading, saving and status',
  colour: { c: '#5a4ae3', hi: '#9b90ff', lo: '#3526a8', k: '#5a4ae3' },
  cardSummary: 'Hold the layout still while content loads, so nothing jumps when it arrives.',
  description:
    'A spinner says something is happening, but not what or where. When the content lands, everything below it lurches and the button you were about to press is somewhere else. A skeleton draws the shape of what’s coming at its real size, so the page stays still and the content simply fills in.',
  seoDescription:
    'Refresh a post behind a spinner and behind a skeleton screen at any load time. Measure the layout shift each one causes and feel why reserved space wins.',
  keywords: [
    'skeleton screens',
    'skeleton loader',
    'placeholder',
    'shimmer',
    'layout shift',
    'CLS',
    'loading states',
    'perceived performance',
    'UI micro-interactions',
  ],
  doRule:
    'Reserve the final size of each element while it loads, and match the placeholder’s shapes to the real content. Fade the content in without moving anything.',
  dontRule:
    'Swap a region for a small spinner and let the layout collapse around it. Don’t show a skeleton that doesn’t match what arrives either, which shifts the layout anyway.',
  principles: [
    {
      slug: 'visual-stability',
      how: 'The page jumps because it does not know how tall the content will be, and the skeleton settles that before any of it has loaded.',
    },
  ],
  a11y: {
    keyboard: [
      'Load time is a native range input: arrow keys move it one 200 ms step at a time, and Home and End jump to the limits.',
      'Each post’s Refresh is an ordinary button that keeps focus while content loads.',
    ],
    pointerAndTouch: [
      'With the skeleton, Refresh stays exactly where it was, so repeated taps land. With the spinner it moves twice per load.',
      'The Without window reserves its full height, so the jump stays inside the card and the page around it doesn’t move.',
    ],
    screenReader: [
      'Each post sets aria-busy="true" while loading, and placeholder shapes are hidden from assistive technology.',
      'When a post finishes loading, a role="status" line announces it along with the measured layout shift.',
    ],
    motion:
      'The skeleton pulse and the fade-in are skipped under prefers-reduced-motion. Placeholders hold still and content appears at once.',
  },
  publishedAt: '2026-12-02',
  updatedAt: '2026-12-02',
};
