import type { Card, CardMeta } from './types';

/**
 * Ranked order: nearest Cost 4, Miss 4 first, as in docs/card-scores.md. Ties go to the higher
 * Cost, then to the detail whose kind of screen more apps have. The skill for agents uses it.
 */
const RANKING = [
  'unobscured-focus',
  'kept-drafts',
  'ime-safe-enter',
  'timeout-warnings',
  'keyboard-reordering',
  'generous-hit-targets',
  'focus-return',
  'actions-without-hover',
  'one-name-field',
  'not-colour-alone',
  'forgiving-inputs',
  'hoverable-popovers',
  'steady-caret',
  'editable-suggestions',
  'safe-triangle',
  'scroll-safe-numbers',
  'drag-safe-backdrops',
  'dirty-dialog-guard',
  'literal-usernames',
  'skip-link',
  'room-for-errors',
  'back-closes-previews',
  'two-step-backspace',
  'keyboard-aware-sheets',
  'slider-precision',
  'accent-free-search',
  'scroll-edge-shadows',
  'natural-sorting',
  'safe-file-drop',
  'message-direction',
  'undo-over-confirm',
  'patient-validation',
  'scroll-memory',
  'enabled-submit',
  'thumb-reach',
  'skeleton-screens',
  'edit-in-place',
  'one-time-codes',
  'still-carousels',
  'soft-limits',
  'type-to-select',
  'layered-escape',
  'matching-keyboards',
  'state-in-the-address',
  'sign-in-return',
  'wrap-long-strings',
  'instant-cached-views',
  'follow-new-messages',
  'axis-locking',
  'passive-map-scroll',
  'edge-scrolling',
  'steady-viewport-height',
  'clean-pasted-text',
  'paste-to-attach',
  'busy-buttons',
  'delayed-spinners',
  'interruptible-motion',
  'tooltip-warmup',
  'selectable-cards',
  'matched-fallback-fonts',
  'delayed-list-removal',
  'middle-truncation',
  'resting-pointer',
  'flick-to-dismiss',
  'steady-accordions',
  'shift-click-ranges',
  'roving-focus',
  'whole-characters',
  'drag-dead-zone',
  'typing-safe-shortcuts',
  'optimistic-updates',
  'latest-results',
  'contained-scroll',
  'no-click-through',
  'steady-scrollbar',
  'no-focus-zoom',
  'prefetch-on-intent',
  'steady-digits',
  'no-sticky-hover',
  'early-uploads',
  'quiet-double-clicks',
  'calm-frequent-actions',
  'enter-key-hints',
  'concentric-corners',
  'optical-alignment',
  'anchored-motion',
  'balanced-headings',
];

/** The owner's picks open the deck, so a first look lands on details people recognise at a glance. */
const FEATURED = ['safe-triangle', 'scroll-memory', 'thumb-reach', 'skeleton-screens', 'tooltip-warmup'];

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
