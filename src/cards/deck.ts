import type { Card, CardMeta } from './types';

/**
 * Ranked order: nearest Cost 4, Miss 4 first, as in docs/card-scores.md. Ties go to the higher
 * Cost, then to the detail whose kind of screen more apps have. The skill for agents uses it.
 */
const RANKING = [
  'kept-drafts',
  'generous-hit-targets',
  'actions-without-hover',
  'not-colour-alone',
  'forgiving-inputs',
  'hoverable-popovers',
  'safe-triangle',
  'drag-safe-backdrops',
  'dirty-dialog-guard',
  'room-for-errors',
  'back-closes-previews',
  'keyboard-aware-sheets',
  'natural-sorting',
  'safe-file-drop',
  'room-for-content',
  'show-what-is-ready',
  'show-what-changed',
  'passing-hovers',
  'undo-over-confirm',
  'patient-validation',
  'scroll-memory',
  'enabled-submit',
  'thumb-reach',
  'skeleton-screens',
  'soft-limits',
  'state-in-the-address',
  'instant-cached-views',
  'danger-apart',
  'feedback-in-place',
  'recent-first',
  'busy-buttons',
  'delayed-spinners',
  'interruptible-motion',
  'tooltip-warmup',
  'delayed-list-removal',
  'middle-truncation',
  'flick-to-dismiss',
  'steady-accordions',
  'tactile-controls',
  'no-hard-cuts',
  'sliding-rows',
  'quiet-the-rest',
  'drag-dead-zone',
  'optimistic-updates',
  'contained-scroll',
  'prefetch-on-intent',
  'steady-digits',
  'early-uploads',
  'snap-into-line',
  'concentric-corners',
  'optical-alignment',
  'stretchy-edges',
  'anchored-motion',
];

/** The owner's picks open the deck, so a first look lands on details people recognise at a glance. */
const FEATURED = [
  'safe-triangle',
  'not-colour-alone',
  'scroll-memory',
  'prefetch-on-intent',
  'thumb-reach',
  'skeleton-screens',
  'tooltip-warmup',
];

const METAS = import.meta.glob<CardMeta>('./*/meta.ts', { import: 'meta', eager: true });

function cardAt(slug: string): Card {
  const meta = METAS[`./${slug}/meta.ts`];
  if (!meta) throw new Error(`src/cards/deck.ts names "${slug}", but src/cards/${slug}/meta.ts does not exist.`);
  return { slug, ...meta };
}

export const RANKED: readonly Card[] = RANKING.map(cardAt);

/** Every folder in src/cards that holds a card, ranked or not. */
export const FOLDERS: readonly string[] = Object.keys(METAS).map((path) => path.split('/')[1]);

/** What people see: the gallery, card numbers and Previous and Next follow this order. */
export const DECK: readonly Card[] = [...new Set([...FEATURED, ...RANKING])].map(cardAt);

export function getCard(slug: string): Card | undefined {
  return DECK.find((card) => card.slug === slug);
}

export function getAdjacentCards(slug: string): {
  prev: Card | null;
  next: Card | null;
} {
  const index = DECK.findIndex((card) => card.slug === slug);
  if (index === -1) return { prev: null, next: null };
  return {
    prev: index > 0 ? DECK[index - 1] : null,
    next: index < DECK.length - 1 ? DECK[index + 1] : null,
  };
}
