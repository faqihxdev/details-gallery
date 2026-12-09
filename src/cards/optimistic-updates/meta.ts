import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'optimistic-updates',
  title: 'Optimistic updates',
  medium: 'Buttons and network requests',
  category: 'Feedback',
  family: 'Feedback',
  colour: { c: '#f2437f', hi: '#ff93b7', lo: '#b81a55', k: '#d42a68' },
  cardSummary:
    'Show the result of a low-risk action immediately, and roll back cleanly if the server disagrees.',
  description:
    'Almost every like goes through. Showing the result straight away, and undoing it in the rare case the server says no, makes an interface feel as fast as your hand. Waiting for the server makes every tap feel like a request for permission.',
  seoDescription:
    'Compare waiting spinners against optimistic UI updates with configurable network delay and failure rollback. Feel why instant feedback makes interfaces feel responsive.',
  keywords: [
    'optimistic updates',
    'optimistic UI',
    'perceived performance',
    'rollback UX',
    'like button latency',
    'UI micro-interactions',
  ],
  doRule:
    'Update instantly for actions that nearly always succeed and are easy to take back. When one fails, say so and offer a retry.',
  dontRule:
    'Use it for payments, sending messages or anything people can’t undo. Never roll back without telling them.',
  a11y: {
    keyboard: [
      'Space or Enter toggles the like button immediately without losing focus while the request is in flight.',
      'Activating the rollback “Try again” button retries the intended state and moves focus back to Like.',
    ],
    pointerAndTouch: [
      'The like pill keeps at least a 44 px height for comfortable touch targets and uses tabular numerals to avoid count jitter.',
      'Rapid repeated taps stay responsive; a sequence ID ensures older out-of-order failures cannot overwrite newer intent.',
    ],
    screenReader: [
      'The button exposes aria-pressed, and the waiting variant sets aria-busy="true" until the request settles.',
      'Failure messages announce via aria-live="polite" alongside an actionable retry control.',
    ],
    motion: 'The heart pop animation and spinner both respect prefers-reduced-motion.',
  },
  publishedAt: '2026-11-29',
  updatedAt: '2026-12-01',
};
